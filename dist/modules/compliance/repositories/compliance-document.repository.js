"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ComplianceDocumentRepository", {
    enumerable: true,
    get: function() {
        return ComplianceDocumentRepository;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _client = require("@prisma/client");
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
let ComplianceDocumentRepository = class ComplianceDocumentRepository {
    async findByWebsiteId(websiteId) {
        return this.prisma.complianceDocument.findMany({
            where: {
                websiteId
            },
            orderBy: {
                updatedAt: 'desc'
            }
        });
    }
    async findByWebsiteIdAndType(websiteId, type) {
        return this.prisma.complianceDocument.findFirst({
            where: {
                websiteId,
                type
            },
            orderBy: {
                updatedAt: 'desc'
            }
        });
    }
    async create(input) {
        return this.prisma.complianceDocument.create({
            data: {
                websiteId: input.websiteId,
                type: input.type,
                status: input.status,
                isRecommended: input.isRecommended ?? false,
                sourceUrl: input.sourceUrl,
                notes: input.notes,
                lastReviewedAt: input.lastReviewedAt,
                metadata: input.metadata
            }
        });
    }
    async update(id, input) {
        return this.prisma.complianceDocument.update({
            where: {
                id
            },
            data: {
                ...input.status ? {
                    status: input.status
                } : {},
                ...input.isRecommended !== undefined ? {
                    isRecommended: input.isRecommended
                } : {},
                ...input.sourceUrl !== undefined ? {
                    sourceUrl: input.sourceUrl
                } : {},
                ...input.notes !== undefined ? {
                    notes: input.notes
                } : {},
                ...input.lastReviewedAt !== undefined ? {
                    lastReviewedAt: input.lastReviewedAt
                } : {},
                ...input.metadata !== undefined ? {
                    metadata: input.metadata
                } : {}
            }
        });
    }
    async upsertByWebsiteAndType(websiteId, type, input) {
        const existing = await this.prisma.complianceDocument.findFirst({
            where: {
                websiteId,
                type
            }
        });
        if (existing) {
            return this.prisma.complianceDocument.update({
                where: {
                    id: existing.id
                },
                data: {
                    ...input.status ? {
                        status: input.status
                    } : {},
                    ...input.isRecommended !== undefined ? {
                        isRecommended: input.isRecommended
                    } : {},
                    ...input.sourceUrl !== undefined ? {
                        sourceUrl: input.sourceUrl
                    } : {},
                    ...input.notes !== undefined ? {
                        notes: input.notes
                    } : {},
                    ...input.lastReviewedAt !== undefined ? {
                        lastReviewedAt: input.lastReviewedAt
                    } : {}
                }
            });
        }
        return this.prisma.complianceDocument.create({
            data: {
                websiteId,
                type,
                status: input.status ?? _client.ComplianceDocumentStatus.MISSING,
                isRecommended: input.isRecommended ?? false,
                sourceUrl: input.sourceUrl,
                notes: input.notes,
                lastReviewedAt: input.lastReviewedAt,
                metadata: input.metadata
            }
        });
    }
    async deleteByWebsiteId(websiteId) {
        await this.prisma.complianceDocument.deleteMany({
            where: {
                websiteId
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
ComplianceDocumentRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], ComplianceDocumentRepository);

//# sourceMappingURL=compliance-document.repository.js.map