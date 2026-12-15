"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "JurisdictionProfileRepository", {
    enumerable: true,
    get: function() {
        return JurisdictionProfileRepository;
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
let JurisdictionProfileRepository = class JurisdictionProfileRepository {
    async findByWebsiteId(websiteId) {
        return this.prisma.jurisdictionProfile.findMany({
            where: {
                websiteId
            },
            orderBy: {
                updatedAt: 'desc'
            }
        });
    }
    async findActiveByWebsiteId(websiteId) {
        const profiles = await this.prisma.jurisdictionProfile.findMany({
            where: {
                websiteId
            },
            orderBy: {
                updatedAt: 'desc'
            }
        });
        return profiles[0] ?? null;
    }
    async create(input) {
        return this.prisma.jurisdictionProfile.create({
            data: {
                websiteId: input.websiteId,
                name: input.name,
                regions: input.regions,
                regulatoryRegimes: input.regulatoryRegimes,
                ruleVersion: input.ruleVersion,
                metadata: input.metadata
            }
        });
    }
    async update(id, input) {
        return this.prisma.jurisdictionProfile.update({
            where: {
                id
            },
            data: {
                ...input.name !== undefined ? {
                    name: input.name
                } : {},
                ...input.regions !== undefined ? {
                    regions: input.regions
                } : {},
                ...input.regulatoryRegimes !== undefined ? {
                    regulatoryRegimes: input.regulatoryRegimes
                } : {},
                ...input.ruleVersion !== undefined ? {
                    ruleVersion: input.ruleVersion
                } : {},
                ...input.metadata !== undefined ? {
                    metadata: input.metadata
                } : {}
            }
        });
    }
    async upsertByWebsiteId(input) {
        const existing = await this.prisma.jurisdictionProfile.findFirst({
            where: {
                websiteId: input.websiteId
            },
            orderBy: {
                updatedAt: 'desc'
            }
        });
        if (existing) {
            return this.prisma.jurisdictionProfile.update({
                where: {
                    id: existing.id
                },
                data: {
                    name: input.name,
                    regions: input.regions,
                    regulatoryRegimes: input.regulatoryRegimes,
                    ruleVersion: input.ruleVersion,
                    metadata: input.metadata
                }
            });
        }
        return this.prisma.jurisdictionProfile.create({
            data: {
                websiteId: input.websiteId,
                name: input.name,
                regions: input.regions,
                regulatoryRegimes: input.regulatoryRegimes,
                ruleVersion: input.ruleVersion,
                metadata: input.metadata
            }
        });
    }
    async deleteByWebsiteId(websiteId) {
        await this.prisma.jurisdictionProfile.deleteMany({
            where: {
                websiteId
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
JurisdictionProfileRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], JurisdictionProfileRepository);

//# sourceMappingURL=jurisdiction-profile.repository.js.map