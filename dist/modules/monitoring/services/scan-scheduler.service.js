"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ScanSchedulerService", {
    enumerable: true,
    get: function() {
        return ScanSchedulerService;
    }
});
const _common = require("@nestjs/common");
const _schedule = require("@nestjs/schedule");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _scanservice = require("../../scans/services/scan.service");
const _scanqueueservice = require("../../browser-scanner/infrastructure/playwright/services/scan-queue.service");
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
const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVE_STATES = [
    'PENDING',
    'RUNNING',
    'PROCESSING'
];
let ScanSchedulerService = class ScanSchedulerService {
    async tick() {
        if (this.running) return;
        this.running = true;
        try {
            const websites = await this.prisma.website.findMany({
                where: {
                    ownerId: {
                        not: null
                    },
                    scanFrequency: {
                        in: [
                            'DAILY',
                            'WEEKLY'
                        ]
                    }
                }
            });
            for (const website of websites){
                await this.maybeScan(website);
            }
        } catch (err) {
            this.logger.error(`Scheduler tick failed: ${err.message}`);
        } finally{
            this.running = false;
        }
    }
    async maybeScan(website) {
        if (!website.ownerId) return;
        // Plan limits: free = weekly only; paid = daily + weekly.
        const plan = await this.prisma.subscriptionPlan.findUnique({
            where: {
                userId: website.ownerId
            }
        });
        const intervalMs = website.scanFrequency === 'DAILY' ? plan?.isActive ? DAY_MS : 7 * DAY_MS // free plan downgrades daily → weekly
         : 7 * DAY_MS;
        const latest = await this.prisma.scan.findFirst({
            where: {
                websiteId: website.id
            },
            orderBy: {
                createdAt: 'desc'
            },
            select: {
                createdAt: true,
                status: true
            }
        });
        if (latest && ACTIVE_STATES.includes(latest.status)) return; // already running
        if (latest && Date.now() - latest.createdAt.getTime() < intervalMs) return;
        const scan = await this.scans.createScan({
            websiteId: website.id,
            url: website.normalizedUrl,
            origin: website.normalizedUrl,
            extensionVersion: 'scheduler'
        }, website.ownerId);
        this.queue.enqueueAnalysis(scan.id);
        this.logger.log(`Scheduled ${website.scanFrequency} scan enqueued for ${website.domain}`);
    }
    constructor(prisma, scans, queue){
        this.prisma = prisma;
        this.scans = scans;
        this.queue = queue;
        this.logger = new _common.Logger(ScanSchedulerService.name);
        this.running = false;
    }
};
_ts_decorate([
    (0, _schedule.Cron)(_schedule.CronExpression.EVERY_HOUR),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", Promise)
], ScanSchedulerService.prototype, "tick", null);
ScanSchedulerService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _scanservice.ScanService === "undefined" ? Object : _scanservice.ScanService,
        typeof _scanqueueservice.ScanQueueService === "undefined" ? Object : _scanqueueservice.ScanQueueService
    ])
], ScanSchedulerService);

//# sourceMappingURL=scan-scheduler.service.js.map