"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "MonitoringService", {
    enumerable: true,
    get: function() {
        return MonitoringService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _findingstateservice = require("./finding-state.service");
const _snapshotservice = require("./snapshot.service");
const _notificationservice = require("./notification.service");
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
let MonitoringService = class MonitoringService {
    async afterScan(scanId) {
        try {
            const scan = await this.prisma.scan.findUnique({
                where: {
                    id: scanId
                }
            });
            if (!scan) return;
            const websiteId = scan.websiteId;
            const findings = await this.prisma.finding.findMany({
                where: {
                    scanId
                }
            });
            await this.findingState.syncAfterScan(websiteId, scanId, findings);
            const snapshot = await this.snapshots.build(websiteId, scanId);
            const prev = await this.snapshots.previousSnapshot(websiteId, scanId);
            if (prev) {
                const diff = this.snapshots.computeDiff(prev, snapshot);
                await this.raiseNotifications(scan, websiteId, diff);
                snapshot.diff = diff;
            }
            await this.snapshots.save(websiteId, snapshot);
        } catch (err) {
            this.logger.warn(`Monitoring failed for scan ${scanId}: ${err.message}`);
        }
    }
    /**
   * Backfill snapshots for completed scans that predate the monitoring feature
   * (or whose monitoring didn't run), so old scans can be compared too.
   */ async ensureSnapshots(websiteId, limit = 60) {
        try {
            const scans = await this.prisma.scan.findMany({
                where: {
                    websiteId,
                    status: {
                        in: [
                            'COMPLETED',
                            'PARTIAL'
                        ]
                    }
                },
                orderBy: {
                    createdAt: 'desc'
                },
                take: limit,
                select: {
                    id: true
                }
            });
            if (scans.length === 0) return;
            const existing = await this.prisma.scanSnapshot.findMany({
                where: {
                    websiteId
                },
                select: {
                    scanId: true
                }
            });
            const have = new Set(existing.map((e)=>e.scanId));
            for (const s of scans){
                if (have.has(s.id)) continue;
                const snap = await this.snapshots.build(websiteId, s.id);
                await this.snapshots.save(websiteId, snap);
            }
        } catch (err) {
            this.logger.warn(`Snapshot backfill failed for ${websiteId}: ${err.message}`);
        }
    }
    async raiseNotifications(scan, websiteId, diff) {
        const website = await this.prisma.website.findUnique({
            where: {
                id: websiteId
            },
            select: {
                ownerId: true,
                domain: true
            }
        });
        if (!website?.ownerId) return; // only notify owners
        const userId = website.ownerId;
        if (diff.scoreDelta !== null && diff.scoreDelta <= -10) {
            await this.notifications.create(userId, websiteId, scan.id, {
                type: 'SCORE_DROP',
                severity: 'HIGH',
                title: `Privacy score dropped ${Math.abs(diff.scoreDelta)} points on ${website.domain}`,
                message: 'A new scan found a lower privacy score than the previous one.'
            });
        }
        for (const t of diff.trackers.movedBeforeConsent){
            await this.notifications.create(userId, websiteId, scan.id, {
                type: 'TRACKER_BEFORE_CONSENT',
                severity: 'HIGH',
                title: `New tracking before consent on ${website.domain}`,
                message: `${t} now starts before the visitor agrees.`
            });
        }
        for (const type of diff.trust.disappeared){
            await this.notifications.create(userId, websiteId, scan.id, {
                type: 'TRUST_DISAPPEARED',
                severity: 'MEDIUM',
                title: `${type} is no longer found on ${website.domain}`,
                message: 'A trust signal that was present before is now missing.'
            });
        }
        for (const f of diff.findings.regressed){
            await this.notifications.create(userId, websiteId, scan.id, {
                type: 'FINDING_REGRESSED',
                severity: f.severity,
                title: `A previously fixed issue returned on ${website.domain}`,
                message: `${f.type} was resolved before but has reappeared.`
            });
        }
        if (diff.seo) {
            for (const slug of diff.seo.descriptionRemoved){
                await this.notifications.create(userId, websiteId, scan.id, {
                    type: 'SEO_META_REMOVED',
                    severity: 'MEDIUM',
                    title: `A page lost its description on ${website.domain}`,
                    message: `${slug} no longer has a meta description.`
                });
            }
            for (const slug of diff.seo.brokenPages){
                await this.notifications.create(userId, websiteId, scan.id, {
                    type: 'SEO_BROKEN_PAGE',
                    severity: 'HIGH',
                    title: `A page is broken on ${website.domain}`,
                    message: `${slug} returned an error status.`
                });
            }
        }
    }
    constructor(prisma, findingState, snapshots, notifications){
        this.prisma = prisma;
        this.findingState = findingState;
        this.snapshots = snapshots;
        this.notifications = notifications;
        this.logger = new _common.Logger(MonitoringService.name);
    }
};
MonitoringService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _findingstateservice.FindingStateService === "undefined" ? Object : _findingstateservice.FindingStateService,
        typeof _snapshotservice.SnapshotService === "undefined" ? Object : _snapshotservice.SnapshotService,
        typeof _notificationservice.NotificationService === "undefined" ? Object : _notificationservice.NotificationService
    ])
], MonitoringService);

//# sourceMappingURL=monitoring.service.js.map