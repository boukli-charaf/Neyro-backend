"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ScanService", {
    enumerable: true,
    get: function() {
        return ScanService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _scanrepository = require("../repositories/scan.repository");
const _scaneventsrepository = require("../events/repositories/scan-events.repository");
const _websiterepository = require("../../websites/repositories/website.repository");
const _domainexceptions = require("../../../shared/exceptions/domain.exceptions");
const _scanconstants = require("../utils/scan.constants");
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
let ScanService = class ScanService {
    async createScan(dto, ownerId) {
        const website = await this.websites.findById(dto.websiteId);
        if (!website) {
            throw new _domainexceptions.NotFoundDomainException('Website', dto.websiteId);
        }
        const hasActiveSubscription = ownerId ? await this.hasActiveSubscription(ownerId) : false;
        if (!hasActiveSubscription) {
            const scanCount = await this.scans.countByWebsite(website.id);
            const freeAllowance = ownerId ? await this.getFreeScanAllowance(ownerId) : _scanconstants.FREE_SCANS_PER_WEBSITE;
            if (scanCount >= freeAllowance) {
                throw new _domainexceptions.QuotaExceededException(`You've used your ${freeAllowance} free scans for ${website.domain}. Upgrade to a paid plan or sign in to the dashboard to scan it again.`);
            }
        }
        return this.scans.create(website.id, {
            targetUrl: dto.url,
            origin: dto.origin,
            extensionVersion: dto.extensionVersion,
            ownerId,
            browser: dto.browser
        });
    }
    async hasActiveSubscription(userId) {
        const subscription = await this.prisma.subscriptionPlan.findUnique({
            where: {
                userId
            }
        });
        if (!subscription) return false;
        return subscription.isActive;
    }
    async getFreeScanAllowance(userId) {
        const user = await this.prisma.user.findUnique({
            where: {
                id: userId
            },
            select: {
                createdAt: true
            }
        });
        if (!user) return _scanconstants.FREE_SCANS_PER_WEBSITE;
        const isNewUser = Date.now() - user.createdAt.getTime() < 7 * 24 * 60 * 60 * 1000;
        return isNewUser ? _scanconstants.FREE_SCANS_PER_WEBSITE + _scanconstants.SIGNUP_BONUS_SCANS : _scanconstants.FREE_SCANS_PER_WEBSITE;
    }
    async getOwnedScanOrThrow(scanId, ownerId) {
        const scan = await this.scans.findByIdAndOwner(scanId, ownerId);
        if (!scan) {
            throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        }
        return scan;
    }
    async ingestEvents(scanId, ownerId, batch) {
        const scan = await this.getOwnedScanOrThrow(scanId, ownerId);
        const status = scan.status;
        if (_scanconstants.TERMINAL_SCAN_STATUSES.includes(status)) {
            throw new _domainexceptions.ScanStateConflictException(`Cannot ingest events for scan in terminal state '${status}'`);
        }
        if (status === _scanconstants.ScanStatus.PENDING) {
            await this.scans.updateStatus(scanId, _scanconstants.ScanStatus.RUNNING);
        }
        const inserted = await this.events.insertBatchIdempotent(scanId, batch.events);
        const duplicates = batch.events.length - inserted;
        await this.scans.incrementCounters(scanId, {
            received: inserted
        });
        return {
            accepted: inserted,
            duplicates
        };
    }
    async completeScan(scanId, ownerId, dto) {
        const scan = await this.getOwnedScanOrThrow(scanId, ownerId);
        const status = scan.status;
        if (_scanconstants.TERMINAL_SCAN_STATUSES.includes(status)) {
            return scan; // idempotent — already finalized
        }
        return this.scans.updateStatus(scanId, _scanconstants.ScanStatus.PROCESSING, {
            clientCompletedAt: new Date(dto.clientCompletedAt)
        });
    }
    async getStatus(scanId, ownerId) {
        const scan = await this.getOwnedScanOrThrow(scanId, ownerId);
        const metadata = this.scans.metadataOf(scan);
        const lastError = metadata.errors.length ? metadata.errors[metadata.errors.length - 1] : undefined;
        return {
            scanId: scan.id,
            status: scan.status,
            progress: {
                eventsReceived: metadata.eventsReceived,
                eventsProcessed: metadata.eventsProcessed
            },
            error: lastError ? {
                code: lastError.code,
                message: lastError.message
            } : undefined
        };
    }
    constructor(scans, events, websites, prisma){
        this.scans = scans;
        this.events = events;
        this.websites = websites;
        this.prisma = prisma;
        this.logger = new _common.Logger(ScanService.name);
    }
};
ScanService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository,
        typeof _scaneventsrepository.ScanEventRepository === "undefined" ? Object : _scaneventsrepository.ScanEventRepository,
        typeof _websiterepository.WebsiteRepository === "undefined" ? Object : _websiterepository.WebsiteRepository,
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], ScanService);

//# sourceMappingURL=scan.service.js.map