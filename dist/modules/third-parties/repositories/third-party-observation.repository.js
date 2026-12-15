"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ThirdPartyObservationRepository", {
    enumerable: true,
    get: function() {
        return ThirdPartyObservationRepository;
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
let ThirdPartyObservationRepository = class ThirdPartyObservationRepository {
    async findByScanId(scanId) {
        return this.prisma.thirdPartyObservation.findMany({
            where: {
                scanId
            },
            orderBy: {
                discoveredAt: 'desc'
            }
        });
    }
    async findByScanIdAndCategory(scanId, category) {
        return this.prisma.thirdPartyObservation.findMany({
            where: {
                scanId,
                category
            },
            orderBy: {
                discoveredAt: 'desc'
            }
        });
    }
    async create(input) {
        return this.prisma.thirdPartyObservation.create({
            data: {
                scanId: input.scanId,
                provider: input.provider,
                category: input.category,
                sourceUrl: input.sourceUrl,
                pageUrl: input.pageUrl,
                requestDomain: input.requestDomain,
                embedType: input.embedType,
                observedBeforeConsent: input.observedBeforeConsent ?? false,
                observedAfterConsent: input.observedAfterConsent ?? false,
                consentRelation: input.consentRelation,
                metadata: input.metadata
            }
        });
    }
    async deleteByScanId(scanId) {
        await this.prisma.thirdPartyObservation.deleteMany({
            where: {
                scanId
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
ThirdPartyObservationRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], ThirdPartyObservationRepository);

//# sourceMappingURL=third-party-observation.repository.js.map