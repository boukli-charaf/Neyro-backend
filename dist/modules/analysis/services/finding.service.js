"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "FindingService", {
    enumerable: true,
    get: function() {
        return FindingService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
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
let FindingService = class FindingService {
    async createForScan(scanId, findings) {
        if (findings.length === 0) return;
        await this.prisma.finding.createMany({
            data: findings.map((f)=>({
                    scanId,
                    type: f.type,
                    severity: f.severity,
                    title: f.title,
                    description: f.description,
                    detectedAt: f.detectedAt,
                    relatedTrackerId: f.relatedTrackerId,
                    relatedCookieId: f.relatedCookieId,
                    relatedEventId: f.relatedEventId
                }))
        });
    }
    async findByScan(scanId) {
        return this.prisma.finding.findMany({
            where: {
                scanId
            },
            orderBy: {
                detectedAt: 'asc'
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
        this.logger = new _common.Logger(FindingService.name);
    }
};
FindingService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], FindingService);

//# sourceMappingURL=finding.service.js.map