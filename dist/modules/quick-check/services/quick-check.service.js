"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "QuickCheckService", {
    enumerable: true,
    get: function() {
        return QuickCheckService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _urlnormalizer = require("../../../shared/utils/url-normalizer");
const _websiteservice = require("../../websites/services/website.service");
const _scanservice = require("../../scans/services/scan.service");
const _scanqueueservice = require("../../browser-scanner/infrastructure/playwright/services/scan-queue.service");
const _browserscannerinterface = require("../../browser-scanner/interfaces/browser-scanner.interface");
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
function _ts_param(paramIndex, decorator) {
    return function(target, key) {
        decorator(target, key, paramIndex);
    };
}
const DAILY_LIMIT = 60;
const PER_MINUTE_LIMIT = 5;
const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
let QuickCheckService = class QuickCheckService {
    rateLimit(key) {
        const now = Date.now();
        const arr = (this.hits.get(key) ?? []).filter((t)=>now - t < DAY_MS);
        const lastMinute = arr.filter((t)=>now - t < MINUTE_MS).length;
        if (lastMinute >= PER_MINUTE_LIMIT) {
            throw new _common.HttpException('Too many quick checks — wait a minute', _common.HttpStatus.TOO_MANY_REQUESTS);
        }
        if (arr.length >= DAILY_LIMIT) {
            throw new _common.HttpException('Daily quick-check limit reached', _common.HttpStatus.TOO_MANY_REQUESTS);
        }
        arr.push(now);
        this.hits.set(key, arr);
    }
    async run(url, userKey, ownerId) {
        this.rateLimit(userKey);
        let normalized;
        try {
            normalized = _urlnormalizer.UrlNormalizer.normalize(url);
        } catch  {
            throw new _common.HttpException('Invalid URL', _common.HttpStatus.BAD_REQUEST);
        }
        // Anonymous checks run the same browser scan but persist NOTHING — the
        // result lives only in the extension's local cache. Login = history.
        if (!ownerId) {
            return this.runEphemeral(url, normalized.origin);
        }
        const resolved = await this.websites.resolve({
            url
        });
        const website = resolved.website;
        const scan = await this.scans.createScan({
            websiteId: website.id,
            url,
            origin: normalized.origin,
            extensionVersion: 'quick-check'
        }, ownerId ?? null);
        const result = await this.scanner.scan({
            scanId: scan.id,
            targetUrl: url,
            timeoutMs: 30_000,
            attemptConsentInteraction: true
        });
        if (result.outcome === 'FAILED') {
            throw new _common.HttpException('Quick check could not complete', _common.HttpStatus.BAD_GATEWAY);
        }
        await this.pipeline.processObservations(scan, result);
        // The scan row was fetched before analysis — re-read metadata for the
        // consent verdict the pipeline just persisted, and close out the scan
        // (finalize=false leaves it PENDING, which would block later scans).
        const fresh = await this.prisma.scan.findUnique({
            where: {
                id: scan.id
            },
            select: {
                metadata: true
            }
        });
        await this.prisma.scan.update({
            where: {
                id: scan.id
            },
            data: {
                status: 'COMPLETED',
                completedAt: new Date()
            }
        });
        const [summary, trackerCount, beforeConsent, signals] = await Promise.all([
            this.prisma.scanSummary.findUnique({
                where: {
                    scanId: scan.id
                }
            }),
            this.prisma.scanTracker.count({
                where: {
                    scanId: scan.id
                }
            }),
            this.prisma.scanTracker.count({
                where: {
                    scanId: scan.id,
                    consentRelation: 'BEFORE_CONSENT'
                }
            }),
            this.prisma.businessSignal.findMany({
                where: {
                    scanId: scan.id
                },
                select: {
                    type: true,
                    status: true
                }
            })
        ]);
        const consentVerdict = fresh?.metadata?.consentVerdict ?? null;
        const found = (type)=>signals.some((s)=>s.type === type && (s.status === 'FOUND' || s.status === 'FOUND_VALID'));
        return {
            scanId: scan.id,
            hostname: website.hostname,
            // compositeScore is the real overall score; privacyScore is the legacy
            // pillar-only score and can be 0 on scans with severe findings.
            score: summary?.compositeScore ?? summary?.privacyScore ?? null,
            grade: summary?.grade ?? null,
            consentVerdict,
            trackersBeforeConsent: beforeConsent,
            trackerCount,
            cookieCount: summary?.cookieCount ?? 0,
            policies: {
                privacy: found('PRIVACY_POLICY'),
                terms: found('TERMS'),
                cookie: found('COOKIE_POLICY')
            },
            upgrade: true
        };
    }
    /**
   * Anonymous quick check: identical browser observation, zero DB writes.
   * Score/verdict/policies are computed in-memory from the raw result.
   */ async runEphemeral(url, origin) {
        const result = await this.scanner.scan({
            scanId: crypto.randomUUID(),
            targetUrl: url,
            timeoutMs: 30_000,
            attemptConsentInteraction: true
        });
        if (result.outcome === 'FAILED') {
            throw new _common.HttpException('Quick check could not complete', _common.HttpStatus.BAD_GATEWAY);
        }
        const hostname = new URL(url).hostname;
        const bannerDetected = result.consentEvents.some((e)=>e.kind === 'BANNER_DETECTED');
        const decision = result.consentEvents.find((e)=>e.kind === 'ACCEPT_CLICKED' || e.kind === 'REJECT_CLICKED');
        const decisionMs = decision?.relativeTimeMs ?? null;
        // Unique third-party hosts and when each first fired.
        const hosts = new Map();
        for (const r of result.requests){
            if (!r.isThirdParty) continue;
            const prev = hosts.get(r.hostname);
            if (prev === undefined || r.relativeTimeMs < prev) {
                hosts.set(r.hostname, r.relativeTimeMs);
            }
        }
        const trackerCount = hosts.size;
        const trackersBeforeConsent = bannerDetected && decisionMs !== null ? [
            ...hosts.values()
        ].filter((t)=>t < decisionMs).length : 0;
        let consentVerdict;
        if (!bannerDetected) consentVerdict = 'NO_BANNER';
        else if (trackersBeforeConsent > 0) consentVerdict = 'IGNORES_CONSENT';
        else if (!decision) consentVerdict = 'PARTIAL';
        else consentVerdict = 'RESPECTS_CONSENT';
        const policies = await this.quickPolicies(origin);
        // Teaser score — deliberately simple; the full scored analysis is the
        // logged-in product.
        const score = Math.max(0, Math.min(100, 100 - trackersBeforeConsent * 20 - Math.min(trackerCount * 4, 40) - (bannerDetected ? 0 : 10)));
        const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'F';
        return {
            scanId: crypto.randomUUID(),
            hostname,
            score,
            grade,
            consentVerdict,
            trackersBeforeConsent,
            trackerCount,
            cookieCount: result.cookies.length,
            policies,
            upgrade: true
        };
    }
    /** Cheap policy probe for anonymous checks — no persistence. */ async quickPolicies(origin) {
        const out = {
            privacy: false,
            terms: false,
            cookie: false
        };
        const TYPES = [
            {
                key: 'privacy',
                paths: [
                    '/privacy',
                    '/privacy-policy',
                    '/politique-de-confidentialite',
                    '/confidentialite'
                ],
                linkRe: /privacy|confidentialit|privacidad/i
            },
            {
                key: 'terms',
                paths: [
                    '/terms',
                    '/terms-of-service',
                    '/conditions',
                    '/cgu',
                    '/cgv'
                ],
                linkRe: /terms|conditions|\bcgu\b|\bcgv\b/i
            },
            {
                key: 'cookie',
                paths: [
                    '/cookie',
                    '/cookie-policy',
                    '/cookies',
                    '/politique-cookies'
                ],
                linkRe: /cookie/i
            }
        ];
        let html = '';
        try {
            const res = await fetch(origin, {
                signal: AbortSignal.timeout(6000),
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'
                }
            });
            if (res.ok) html = await res.text();
        } catch  {
            return out;
        }
        const links = Array.from(html.matchAll(/href=["']([^"']+)["']/gi)).map((m)=>m[1]).filter((h)=>h.startsWith('/') || h.startsWith(origin));
        await Promise.all(TYPES.map(async ({ key, paths, linkRe })=>{
            const linked = links.find((l)=>linkRe.test(l));
            const candidates = [
                ...linked ? [
                    linked.startsWith('http') ? linked : `${origin}${linked}`
                ] : [],
                ...paths.map((p)=>`${origin}${p}`)
            ].slice(0, 4);
            for (const url of candidates){
                try {
                    const res = await fetch(url, {
                        signal: AbortSignal.timeout(5000),
                        headers: {
                            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'
                        }
                    });
                    if (res.ok) {
                        const text = await res.text();
                        if (text.length > 300) {
                            out[key] = true;
                            return;
                        }
                    }
                } catch  {
                // try next candidate
                }
            }
        }));
        return out;
    }
    async summary(scanId, userKey) {
        const scan = await this.prisma.scan.findUnique({
            where: {
                id: scanId
            }
        });
        if (!scan) throw new _common.HttpException('Scan not found', _common.HttpStatus.NOT_FOUND);
        const website = await this.prisma.website.findUnique({
            where: {
                id: scan.websiteId
            }
        });
        const [summary, trackerCount, beforeConsent, signals] = await Promise.all([
            this.prisma.scanSummary.findUnique({
                where: {
                    scanId
                }
            }),
            this.prisma.scanTracker.count({
                where: {
                    scanId
                }
            }),
            this.prisma.scanTracker.count({
                where: {
                    scanId,
                    consentRelation: 'BEFORE_CONSENT'
                }
            }),
            this.prisma.businessSignal.findMany({
                where: {
                    scanId
                },
                select: {
                    type: true,
                    status: true
                }
            })
        ]);
        const found = (type)=>signals.some((s)=>s.type === type && (s.status === 'FOUND' || s.status === 'FOUND_VALID'));
        return {
            scanId,
            hostname: website?.domain ?? '',
            score: summary?.compositeScore ?? summary?.privacyScore ?? null,
            grade: summary?.grade ?? null,
            consentVerdict: scan.metadata?.consentVerdict ?? null,
            trackersBeforeConsent: beforeConsent,
            trackerCount,
            cookieCount: summary?.cookieCount ?? 0,
            policies: {
                privacy: found('PRIVACY_POLICY'),
                terms: found('TERMS'),
                cookie: found('COOKIE_POLICY')
            },
            upgrade: true
        };
    }
    constructor(prisma, websites, scans, pipeline, scanner){
        this.prisma = prisma;
        this.websites = websites;
        this.scans = scans;
        this.pipeline = pipeline;
        this.scanner = scanner;
        this.logger = new _common.Logger(QuickCheckService.name);
        this.hits = new Map();
    }
};
QuickCheckService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_param(4, (0, _common.Inject)(_browserscannerinterface.BROWSER_SCANNER)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _websiteservice.WebsiteService === "undefined" ? Object : _websiteservice.WebsiteService,
        typeof _scanservice.ScanService === "undefined" ? Object : _scanservice.ScanService,
        typeof _scanqueueservice.AnalysisPipelineService === "undefined" ? Object : _scanqueueservice.AnalysisPipelineService,
        typeof BrowserScanner === "undefined" ? Object : BrowserScanner
    ])
], QuickCheckService);

//# sourceMappingURL=quick-check.service.js.map