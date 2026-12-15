// src/modules/scans/scan.repository.ts
"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ScanRepository", {
    enumerable: true,
    get: function() {
        return ScanRepository;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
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
let ScanRepository = class ScanRepository {
    async findById(id) {
        return this.prisma.scan.findUnique({
            where: {
                id
            },
            include: {
                website: true
            }
        });
    }
    /** Scopes by ownerId stored inside metadata JSON — see note in scan.constants.ts.
   *  When ownerId is null (anonymous), only returns scans owned by null. */ async findByIdAndOwner(scanId, ownerId) {
        const scan = await this.prisma.scan.findUnique({
            where: {
                id: scanId
            },
            include: {
                website: true
            }
        });
        if (!scan) return null;
        if (this.metadataOf(scan).ownerId !== ownerId) return null;
        return scan;
    }
    async create(websiteId, input) {
        return this.prisma.scan.create({
            data: {
                websiteId,
                status: _scanconstants.ScanStatus.PENDING,
                metadata: (0, _scanconstants.defaultScanMetadata)(input)
            }
        });
    }
    async countByWebsite(websiteId) {
        return this.prisma.scan.count({
            where: {
                websiteId
            }
        });
    }
    async findActive() {
        return this.prisma.scan.findMany({
            where: {
                status: {
                    in: [
                        _scanconstants.ScanStatus.PENDING,
                        _scanconstants.ScanStatus.RUNNING,
                        _scanconstants.ScanStatus.PROCESSING
                    ]
                }
            }
        });
    }
    async updateStatus(scanId, status, patch = {}) {
        const scan = await this.prisma.scan.findUniqueOrThrow({
            where: {
                id: scanId
            }
        });
        const metadata = this.metadataOf(scan);
        if (patch.newError) metadata.errors = [
            ...metadata.errors,
            patch.newError
        ];
        if (patch.clientCompletedAt) metadata.clientCompletedAt = patch.clientCompletedAt.toISOString();
        return this.prisma.scan.update({
            where: {
                id: scanId
            },
            data: {
                status,
                completedAt: patch.completedAt,
                metadata: metadata
            }
        });
    }
    /** Read-modify-write increment — metadata is JSON so this isn't atomic under heavy concurrency.
   *  Acceptable at extension-batch scale; move to dedicated int columns if contention appears. */ async incrementCounters(scanId, delta) {
        const scan = await this.prisma.scan.findUniqueOrThrow({
            where: {
                id: scanId
            }
        });
        const metadata = this.metadataOf(scan);
        metadata.eventsReceived += delta.received ?? 0;
        metadata.eventsProcessed += delta.processed ?? 0;
        metadata.eventsFailed += delta.failed ?? 0;
        metadata.lastEventAt = new Date().toISOString();
        await this.prisma.scan.update({
            where: {
                id: scanId
            },
            data: {
                metadata: metadata
            }
        });
    }
    metadataOf(scan) {
        return scan.metadata;
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
ScanRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], ScanRepository);

//# sourceMappingURL=scan.repository.js.map