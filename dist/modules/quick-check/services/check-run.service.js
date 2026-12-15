"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CheckRunService", {
    enumerable: true,
    get: function() {
        return CheckRunService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _websiteservice = require("../../websites/services/website.service");
const _scanservice = require("../../scans/services/scan.service");
const _scanqueueservice = require("../../browser-scanner/infrastructure/playwright/services/scan-queue.service");
const _scanprogressservice = require("../../progress/services/scan-progress.service");
const _businesslegitimacyservice = require("../../trust/services/business-legitimacy.service");
const _seoscanjobservice = require("../../seo/seo-scan-job.service");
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
const ACTIVE = [
    'PENDING',
    'RUNNING',
    'PROCESSING'
];
let CheckRunService = class CheckRunService {
    async start(websiteId, type, userId) {
        const active = await this.prisma.scan.findFirst({
            where: {
                websiteId,
                status: {
                    in: ACTIVE
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
        if (active) {
            const metadata = active.metadata;
            const ownerId = metadata?.ownerId;
            if (ownerId === userId) {
                return {
                    runId: active.id,
                    status: active.status,
                    existing: true
                };
            }
        // Active scan belongs to different owner — treat as no active scan for this user
        }
        const website = await this.prisma.website.findUnique({
            where: {
                id: websiteId
            }
        });
        if (!website) throw new _common.NotFoundException('Website not found');
        const origin = website.normalizedUrl;
        const scan = await this.scans.createScan({
            websiteId,
            url: origin,
            origin,
            extensionVersion: 'full-check'
        }, userId);
        if (type === 'FULL') {
            const meta = scan.metadata ?? {};
            await this.prisma.scan.update({
                where: {
                    id: scan.id
                },
                data: {
                    metadata: {
                        ...meta,
                        deferCompletion: true
                    }
                }
            });
        }
        if (type === 'SEO') {
            this.seoJob.start(website.domain);
            // Merge, don't replace — a bare { completedAt } wipes ownerId/targetUrl
            // and makes the scan unreadable (ownership check 404s).
            const meta = scan.metadata ?? {};
            await this.prisma.scan.update({
                where: {
                    id: scan.id
                },
                data: {
                    status: 'COMPLETED',
                    metadata: {
                        ...meta,
                        completedAt: new Date().toISOString()
                    }
                }
            });
            return {
                runId: scan.id,
                status: 'COMPLETED'
            };
        }
        await this.progress.init(scan.id, type === 'FULL' ? 'full' : 'consent');
        this.queue.enqueueAnalysis(scan.id);
        if (type === 'FULL') {
            void this.runTrustAndSeo(scan.id, website.id, website.domain);
        }
        return {
            runId: scan.id,
            status: 'PENDING'
        };
    }
    async runTrustAndSeo(scanId, websiteId, hostname) {
        // Trust (independent of the browser) — update trust_signals stage.
        await this.progress.start(scanId, 'trust_signals', 'full');
        try {
            await this.legitimacy.analyze(websiteId, scanId, hostname);
            await this.progress.complete(scanId, 'trust_signals', 'full', {
                detail: 'Trust checked',
                severity: 'ok'
            });
        } catch (err) {
            await this.progress.fail(scanId, 'trust_signals', 'full', 'Trust check failed');
        }
        // SEO (independent) — map job stages into the full progress.
        await this.progress.start(scanId, 'robots_sitemap', 'full');
        const job = await this.seoJob.start(hostname);
        for(let i = 0; i < 120; i++){
            const st = this.seoJob.getState(hostname);
            const robots = st.stages.find((s)=>s.key === 'robots_sitemap');
            const analyze = st.stages.find((s)=>s.key === 'analyze_pages');
            if (robots?.status === 'done') {
                await this.progress.complete(scanId, 'robots_sitemap', 'full', {
                    detail: robots.detail,
                    severity: robots.severity ?? 'ok'
                });
                await this.progress.complete(scanId, 'discover_pages', 'full', {
                    detail: `${st.total} pages`,
                    severity: 'ok'
                });
                await this.progress.start(scanId, 'analyze_pages', 'full');
            }
            if (analyze?.counts) {
                await this.progress.counts(scanId, 'analyze_pages', 'full', analyze.counts.done, analyze.counts.total);
            }
            if (st.status === 'done' || st.status === 'error') {
                await this.progress.complete(scanId, 'analyze_pages', 'full', {
                    detail: `${st.analyzed} pages`,
                    severity: st.failed > 0 ? 'warn' : 'ok'
                });
                await this.progress.complete(scanId, 'onpage_checks', 'full', {
                    detail: 'Checked',
                    severity: 'ok'
                });
                await this.progress.complete(scanId, 'score', 'full', {
                    detail: 'Scored',
                    severity: 'ok'
                });
                break;
            }
            await new Promise((r)=>setTimeout(r, 1000));
        }
        await this.progress.complete(scanId, 'compare', 'full', {
            detail: 'Compared',
            severity: 'ok'
        });
        await this.progress.finish(scanId, 'full');
        const fresh = await this.prisma.scan.findUnique({
            where: {
                id: scanId
            },
            select: {
                metadata: true
            }
        });
        const meta = fresh?.metadata ?? {};
        await this.prisma.scan.update({
            where: {
                id: scanId
            },
            data: {
                status: 'COMPLETED',
                metadata: {
                    ...meta,
                    completedAt: new Date().toISOString()
                }
            }
        });
        this.logger.log(`Full check ${scanId} completed`);
    }
    constructor(prisma, websites, scans, queue, progress, legitimacy, seoJob){
        this.prisma = prisma;
        this.websites = websites;
        this.scans = scans;
        this.queue = queue;
        this.progress = progress;
        this.legitimacy = legitimacy;
        this.seoJob = seoJob;
        this.logger = new _common.Logger(CheckRunService.name);
    }
};
CheckRunService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _websiteservice.WebsiteService === "undefined" ? Object : _websiteservice.WebsiteService,
        typeof _scanservice.ScanService === "undefined" ? Object : _scanservice.ScanService,
        typeof _scanqueueservice.ScanQueueService === "undefined" ? Object : _scanqueueservice.ScanQueueService,
        typeof _scanprogressservice.ScanProgressService === "undefined" ? Object : _scanprogressservice.ScanProgressService,
        typeof _businesslegitimacyservice.BusinessLegitimacyService === "undefined" ? Object : _businesslegitimacyservice.BusinessLegitimacyService,
        typeof _seoscanjobservice.SeoScanJobService === "undefined" ? Object : _seoscanjobservice.SeoScanJobService
    ])
], CheckRunService);

//# sourceMappingURL=check-run.service.js.map