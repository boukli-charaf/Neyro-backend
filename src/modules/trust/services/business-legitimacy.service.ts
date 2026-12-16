import { Injectable, Logger } from '@nestjs/common';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { UrlNormalizer } from 'src/shared/utils/url-normalizer';
import { assertPublicUrl } from 'src/shared/utils/ssrf-guard';

export type TrustSignalType =
  | 'PRIVACY_POLICY'
  | 'TERMS'
  | 'COOKIE_POLICY'
  | 'REFUND_POLICY'
  | 'CONTACT'
  | 'PHONE'
  | 'ADDRESS'
  | 'BUSINESS_EMAIL'
  | 'LEGAL_ENTITY'
  | 'HTTPS';

export type TrustSignalStatus =
  | 'FOUND'
  | 'FOUND_VALID'
  | 'FOUND_SUSPICIOUS'
  | 'NOT_FOUND'
  | 'DIGITAL_BUSINESS'
  | 'NOT_APPLICABLE'
  | 'UNKNOWN';

export interface TrustSignal {
  type: TrustSignalType;
  status: TrustSignalStatus;
  url?: string | null;
  evidence?: Record<string, unknown> | null;
}

const FETCH_TIMEOUT_MS = 10_000;
const MIN_PAGE_LENGTH = 500; // Lowered from 1500 to catch shorter policy pages
const MAX_POLICY_CHECKS = 20; // Limit policy page checks to avoid timeout

// Multilingual policy keywords for content-based classification
const POLICY_KEYWORDS: Record<string, RegExp[]> = {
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
    /البيانات الشخصية/i,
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
    /الشروط والأحكام/i,
  ],
  COOKIE_POLICY: [
    /cookie/i,
    /cookies/i,
    /politique de cookies/i,
    /cookie policy/i,
    /pol.tica de cookies/i,
    /ملفات تعريف الارتباط/i,
    /سياسة ملفات تعريف الارتباط/i,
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
    /شحن/i,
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
    /الدعم/i,
  ],
};

const POLICY_PATHS: Record<string, string[]> = {
  PRIVACY_POLICY: ['/privacy', '/privacy-policy', '/legal/privacy', '/en/privacy', '/fr/privacy', '/ar/privacy', '/confidentialite', '/politique-confidentialite'],
  TERMS: ['/terms', '/terms-of-service', '/terms-and-conditions', '/legal/terms', '/en/terms', '/fr/terms', '/ar/terms', '/cgu', '/conditions-generales', '/terminos', '/condiciones'],
  COOKIE_POLICY: ['/cookie-policy', '/cookies', '/legal/cookies', '/en/cookies', '/fr/cookies', '/ar/cookies', '/politique-cookies'],
  REFUND_POLICY: ['/refund', '/refund-policy', '/returns', '/shipping', '/en/refund', '/fr/remboursement', '/ar/refund', '/remboursement', '/retours', '/reembolso'],
  CONTACT: ['/contact', '/contact-us', '/about', '/en/contact', '/fr/contact', '/ar/contact', '/contactez-nous', '/contacto'],
};

const MULTI_POLICY_INDICATORS: Record<string, RegExp[]> = {
  PRIVACY_POLICY: [/privacy|donn.e.s personnelles|protection des donn.e.s|vos droits|data protection|personal information|سياسة الخصوصية|البيانات الشخصية/i],
  TERMS: [/terms|conditions|cgu|conditions g.n.rales|t.rminos|condiciones|شروط الاستخدام|الشروط والأحكام/i],
  COOKIE_POLICY: [/cookie|cookies|politique de cookies|ملفات تعريف الارتباط|سياسة ملفات تعريف الارتباط/i],
  REFUND_POLICY: [/refund|return|shipping|remboursement|retour|livraison|reembolso|devoluci.n|استرداد|إرجاع|شحن/i],
  CONTACT: [/contact|reach|support|contactez-nous|nous contacter|contacto|soporte|اتصل بنا|الدعم/i],
};

/**
 * Verifies "trust signals" a real business needs: policies, a real phone number,
 * a real address, business email and HTTPS. Uses GET (not HEAD) and validates
 * content, because many sites block HEAD or return 200 for soft-404 pages.
 *
 * Honest wording only: we can verify a phone *looks* valid and an address *looks*
 * real — we cannot prove the business exists. Never a legal conclusion.
 */
