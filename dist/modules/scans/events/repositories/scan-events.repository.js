// src/modules/scans/scan-event.repository.ts
"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ScanEventRepository", {
    enumerable: true,
    get: function() {
        return ScanEventRepository;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../../shared/prisma/prisma.service");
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
let ScanEventRepository = class ScanEventRepository {
    /**
   * Idempotent bulk insert keyed by (scanId, clientEventId).
   * skipDuplicates relies on the @@unique([scanId, clientEventId]) constraint.
   * Returns the count of newly inserted rows.
   */ async insertBatchIdempotent(scanId, events) {
        if (!events.length) return 0;
        const result = await this.prisma.scanEvent.createMany({
            data: events.map((e)=>({
                    scanId,
                    clientEventId: e.clientEventId,
                    type: e.type,
                    occurredAt: new Date(e.timestamp),
                    relativeTimeMs: e.relativeTimeMs ?? 0,
                    metadata: e.data
                })),
            skipDuplicates: true
        });
        return result.count;
    }
    async findUnprocessed(scanId) {
        return this.prisma.scanEvent.findMany({
            where: {
                scanId
            },
            orderBy: {
                occurredAt: 'asc'
            }
        });
    }
    async countByScan(scanId) {
        return this.prisma.scanEvent.count({
            where: {
                scanId
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
ScanEventRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], ScanEventRepository);

//# sourceMappingURL=scan-events.repository.js.map