"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "BusinessLegitimacyService", {
    enumerable: true,
    get: function() {
        return BusinessLegitimacyService;
    }
});
const _common = require("@nestjs/common");
const _libphonenumberjs = require("libphonenumber-js");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _ssrfguard = require("../../../shared/utils/ssrf-guard");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}
const FETCH_TIMEOUT_MS = 10_000;
const MIN_PAGE_LENGTH = 500; // Lowered from 1500 to catch shorter policy pages
const MAX_POLICY_CHECKS = 20; // Limit policy page checks to avoid timeout
// Multilingual policy keywords for content-based classification
const POLICY_KEYWORDS = {
    PRIVACY_POLICY: [
        /privacy/i,
        /donn.e.s personnelles/i,
        /politique de confidentialit/i,
        /protection des donn.e.s/i,
        /vos droits/i,
        /data protection/i,
        /personal information/i,
        /privacy policy/i,
        /pol.tica de privacidad/i,
        /pol.tica de cookies/i,
        /سياسة الخصوصية/i,
        /البيانات الشخصية/i
    ],
    TERMS: [
        /terms/i,
        /conditions/i,
        /terms of service/i,
        /terms and conditions/i,
        /conditions g.n.rales/i,
        /conditions g.n.rales d'utilisation/i,
        /cgu/i,
        /t.rminos/i,
        /condiciones/i,
        /شروط الاستخدام/i,
        /الشروط والأحكام/i
    ],
    COOKIE_POLICY: [
        /cookie/i,
        /cookies/i,
        /politique de cookies/i,
        /cookie policy/i,
        /pol.tica de cookies/i,
        /ملفات تعريف الارتباط/i,
        /سياسة ملفات تعريف الارتباط/i
    ],
    REFUND_POLICY: [
        /refund/i,
        /return/i,
        /shipping/i,
        /remboursement/i,
        /retour/i,
        /livraison/i,
        /reembolso/i,
        /devoluci.n/i,
        /env.o/i,
        /استرداد/i,
        /إرجاع/i,
        /شحن/i
    ],
    CONTACT: [
        /contact/i,
        /reach/i,
        /support/i,
        /contactez-nous/i,
        /nous contacter/i,
        /contacto/i,
        /soporte/i,
        /اتصل بنا/i,
        /الدعم/i
    ]
};
const POLICY_PATHS = {
    PRIVACY_POLICY: [
        '/privacy',
        '/privacy-policy',
        '/legal/privacy',
        '/en/privacy',
        '/fr/privacy',
        '/ar/privacy',
        '/confidentialite',
        '/politique-confidentialite'
    ],
    TERMS: [
        '/terms',
        '/terms-of-service',
        '/terms-and-conditions',
        '/legal/terms',
        '/en/terms',
        '/fr/terms',
        '/ar/terms',
        '/cgu',
        '/conditions-generales',
        '/terminos',
        '/condiciones'
    ],
    COOKIE_POLICY: [
        '/cookie-policy',
        '/cookies',
        '/legal/cookies',
        '/en/cookies',
        '/fr/cookies',
        '/ar/cookies',
        '/politique-cookies'
    ],
    REFUND_POLICY: [
        '/refund',
        '/refund-policy',
        '/returns',
        '/shipping',
        '/en/refund',
        '/fr/remboursement',
        '/ar/refund',
        '/remboursement',
        '/retours',
        '/reembolso'
    ],
    CONTACT: [
        '/contact',
        '/contact-us',
        '/about',
        '/en/contact',
        '/fr/contact',
        '/ar/contact',
        '/contactez-nous',
        '/contacto'
    ]
};
const MULTI_POLICY_INDICATORS = {
    PRIVACY_POLICY: [
        /privacy|donn.e.s personnelles|protection des donn.e.s|vos droits|data protection|personal information|سياسة الخصوصية|البيانات الشخصية/i
    ],
    TERMS: [
        /terms|conditions|cgu|conditions g.n.rales|t.rminos|condiciones|شروط الاستخدام|الشروط والأحكام/i
    ],
    COOKIE_POLICY: [
        /cookie|cookies|politique de cookies|ملفات تعريف الارتباط|سياسة ملفات تعريف الارتباط/i
    ],
    REFUND_POLICY: [
        /refund|return|shipping|remboursement|retour|livraison|reembolso|devoluci.n|استرداد|إرجاع|شحن/i
    ],
    CONTACT: [
        /contact|reach|support|contactez-nous|nous contacter|contacto|soporte|اتصل بنا|الدعم/i
    ]
};
let BusinessLegitimacyService = class BusinessLegitimacyService {
    async analyze(websiteId, scanId, hostname) {
        const cleanHost = hostname.replace(/^www\./, '');
        const origin = `https://${cleanHost}`;
        const signals = [];
        const home = await this.fetchPage(origin);
        // Only analyze bodies from successful responses — a 403/404 block page
        // must not be mined for company names or policy links.
        const homeHtml = home?.ok ? home.html : '';
        const homeText = this.extractText(homeHtml);
        const links = this.extractLinks(homeHtml, origin);
        // --- Company name detection ---
        const companyName = this.extractCompanyName(homeHtml, homeText);
        signals.push({
            type: 'LEGAL_ENTITY',
            status: companyName ? 'FOUND' : 'NOT_FOUND',
            url: origin,
            evidence: companyName ? {
                name: companyName
            } : undefined
        });
        // --- Policies with content-based classification ---
        const policyResults = await this.checkPoliciesWithContent(origin, links, homeHtml, homeText);
        signals.push(...policyResults);
        // --- Contact page (for phone/address/email) ---
        // Find the first contact link that actually resolves — a bare .find() over
        // POLICY_PATHS would always return '/contact' even when it 404s.
        let contactUrl = links.find((l)=>POLICY_KEYWORDS.CONTACT.some((k)=>k.test(l))) ?? null;
        if (!contactUrl) {
            for (const p of POLICY_PATHS.CONTACT){
                const u = `${origin}${p}`;
                const probe = await this.fetchPage(u);
                if (probe?.ok) {
                    contactUrl = u;
                    break;
                }
            }
        }
        const contact = contactUrl ? await this.fetchPage(contactUrl) : null;
        const contactHtml = contact?.ok ? contact.html : undefined;
        const contactText = contactHtml ? this.extractText(contactHtml) : '';
        // --- Phone ---
        signals.push(this.checkPhone(this.collectText(homeText, contactText), homeHtml, contactHtml));
        // --- Address ---
        const addressSignal = this.checkAddress(homeHtml, contactHtml, this.collectText(homeText, contactText));
        signals.push(addressSignal);
        // Update website businessType based on address signal
        await this.updateBusinessType(websiteId, addressSignal);
        // --- Business email ---
        signals.push(this.checkBusinessEmail(homeHtml, contactHtml, cleanHost));
        // --- HTTPS ---
        signals.push({
            type: 'HTTPS',
            status: home?.ok && origin.startsWith('https://') ? 'FOUND' : 'NOT_FOUND',
            url: origin,
            evidence: home?.ok ? {
                finalUrl: home.finalUrl
            } : {
                error: home?.error
            }
        });
        await this.persist(websiteId, scanId, signals);
        return signals;
    }
    async updateBusinessType(websiteId, addressSignal) {
        const businessType = addressSignal.status === 'FOUND' || addressSignal.status === 'FOUND_SUSPICIOUS' ? 'PHYSICAL' : 'DIGITAL';
        await this.prisma.website.update({
            where: {
                id: websiteId
            },
            data: {
                businessType
            }
        });
    }
    /**
   * Check policies using both URL paths AND content analysis.
   * A single page can satisfy multiple policy types.
   * Supports French, Arabic, English.
   */ async checkPoliciesWithContent(origin, links, homeHtml, homeText) {
        const signals = [];
        const foundPolicies = new Map();
        // Collect all candidate URLs from links and known paths
        const candidates = new Set();
        for (const link of links){
            for (const [type, keywords] of Object.entries(POLICY_KEYWORDS)){
                if (keywords.some((k)=>k.test(link))) {
                    candidates.add(link);
                }
            }
        }
        for (const [type, paths] of Object.entries(POLICY_PATHS)){
            for (const path of paths){
                candidates.add(`${origin}${path}`);
            }
        }
        // Check candidate URLs in parallel batches — bounded by MAX_POLICY_CHECKS
        // so a page with hundreds of policy-looking links can't stall the scan.
        const urls = Array.from(candidates).slice(0, MAX_POLICY_CHECKS);
        const CONCURRENCY = 4;
        for(let i = 0; i < urls.length; i += CONCURRENCY){
            await Promise.all(urls.slice(i, i + CONCURRENCY).map(async (url)=>{
                const page = await this.fetchPage(url);
                if (!page?.ok) return;
                const text = this.extractText(page.html).toLowerCase();
                // Determine which policy types this page satisfies
                const matchedTypes = [];
                for (const [type, indicators] of Object.entries(MULTI_POLICY_INDICATORS)){
                    if (indicators.some((ind)=>ind.test(text))) {
                        matchedTypes.push(type);
                    }
                }
                if (matchedTypes.length > 0) {
                    foundPolicies.set(url, {
                        url,
                        html: page.html,
                        text,
                        types: matchedTypes
                    });
                }
            }));
        }
        // Also check home page for policy content (including footer)
        const footerHtml = this.extractFooterHtml(homeHtml);
        const footerText = footerHtml ? this.extractText(footerHtml).toLowerCase() : '';
        const homeLower = homeText.toLowerCase();
        const combinedHomeText = homeLower + ' ' + footerText;
        const homeMatchedTypes = [];
        for (const [type, indicators] of Object.entries(MULTI_POLICY_INDICATORS)){
            if (indicators.some((ind)=>ind.test(combinedHomeText))) {
                homeMatchedTypes.push(type);
            }
        }
        if (homeMatchedTypes.length > 0) {
            foundPolicies.set(origin, {
                url: origin,
                html: homeHtml,
                text: combinedHomeText,
                types: homeMatchedTypes
            });
        }
        // Generate signals for each policy type
        const policyTypes = [
            'PRIVACY_POLICY',
            'TERMS',
            'COOKIE_POLICY',
            'REFUND_POLICY',
            'CONTACT'
        ];
        for (const type of policyTypes){
            // Find the best matching page for this policy type
            let bestMatch = null;
            for (const [, policy] of foundPolicies){
                if (policy.types.includes(type)) {
                    bestMatch = policy;
                    break; // First match wins (could be improved with scoring)
                }
            }
            if (bestMatch) {
                const notSoft404 = !this.looksSoft404(bestMatch.html, bestMatch.text);
                const hasContent = bestMatch.text.length > MIN_PAGE_LENGTH;
                if (notSoft404 && hasContent) {
                    signals.push({
                        type: type,
                        status: 'FOUND',
                        url: bestMatch.url,
                        evidence: {
                            length: bestMatch.text.length,
                            matchedTypes: bestMatch.types,
                            note: bestMatch.types.length > 1 ? `Also covers: ${bestMatch.types.filter((t)=>t !== type).join(', ')}` : undefined
                        }
                    });
                    continue;
                }
            }
            // Fallback: check if cookie policy is covered inside privacy policy
            if (type === 'COOKIE_POLICY') {
                const privacy = Array.from(foundPolicies.values()).find((p)=>p.types.includes('PRIVACY_POLICY'));
                if (privacy && /cookie/i.test(privacy.text)) {
                    signals.push({
                        type: 'COOKIE_POLICY',
                        status: 'FOUND',
                        url: privacy.url,
                        evidence: {
                            note: 'Covered inside the privacy policy',
                            matchedTypes: privacy.types
                        }
                    });
                    continue;
                }
            }
            signals.push({
                type: type,
                status: 'NOT_FOUND'
            });
        }
        return signals;
    }
    checkPhone(text, homeHtml, contactHtml) {
        const candidates = new Set();
        for (const m of (homeHtml + (contactHtml ?? '')).matchAll(/tel:([^"'>\s]+)/gi)){
            candidates.add(m[1]);
        }
        for (const m of text.matchAll(/\+?[\d][\d\s().-]{6,}\d/g)){
            candidates.add(m[0].trim());
        }
        for (const raw of candidates){
            if (this.isPlaceholderPhone(raw)) continue;
            const parsed = (0, _libphonenumberjs.parsePhoneNumberFromString)(raw) ?? (0, _libphonenumberjs.parsePhoneNumberFromString)(raw, 'US') ?? (0, _libphonenumberjs.parsePhoneNumberFromString)(raw, 'GB');
            if (parsed?.isValid()) {
                return {
                    type: 'PHONE',
                    status: 'FOUND_VALID',
                    evidence: {
                        raw,
                        formatted: parsed.formatInternational()
                    }
                };
            }
        }
        return {
            type: 'PHONE',
            status: 'NOT_FOUND'
        };
    }
    isPlaceholderPhone(raw) {
        const digits = raw.replace(/\D/g, '');
        if (digits.length < 7) return true;
        if (/^(\d)\1+$/.test(digits)) return true; // repeated digits
        if (/^0?555/.test(digits) || digits.startsWith('1234567')) return true;
        if (digits.startsWith('0000000')) return true;
        return false;
    }
    checkAddress(homeHtml, contactHtml, text) {
        const html = homeHtml + (contactHtml ?? '');
        if (/PostalAddress|schema\.org\/PostalAddress/i.test(html)) {
            return {
                type: 'ADDRESS',
                status: 'FOUND',
                evidence: {
                    via: 'schema.org'
                }
            };
        }
        if (/<address[\s>]/i.test(html)) {
            return {
                type: 'ADDRESS',
                status: 'FOUND',
                evidence: {
                    via: '<address>'
                }
            };
        }
        // Street + postcode heuristic.
        if (/\d{1,5}\s+[A-Za-z0-9.]+\s+(street|st\.|road|rd\.|avenue|ave\.|boulevard|blvd\.|lane|ln\.|drive|dr\.)/i.test(text)) {
            return {
                type: 'ADDRESS',
                status: 'FOUND',
                evidence: {
                    via: 'pattern'
                }
            };
        }
        if (/\b\d{5}(-\d{4})?\b/.test(text) && /,\s*[A-Za-z]{2}\s+\d{5}/.test(text)) {
            return {
                type: 'ADDRESS',
                status: 'FOUND',
                evidence: {
                    via: 'postcode'
                }
            };
        }
        // Check for suspicious/placeholder addresses
        if (this.isSuspiciousAddress(text)) {
            return {
                type: 'ADDRESS',
                status: 'FOUND_SUSPICIOUS',
                evidence: {
                    note: 'Address appears to be a placeholder or template'
                }
            };
        }
        // No address found - this is a digital business
        return {
            type: 'ADDRESS',
            status: 'DIGITAL_BUSINESS',
            evidence: {
                note: 'No physical address was listed. That\'s normal for online-only businesses.'
            }
        };
    }
    isSuspiciousAddress(text) {
        const lower = text.toLowerCase();
        // Common placeholder patterns
        const placeholderPatterns = [
            /123\s+(main|fake|test|example)\s+(st|street|rd|road|ave|avenue)/i,
            /lorem\s+ipsum/i,
            /your\s+address\s+here/i,
            /\[.*address.*\]/i,
            /address\s+line\s+\d/i,
            /street\s+address/i,
            /city,\s*state\s+zip/i
        ];
        return placeholderPatterns.some((p)=>p.test(lower));
    }
    checkBusinessEmail(homeHtml, contactHtml, domain) {
        const html = homeHtml + (contactHtml ?? '');
        const emails = new Set();
        for (const m of html.matchAll(/mailto:([^"'>\s?]+)/gi))emails.add(m[1]);
        for (const m of html.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)){
            emails.add(m[0]);
        }
        const freeMail = /@(gmail|yahoo|hotmail|outlook|aol|icloud|proton)\./i;
        for (const email of emails){
            if (email.endsWith(`@${domain}`) || email.endsWith(`@www.${domain}`)) {
                return {
                    type: 'BUSINESS_EMAIL',
                    status: 'FOUND',
                    evidence: {
                        email
                    }
                };
            }
            if (!freeMail.test(email)) {
                return {
                    type: 'BUSINESS_EMAIL',
                    status: 'FOUND',
                    evidence: {
                        email
                    }
                };
            }
        }
        return {
            type: 'BUSINESS_EMAIL',
            status: 'NOT_FOUND'
        };
    }
    collectText(...parts) {
        return parts.join(' ');
    }
    async fetchPage(url) {
        try {
            const parsed = new URL(url);
            if (![
                'http:',
                'https:'
            ].includes(parsed.protocol)) return null;
        } catch  {
            return null;
        }
        try {
            await (0, _ssrfguard.assertPublicUrl)(url);
        } catch  {
            return {
                ok: false,
                html: '',
                finalUrl: url,
                error: 'blocked'
            };
        }
        // One retry on transient failures (timeouts, 403/429 bot-throttling, 5xx).
        // Without this a single flaky request flips every trust signal to
        // NOT_FOUND, which is why repeated scans disagreed with each other.
        let last = null;
        for(let attempt = 0; attempt < 2; attempt++){
            last = await this.fetchPageOnce(url);
            if (last.ok) return last;
            const status = last.status;
            const retryable = status === undefined || status === 403 || status === 429 || status >= 500;
            if (!retryable) return last;
            if (attempt === 0) {
                await new Promise((r)=>setTimeout(r, 500));
            }
        }
        return last;
    }
    async fetchPageOnce(url) {
        const controller = new AbortController();
        const timer = setTimeout(()=>controller.abort(), FETCH_TIMEOUT_MS);
        try {
            const res = await fetch(url, {
                signal: controller.signal,
                redirect: 'follow',
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) NeyroBot/1.0 (+https://neyro.com/bot)',
                    Accept: 'text/html,application/xhtml+xml'
                }
            });
            const html = await res.text();
            return {
                ok: res.ok,
                html,
                finalUrl: res.url || url,
                status: res.status
            };
        } catch (err) {
            return {
                ok: false,
                html: '',
                finalUrl: url,
                error: err.message
            };
        } finally{
            clearTimeout(timer);
        }
    }
    extractLinks(html, origin) {
        const out = new Set();
        for (const m of html.matchAll(/<a[^>]+href=["']([^"']+)["']/gi)){
            try {
                const resolved = new URL(m[1], origin).toString();
                if (resolved.startsWith(origin) || resolved.startsWith(`https://${new URL(origin).hostname}`)) {
                    out.add(resolved);
                }
            } catch  {
            // ignore malformed
            }
        }
        return Array.from(out);
    }
    extractText(html) {
        return html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    }
    /**
   * Extract company name from footer, meta tags, or schema.org markup
   */ extractCompanyName(html, text) {
        // 1. Check schema.org Organization/LocalBusiness markup
        const orgMatches = html.match(/"@type"\s*:\s*"(Organization|LocalBusiness|Corporation)"[\s\S]*?"name"\s*:\s*"([^"]+)"/gi);
        if (orgMatches) {
            for (const match of orgMatches){
                const nameMatch = match.match(/"name"\s*:\s*"([^"]+)"/i);
                if (nameMatch && nameMatch[1] && nameMatch[1].length > 1 && nameMatch[1].length < 100) {
                    return nameMatch[1].trim();
                }
            }
        }
        // 2. Check meta tags
        const metaMatches = html.match(/<meta[^>]*(property|name)=["'](og:site_name|twitter:site|application-name|author)["'][^>]*content=["']([^"']+)["']/gi);
        if (metaMatches) {
            for (const match of metaMatches){
                const contentMatch = match.match(/content=["']([^"']+)["']/i);
                if (contentMatch && contentMatch[1] && contentMatch[1].length > 1 && contentMatch[1].length < 100) {
                    return contentMatch[1].trim();
                }
            }
        }
        // 3. Check footer for copyright/company name
        const footerMatches = html.match(/<footer[\s\S]*?<\/footer>/gi);
        if (footerMatches) {
            for (const footer of footerMatches){
                // Look for copyright pattern
                const copyrightMatch = footer.match(/©|&copy;|copyright\s+(\d{4})?\s*([a-zA-Z0-9\s\-\.&]{2,80})/i);
                if (copyrightMatch && copyrightMatch[2]) {
                    return copyrightMatch[2].trim().replace(/^(all rights reserved|inc|llc|ltd|corp|corporation|gmbh|sarl|sa|bv|pty|co)\.?\s*/i, '').trim();
                }
                // Look for company name in footer text (usually short, capitalized)
                const footerText = this.extractText(footer);
                const lines = footerText.split(/\n|\|/).map((l)=>l.trim()).filter((l)=>l.length > 2 && l.length < 80);
                for (const line of lines){
                    // Skip common non-company lines
                    if (/privacy|terms|cookie|contact|copyright|©|all rights|follow us|social|newsletter/i.test(line)) continue;
                    // Company name usually has proper capitalization
                    if (/^[A-Z][a-z]+(\s+[A-Z][a-z]+)*$/.test(line) || /^[A-Z]{2,}(\s+[A-Z]{2,})*$/.test(line)) {
                        return line;
                    }
                }
            }
        }
        // 4. Check title tag for brand
        const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
        if (titleMatch && titleMatch[1]) {
            const title = titleMatch[1].trim();
            // Extract potential brand from title (first part before | - •)
            const brandPart = title.split(/[\|\-•]/)[0].trim();
            if (brandPart.length > 1 && brandPart.length < 60 && !/^\d+$/.test(brandPart)) {
                return brandPart;
            }
        }
        return null;
    }
    /**
   * Extract footer HTML for policy link detection
   */ extractFooterHtml(html) {
        const footerMatch = html.match(/<footer[\s\S]*?<\/footer>/i);
        return footerMatch ? footerMatch[0] : '';
    }
    looksSoft404(html, text) {
        const lower = text.toLowerCase();
        if (/\b(404|page not found|not found|does not exist)\b/.test(lower) && text.length < MIN_PAGE_LENGTH * 2) {
            return true;
        }
        return html.length < 200;
    }
    async persist(websiteId, scanId, signals) {
        try {
            // Idempotent: replace any prior signals for this scan.
            if (scanId) {
                await this.prisma.businessSignal.deleteMany({
                    where: {
                        scanId
                    }
                });
            }
            for (const s of signals){
                await this.prisma.businessSignal.create({
                    data: {
                        websiteId,
                        scanId,
                        type: s.type,
                        status: s.status,
                        url: s.url ?? null,
                        evidence: s.evidence ?? undefined
                    }
                });
            }
            // Fold legal pages into LegalPage rows (replace, don't duplicate).
            // Use upsert to avoid duplicates when one page covers multiple policy types.
            if (scanId) {
                for (const type of [
                    'PRIVACY_POLICY',
                    'TERMS',
                    'COOKIE_POLICY',
                    'REFUND_POLICY'
                ]){
                    const signal = signals.find((s)=>s.type === type);
                    if (signal?.status === 'FOUND' && signal.url) {
                        const pageType = type === 'TERMS' ? 'TERMS_CONDITIONS' : type;
                        // Check if a LegalPage already exists for this scan and URL
                        const existing = await this.prisma.legalPage.findFirst({
                            where: {
                                scanId,
                                discoveredUrl: signal.url
                            }
                        });
                        if (!existing) {
                            await this.prisma.legalPage.create({
                                data: {
                                    scanId,
                                    pageType,
                                    discoveredUrl: signal.url,
                                    discoverySource: 'business-legitimacy',
                                    confidence: 1,
                                    httpStatus: 200,
                                    finalUrl: signal.url
                                }
                            });
                        }
                    }
                }
            }
        } catch (err) {
            this.logger.warn(`Failed to persist trust signals: ${err.message}`);
        }
    }
    constructor(prisma){
        this.prisma = prisma;
        this.logger = new _common.Logger(BusinessLegitimacyService.name);
    }
};
BusinessLegitimacyService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], BusinessLegitimacyService);

//# sourceMappingURL=business-legitimacy.service.js.map