@Injectable()
export class BusinessLegitimacyService {
  private readonly logger = new Logger(BusinessLegitimacyService.name);

  constructor(private readonly prisma: PrismaService) {}

  async analyze(
    websiteId: string,
    scanId: string | null,
    hostname: string,
  ): Promise<TrustSignal[]> {
    const cleanHost = hostname.replace(/^www\./, '');
    const origin = `https://${cleanHost}`;
    const signals: TrustSignal[] = [];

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
      evidence: companyName ? { name: companyName } : undefined,
    });

    // --- Policies with content-based classification ---
    const policyResults = await this.checkPoliciesWithContent(origin, links, homeHtml, homeText);
    signals.push(...policyResults);

    // --- Contact page (for phone/address/email) ---
    // Find the first contact link that actually resolves — a bare .find() over
    // POLICY_PATHS would always return '/contact' even when it 404s.
    let contactUrl =
      links.find((l) => POLICY_KEYWORDS.CONTACT.some((k) => k.test(l))) ?? null;
    if (!contactUrl) {
      for (const p of POLICY_PATHS.CONTACT) {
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
    signals.push(
      this.checkPhone(this.collectText(homeText, contactText), homeHtml, contactHtml),
    );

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
      evidence: home?.ok ? { finalUrl: home.finalUrl } : { error: home?.error },
    });

    await this.persist(websiteId, scanId, signals);
    return signals;
  }

  private async updateBusinessType(websiteId: string, addressSignal: TrustSignal): Promise<void> {
    const businessType = addressSignal.status === 'FOUND' || addressSignal.status === 'FOUND_SUSPICIOUS'
      ? 'PHYSICAL'
      : 'DIGITAL';
    
    await this.prisma.website.update({
      where: { id: websiteId },
      data: { businessType },
    });
  }

  /**
   * Check policies using both URL paths AND content analysis.
   * A single page can satisfy multiple policy types.
   * Supports French, Arabic, English.
   */
  private async checkPoliciesWithContent(
    origin: string,
    links: string[],
    homeHtml: string,
    homeText: string,
  ): Promise<TrustSignal[]> {
    const signals: TrustSignal[] = [];
    const foundPolicies = new Map<string, { url: string; html: string; text: string; types: string[] }>();
    const homeTextLower = homeText.toLowerCase();

    // Collect all candidate URLs from links and known paths
    const candidates = new Set<string>();
    for (const link of links) {
      for (const [type, keywords] of Object.entries(POLICY_KEYWORDS)) {
        if (keywords.some(k => k.test(link))) {
          candidates.add(link);
        }
      }
    }
    for (const [type, paths] of Object.entries(POLICY_PATHS)) {
      for (const path of paths) {
        candidates.add(`${origin}${path}`);
      }
    }

    // Check candidate URLs in parallel batches — bounded by MAX_POLICY_CHECKS
    // so a page with hundreds of policy-looking links can't stall the scan.
    const urls = Array.from(candidates).slice(0, MAX_POLICY_CHECKS);
    const CONCURRENCY = 4;
    for (let i = 0; i < urls.length; i += CONCURRENCY) {
      await Promise.all(
        urls.slice(i, i + CONCURRENCY).map(async (url) => {
          const page = await this.fetchPage(url);
          if (!page?.ok) return;

          const text = this.extractText(page.html).toLowerCase();

          // Determine which policy types this page satisfies
          const matchedTypes: string[] = [];
          for (const [type, indicators] of Object.entries(MULTI_POLICY_INDICATORS)) {
            if (indicators.some((ind) => ind.test(text))) {
              matchedTypes.push(type);
            }
          }

          // SPA catch-alls serve the homepage for every unknown path — a
          // candidate whose text is the homepage is not a real policy page.
          if (matchedTypes.length > 0 && !this.isSameContent(text, homeTextLower)) {
            foundPolicies.set(url, { url, html: page.html, text, types: matchedTypes });
          }
        }),
      );
    }

    // Also check home page for policy content (including footer)
    const footerHtml = this.extractFooterHtml(homeHtml);
    const footerText = footerHtml ? this.extractText(footerHtml).toLowerCase() : '';
    const homeLower = homeText.toLowerCase();
    const combinedHomeText = homeLower + ' ' + footerText;
    
    const homeMatchedTypes: string[] = [];
    for (const [type, indicators] of Object.entries(MULTI_POLICY_INDICATORS)) {
      if (indicators.some(ind => ind.test(combinedHomeText))) {
        homeMatchedTypes.push(type);
      }
    }
    if (homeMatchedTypes.length > 0) {
      foundPolicies.set(origin, { url: origin, html: homeHtml, text: combinedHomeText, types: homeMatchedTypes });
    }

    // Generate signals for each policy type
    const policyTypes = ['PRIVACY_POLICY', 'TERMS', 'COOKIE_POLICY', 'REFUND_POLICY', 'CONTACT'] as const;
    
    for (const type of policyTypes) {
      // Find the best matching page for this policy type
      let bestMatch: { url: string; html: string; text: string; types: string[] } | null = null;
      
      for (const [, policy] of foundPolicies) {
        if (policy.types.includes(type)) {
          bestMatch = policy;
          break; // First match wins (could be improved with scoring)
        }
      }

      if (bestMatch) {
        // A page only counts as a policy page if it actually looks like one:
        // the homepage must target the policy in its <title>/headings (footer
        // link labels like "Cookies" must not qualify), and other pages need a
        // policy-ish URL or a matching <title> — a blog post mentioning
        // "cookies" is not a cookie policy.
        const qualifies =
          bestMatch.url === origin
            ? this.pageTargetsPolicy(bestMatch.html, type)
            : this.looksLikePolicyPage(bestMatch.url, bestMatch.html, type);
        const notSoft404 = !this.looksSoft404(bestMatch.html, bestMatch.text);
        const hasContent = bestMatch.text.length > MIN_PAGE_LENGTH;

        if (qualifies && notSoft404 && hasContent) {
          signals.push({ 
            type: type as TrustSignalType, 
            status: 'FOUND', 
            url: bestMatch.url, 
            evidence: { 
              length: bestMatch.text.length,
              matchedTypes: bestMatch.types,
              note: bestMatch.types.length > 1 ? `Also covers: ${bestMatch.types.filter(t => t !== type).join(', ')}` : undefined
            } 
          });
          continue;
        }
      }

      // Fallback: a cookie policy genuinely covered inside the privacy policy
      // needs a dedicated cookies section — a passing mention of "cookies"
      // (which nearly every privacy policy has) is not a cookie policy.
      if (type === 'COOKIE_POLICY') {
        const privacy = Array.from(foundPolicies.values()).find(p => p.types.includes('PRIVACY_POLICY'));
        if (privacy && this.privacyCoversCookies(privacy.html, privacy.text)) {
          signals.push({
            type: 'COOKIE_POLICY',
            status: 'FOUND',
            url: privacy.url,
            evidence: { note: 'Covered inside the privacy policy', matchedTypes: privacy.types },
          });
          continue;
        }
      }

      signals.push({ type: type as TrustSignalType, status: 'NOT_FOUND' });
    }

    return signals;
  }

  /** <title> content of a page, used to verify a page is really about a policy. */
  private extractTitle(html: string): string {
    const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    return m ? m[1].replace(/\s+/g, ' ').trim() : '';
  }

  /**
   * True when the page's own identity (title or top-level headings) names the
   * policy — used for the homepage, where body text alone is unreliable
   * because footers and banners mention every policy keyword.
   */
  private pageTargetsPolicy(html: string, type: string): boolean {
    const keywords = POLICY_KEYWORDS[type] ?? [];
    const title = this.extractTitle(html);
    if (title && keywords.some((k) => k.test(title))) return true;
    const headings = html.match(/<h[12][^>]*>[\s\S]*?<\/h[12]>/gi) ?? [];
    return headings.some((h) => {
      const text = h.replace(/<[^>]+>/g, ' ');
      return keywords.some((k) => k.test(text));
    });
  }

  /**
   * True when a non-homepage candidate plausibly IS the policy page: its URL
   * path looks legal/policy-ish, or its <title> names the policy.
   */
  private looksLikePolicyPage(url: string, html: string, type: string): boolean {
    try {
      const path = new URL(url).pathname.toLowerCase();
      // The path must name THIS policy type — a generic legal-looking path
      // must not qualify a page for every policy type at once.
      const keywords = POLICY_KEYWORDS[type] ?? [];
      if (keywords.some((k) => k.test(path))) return true;
      if (
        (POLICY_PATHS[type] ?? []).some(
          (p) => path === p || path.startsWith(`${p}/`),
        )
      ) {
        return true;
      }
    } catch {
      // fall through to title check
    }
    return this.pageTargetsPolicy(html, type);
  }

  /**
   * True when two page texts are effectively the same document — used to
   * detect SPA/server catch-alls that return the homepage for any path.
   */
  private isSameContent(textA: string, textB: string): boolean {
    const wordsA = new Set(textA.split(/\s+/).filter((w) => w.length > 2));
    const wordsB = new Set(textB.split(/\s+/).filter((w) => w.length > 2));
    if (wordsA.size === 0 || wordsB.size === 0) return false;
    let overlap = 0;
    for (const w of wordsA) if (wordsB.has(w)) overlap++;
    return overlap / Math.min(wordsA.size, wordsB.size) > 0.85;
  }

  /**
   * True when a privacy policy has a real cookies section — a dedicated
   * heading or explicit cookie-policy wording — rather than a casual mention.
   */
  private privacyCoversCookies(html: string, text: string): boolean {
    if (/<h[1-6][^>]*>[\s\S]*?cookie[\s\S]*?<\/h[1-6]>/i.test(html)) return true;
    return /cookie (policy|notice|statement|settings|preferences)/i.test(text) ||
      /politique de cookies|pol.tica de cookies|سياسة ملفات تعريف/i.test(text) ||
      /use[s]?\s+(of\s+)?cookies/i.test(text);
  }

  private checkPhone(
    text: string,
    homeHtml: string,
    contactHtml?: string,
  ): TrustSignal {
    const candidates = new Set<string>();
    for (const m of (homeHtml + (contactHtml ?? '')).matchAll(
      /tel:([^"'>\s]+)/gi,
    )) {
      candidates.add(m[1]);
    }
    for (const m of text.matchAll(/\+?[\d][\d\s().-]{6,}\d/g)) {
      candidates.add(m[0].trim());
    }

    for (const raw of candidates) {
      if (this.isPlaceholderPhone(raw)) continue;
      // Normalize international "00" prefix to "+" and try the site's likely
      // regions — Algerian numbers (05…, +213…) fail as US/GB otherwise.
      const normalized = raw.trim().replace(/^00(?=\d)/, '+');
      const parsed =
        parsePhoneNumberFromString(normalized) ??
        parsePhoneNumberFromString(normalized, 'DZ') ??
        parsePhoneNumberFromString(normalized, 'US') ??
        parsePhoneNumberFromString(normalized, 'GB');
      if (parsed?.isValid()) {
        return {
          type: 'PHONE',
          status: 'FOUND_VALID',
          evidence: { raw, formatted: parsed.formatInternational() },
        };
      }
    }
    return { type: 'PHONE', status: 'NOT_FOUND' };
  }

  private isPlaceholderPhone(raw: string): boolean {
    const digits = raw.replace(/\D/g, '');
    if (digits.length < 7) return true;
    if (/^(\d)\1+$/.test(digits)) return true; // repeated digits
    if (/^0?555/.test(digits) || digits.startsWith('1234567')) return true;
    if (digits.startsWith('0000000')) return true;
    return false;
  }

  private checkAddress(
    homeHtml: string,
    contactHtml: string | undefined,
    text: string,
  ): TrustSignal {
    const html = homeHtml + (contactHtml ?? '');
    if (/PostalAddress|schema\.org\/PostalAddress/i.test(html)) {
      return { type: 'ADDRESS', status: 'FOUND', evidence: { via: 'schema.org' } };
    }
    if (/<address[\s>]/i.test(html)) {
      return { type: 'ADDRESS', status: 'FOUND', evidence: { via: '<address>' } };
    }
    // Street + postcode heuristic.
    if (/\d{1,5}\s+[A-Za-z0-9.]+\s+(street|st\.|road|rd\.|avenue|ave\.|boulevard|blvd\.|lane|ln\.|drive|dr\.)/i.test(text)) {
      return { type: 'ADDRESS', status: 'FOUND', evidence: { via: 'pattern' } };
    }
    if (/\b\d{5}(-\d{4})?\b/.test(text) && /,\s*[A-Za-z]{2}\s+\d{5}/.test(text)) {
      return { type: 'ADDRESS', status: 'FOUND', evidence: { via: 'postcode' } };
    }
    // Check for suspicious/placeholder addresses
    if (this.isSuspiciousAddress(text)) {
      return { type: 'ADDRESS', status: 'FOUND_SUSPICIOUS', evidence: { note: 'Address appears to be a placeholder or template' } };
    }
    // No address found - this is a digital business
    return { type: 'ADDRESS', status: 'DIGITAL_BUSINESS', evidence: { note: 'No physical address was listed. That\'s normal for online-only businesses.' } };
  }

  private isSuspiciousAddress(text: string): boolean {
    const lower = text.toLowerCase();
    // Common placeholder patterns
    const placeholderPatterns = [
      /123\s+(main|fake|test|example)\s+(st|street|rd|road|ave|avenue)/i,
      /lorem\s+ipsum/i,
      /your\s+address\s+here/i,
      /\[.*address.*\]/i,
      /address\s+line\s+\d/i,
      /street\s+address/i,
      /city,\s*state\s+zip/i,
    ];
    return placeholderPatterns.some(p => p.test(lower));
  }

  private checkBusinessEmail(
    homeHtml: string,
    contactHtml: string | undefined,
    domain: string,
  ): TrustSignal {
    const html = homeHtml + (contactHtml ?? '');
    const emails = new Set<string>();
    for (const m of html.matchAll(/mailto:([^"'>\s?]+)/gi)) emails.add(m[1]);
    for (const m of html.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)) {
      emails.add(m[0]);
    }
    const freeMail = /@(gmail|yahoo|hotmail|outlook|aol|icloud|proton)\./i;
    for (const email of emails) {
      if (email.endsWith(`@${domain}`) || email.endsWith(`@www.${domain}`)) {
        return { type: 'BUSINESS_EMAIL', status: 'FOUND', evidence: { email } };
      }
      if (!freeMail.test(email)) {
        return { type: 'BUSINESS_EMAIL', status: 'FOUND', evidence: { email } };
      }
    }
    return { type: 'BUSINESS_EMAIL', status: 'NOT_FOUND' };
  }

  private collectText(...parts: string[]): string {
    return parts.join(' ');
  }

  private async fetchPage(
    url: string,
  ): Promise<{ ok: boolean; html: string; finalUrl: string; error?: string; status?: number } | null> {
    try {
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    } catch {
      return null;
    }
    try {
      await assertPublicUrl(url);
    } catch {
      return { ok: false, html: '', finalUrl: url, error: 'blocked' };
    }

    // One retry on transient failures (timeouts, 403/429 bot-throttling, 5xx).
    // Without this a single flaky request flips every trust signal to
    // NOT_FOUND, which is why repeated scans disagreed with each other.
    let last: Awaited<ReturnType<BusinessLegitimacyService['fetchPageOnce']>> | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      last = await this.fetchPageOnce(url);
      if (last.ok) return last;
      const status = last.status;
      const retryable =
        status === undefined ||
        status === 403 ||
        status === 429 ||
        status >= 500;
      if (!retryable) return last;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    return last;
  }

  private async fetchPageOnce(
    url: string,
  ): Promise<{ ok: boolean; html: string; finalUrl: string; error?: string; status?: number }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) NeyroBot/1.0 (+https://neyro.com/bot)',
          Accept: 'text/html,application/xhtml+xml',
        },
      });
      const html = await res.text();
      return { ok: res.ok, html, finalUrl: res.url || url, status: res.status };
    } catch (err) {
      return { ok: false, html: '', finalUrl: url, error: (err as Error).message };
    } finally {
      clearTimeout(timer);
    }
  }

  private extractLinks(html: string, origin: string): string[] {
    const out = new Set<string>();
    for (const m of html.matchAll(/<a[^>]+href=["']([^"']+)["']/gi)) {
      try {
        const resolved = new URL(m[1], origin).toString();
        if (resolved.startsWith(origin) || resolved.startsWith(`https://${new URL(origin).hostname}`)) {
          out.add(resolved);
        }
      } catch {
        // ignore malformed
      }
    }
    return Array.from(out);
  }

  private extractText(html: string): string {
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Extract company name from footer, meta tags, or schema.org markup
   */
  private extractCompanyName(html: string, text: string): string | null {
    // 1. Check schema.org Organization/LocalBusiness markup
    const orgMatches = html.match(/"@type"\s*:\s*"(Organization|LocalBusiness|Corporation)"[\s\S]*?"name"\s*:\s*"([^"]+)"/gi);
    if (orgMatches) {
      for (const match of orgMatches) {
        const nameMatch = match.match(/"name"\s*:\s*"([^"]+)"/i);
        if (nameMatch && nameMatch[1] && nameMatch[1].length > 1 && nameMatch[1].length < 100) {
          return nameMatch[1].trim();
        }
      }
    }

    // 2. Check meta tags
    const metaMatches = html.match(/<meta[^>]*(property|name)=["'](og:site_name|twitter:site|application-name|author)["'][^>]*content=["']([^"']+)["']/gi);
    if (metaMatches) {
      for (const match of metaMatches) {
        const contentMatch = match.match(/content=["']([^"']+)["']/i);
        if (contentMatch && contentMatch[1] && contentMatch[1].length > 1 && contentMatch[1].length < 100) {
          return contentMatch[1].trim();
        }
      }
    }

    // 3. Check footer for copyright/company name
    const footerMatches = html.match(/<footer[\s\S]*?<\/footer>/gi);
    if (footerMatches) {
      for (const footer of footerMatches) {
        // Look for copyright pattern
        const copyrightMatch = footer.match(/©|&copy;|copyright\s+(\d{4})?\s*([a-zA-Z0-9\s\-\.&]{2,80})/i);
        if (copyrightMatch && copyrightMatch[2]) {
          return copyrightMatch[2].trim().replace(/^(all rights reserved|inc|llc|ltd|corp|corporation|gmbh|sarl|sa|bv|pty|co)\.?\s*/i, '').trim();
        }
        // Look for company name in footer text (usually short, capitalized)
        const footerText = this.extractText(footer);
        const lines = footerText.split(/\n|\|/).map(l => l.trim()).filter(l => l.length > 2 && l.length < 80);
        for (const line of lines) {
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
   */
  private extractFooterHtml(html: string): string {
    const footerMatch = html.match(/<footer[\s\S]*?<\/footer>/i);
    return footerMatch ? footerMatch[0] : '';
  }

  private looksSoft404(html: string, text: string): boolean {
    const lower = text.toLowerCase();
    if (/\b(404|page not found|not found|does not exist)\b/.test(lower) && text.length < MIN_PAGE_LENGTH * 2) {
      return true;
    }
    return html.length < 200;
  }

  private async persist(
    websiteId: string,
    scanId: string | null,
    signals: TrustSignal[],
  ): Promise<void> {
    try {
      // Idempotent: replace any prior signals for this scan.
      if (scanId) {
        await this.prisma.businessSignal.deleteMany({ where: { scanId } });
      }
      for (const s of signals) {
        await this.prisma.businessSignal.create({
          data: {
            websiteId,
            scanId,
            type: s.type,
            status: s.status,
            url: s.url ?? null,
            evidence: (s.evidence ?? undefined) as object | undefined,
          },
        });
      }
      // Fold legal pages into LegalPage rows (replace, don't duplicate).
      // Use upsert to avoid duplicates when one page covers multiple policy types.
      if (scanId) {
        for (const type of ['PRIVACY_POLICY', 'TERMS', 'COOKIE_POLICY', 'REFUND_POLICY'] as const) {
          const signal = signals.find((s) => s.type === type);
          if (signal?.status === 'FOUND' && signal.url) {
            const pageType =
              type === 'TERMS'
                ? 'TERMS_CONDITIONS'
                : (type as 'PRIVACY_POLICY' | 'COOKIE_POLICY' | 'REFUND_POLICY');
            // Check if a LegalPage already exists for this scan and URL
            const existing = await this.prisma.legalPage.findFirst({
              where: { scanId, discoveredUrl: signal.url },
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
                  finalUrl: signal.url,
                },
              });
            }
          }
        }
      }
    } catch (err) {
      this.logger.warn(
        `Failed to persist trust signals: ${(err as Error).message}`,
      );
    }
  }
}