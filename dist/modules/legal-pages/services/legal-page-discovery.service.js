"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "LegalPageDiscoveryService", {
    enumerable: true,
    get: function() {
        return LegalPageDiscoveryService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _scanrepository = require("../../scans/repositories/scan.repository");
const _websiterepository = require("../../websites/repositories/website.repository");
const _client = require("@prisma/client");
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
const PRIVACY_ANCHOR_PATTERNS = [
    /privacy\s*policy/i,
    /privacy\s*notice/i,
    /data\s*privacy/i,
    /data\s*protection/i,
    /politique\s*de\s*confidentialit/i,
    /donn[eé]es\s*personnelles/i
];
const TERMS_ANCHOR_PATTERNS = [
    /terms\s*(of\s*service|and\s*conditions|of\s*use)/i,
    /terms\s*&\s*conditions/i,
    /terms\s*conditions/i,
    /legal\s*terms?/i,
    /conditions\s*g[eé]n[eé]rales/i,
    /cgu\b/i
];
const COOKIE_ANCHOR_PATTERNS = [
    /cookie\s*policy/i,
    /cookie\s*notice/i,
    /politique\s*de\s*cookies/i
];
const REFUND_ANCHOR_PATTERNS = [
    /refund\s*policy/i,
    /refunds?/i,
    /cancellation\s*policy/i,
    /returns?\s*(and|&)\s*refunds?/i,
    /subscription\s*cancellation/i
];
const KNOWN_PATH_PATTERNS = [
    '/privacy',
    '/privacy-policy',
    '/privacy_policy',
    '/privacy-notice',
    '/data-privacy',
    '/legal/privacy',
    '/politique-de-confidentialite',
    '/terms',
    '/terms-of-service',
    '/terms-conditions',
    '/terms-of-use',
    '/legal/terms',
    '/cgu',
    '/cookie-policy',
    '/cookie-notice',
    '/refund',
    '/refund-policy',
    '/cancellation',
    '/returns'
];
let LegalPageDiscoveryService = class LegalPageDiscoveryService {
    async discoverFromScan(scanId) {
        const scan = await this.scanRepository.findById(scanId);
        if (!scan) return;
        const website = await this.websiteRepository.findById(scan.websiteId);
        if (!website) return;
        const origin = website.normalizedUrl;
        const hostname = website.domain;
        const events = await this.prisma.scanEvent.findMany({
            where: {
                scanId
            }
        });
        const typedEvents = events.map((e)=>({
                ...e,
                metadata: e.metadata ?? null
            }));
        const pageUrls = this.extractPageUrls(typedEvents, origin);
        const candidates = this.collectCandidates(typedEvents, pageUrls, origin, hostname);
        await this.prisma.$transaction(async (tx)=>{
            await tx.legalPage.deleteMany({
                where: {
                    scanId
                }
            });
            for (const candidate of candidates){
                const httpStatus = await this.fetchPageStatus(candidate.url);
                if (httpStatus && httpStatus >= 200 && httpStatus < 400) {
                    const pageType = this.determinePageType(candidate);
                    if (pageType) {
                        await tx.legalPage.create({
                            data: {
                                scanId,
                                pageType,
                                discoveredUrl: candidate.url,
                                discoverySource: candidate.source,
                                confidence: candidate.confidence,
                                pageTitle: candidate.title,
                                httpStatus,
                                finalUrl: candidate.url,
                                metadata: {
                                    anchorText: candidate.anchorText,
                                    pathPattern: candidate.pathPattern
                                }
                            }
                        });
                    }
                }
            }
        });
    }
    async findByScanId(scanId) {
        return this.prisma.legalPage.findMany({
            where: {
                scanId
            },
            orderBy: {
                discoveredAt: 'desc'
            }
        });
    }
    extractPageUrls(events, origin) {
        const urls = [];
        const seen = new Set();
        for (const ev of events){
            if (ev.type !== 'PAGE_LOADED') continue;
            const meta = ev.metadata;
            const url = typeof meta?.url === 'string' ? meta.url : '';
            if (!url || !url.startsWith(origin)) continue;
            const normalized = url.replace(/\/+$/, '') || '/';
            if (!seen.has(normalized)) {
                seen.add(normalized);
                urls.push(normalized);
            }
        }
        if (urls.length === 0) {
            urls.push(origin);
        }
        return urls;
    }
    collectCandidates(events, pageUrls, origin, hostname) {
        const candidates = [];
        const seenUrls = new Set();
        for (const url of pageUrls){
            const path = new URL(url).pathname;
            const lowerPath = path.toLowerCase();
            for (const pattern of KNOWN_PATH_PATTERNS){
                if (lowerPath.includes(pattern)) {
                    const pageType = this.pathToPageType(pattern);
                    if (pageType && !seenUrls.has(url)) {
                        seenUrls.add(url);
                        candidates.push({
                            url,
                            source: 'path-pattern',
                            confidence: 0.8,
                            pathPattern: pattern
                        });
                    }
                    break;
                }
            }
        }
        for (const ev of events){
            if (ev.type !== 'NETWORK_REQUEST') continue;
            const meta = ev.metadata;
            const url = typeof meta?.url === 'string' ? meta.url : '';
            if (!url) continue;
            const lowerUrl = url.toLowerCase();
            for (const pattern of KNOWN_PATH_PATTERNS){
                if (lowerUrl.includes(pattern)) {
                    const pageType = this.pathToPageType(pattern);
                    if (pageType && !seenUrls.has(url)) {
                        seenUrls.add(url);
                        candidates.push({
                            url,
                            source: 'network-request',
                            confidence: 0.7,
                            pathPattern: pattern
                        });
                    }
                    break;
                }
            }
        }
        return candidates;
    }
    pathToPageType(pattern) {
        if (pattern.includes('privacy')) return _client.LegalPageType.PRIVACY_POLICY;
        if (pattern.includes('terms') || pattern.includes('cgu')) return _client.LegalPageType.TERMS_CONDITIONS;
        if (pattern.includes('cookie')) return _client.LegalPageType.COOKIE_POLICY;
        if (pattern.includes('refund') || pattern.includes('cancellation') || pattern.includes('return')) return _client.LegalPageType.REFUND_POLICY;
        return null;
    }
    determinePageType(candidate) {
        const url = candidate.url.toLowerCase();
        const anchor = (candidate.anchorText ?? '').toLowerCase();
        const combined = `${url} ${anchor}`;
        if (PRIVACY_ANCHOR_PATTERNS.some((p)=>p.test(combined))) return _client.LegalPageType.PRIVACY_POLICY;
        if (TERMS_ANCHOR_PATTERNS.some((p)=>p.test(combined))) return _client.LegalPageType.TERMS_CONDITIONS;
        if (COOKIE_ANCHOR_PATTERNS.some((p)=>p.test(combined))) return _client.LegalPageType.COOKIE_POLICY;
        if (REFUND_ANCHOR_PATTERNS.some((p)=>p.test(combined))) return _client.LegalPageType.REFUND_POLICY;
        if (candidate.pathPattern) return this.pathToPageType(candidate.pathPattern);
        return null;
    }
    async fetchPageStatus(url) {
        try {
            const controller = new AbortController();
            const timeout = setTimeout(()=>controller.abort(), 10000);
            const response = await fetch(url, {
                method: 'HEAD',
                signal: controller.signal,
                redirect: 'manual'
            });
            clearTimeout(timeout);
            return response.status;
        } catch  {
            return null;
        }
    }
    constructor(prisma, scanRepository, websiteRepository){
        this.prisma = prisma;
        this.scanRepository = scanRepository;
        this.websiteRepository = websiteRepository;
        this.logger = new _common.Logger(LegalPageDiscoveryService.name);
    }
};
LegalPageDiscoveryService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository,
        typeof _websiterepository.WebsiteRepository === "undefined" ? Object : _websiterepository.WebsiteRepository
    ])
], LegalPageDiscoveryService);

//# sourceMappingURL=legal-page-discovery.service.js.map