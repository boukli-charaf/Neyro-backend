"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "PrivacyClaimRepository", {
    enumerable: true,
    get: function() {
        return PrivacyClaimRepository;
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
let PrivacyClaimRepository = class PrivacyClaimRepository {
    async findByScanId(scanId) {
        return this.prisma.privacyClaim.findMany({
            where: {
                scanId
            },
            orderBy: {
                discoveredAt: 'desc'
            }
        });
    }
    async findByScanIdAndTopic(scanId, topic) {
        return this.prisma.privacyClaim.findMany({
            where: {
                scanId,
                topic
            },
            orderBy: {
                discoveredAt: 'desc'
            }
        });
    }
    async create(input) {
        return this.prisma.privacyClaim.create({
            data: {
                scanId: input.scanId,
                sourceUrl: input.sourceUrl,
                textExcerpt: input.textExcerpt,
                topic: input.topic,
                confidence: input.confidence,
                extractionMethod: input.extractionMethod,
                metadata: input.metadata
            }
        });
    }
    async deleteByScanId(scanId) {
        await this.prisma.privacyClaim.deleteMany({
            where: {
                scanId
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
PrivacyClaimRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], PrivacyClaimRepository);

//# sourceMappingURL=privacy-claim.repository.js.map