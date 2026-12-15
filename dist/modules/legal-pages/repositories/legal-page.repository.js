"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "LegalPageRepository", {
    enumerable: true,
    get: function() {
        return LegalPageRepository;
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
let LegalPageRepository = class LegalPageRepository {
    async findByScanId(scanId) {
        return this.prisma.legalPage.findMany({
            where: {
                scanId
            },
            orderBy: {
                discoveredAt: 'desc'
            }
        });
    }
    async findByScanIdAndType(scanId, pageType) {
        return this.prisma.legalPage.findFirst({
            where: {
                scanId,
                pageType
            },
            orderBy: {
                discoveredAt: 'desc'
            }
        });
    }
    async create(input) {
        return this.prisma.legalPage.create({
            data: {
                scanId: input.scanId,
                pageType: input.pageType,
                discoveredUrl: input.discoveredUrl,
                discoverySource: input.discoverySource,
                confidence: input.confidence,
                pageTitle: input.pageTitle,
                httpStatus: input.httpStatus,
                finalUrl: input.finalUrl,
                metadata: input.metadata
            }
        });
    }
    async deleteByScanId(scanId) {
        await this.prisma.legalPage.deleteMany({
            where: {
                scanId
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
LegalPageRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], LegalPageRepository);

//# sourceMappingURL=legal-page.repository.js.map