"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "WebsiteRepository", {
    enumerable: true,
    get: function() {
        return WebsiteRepository;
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
let WebsiteRepository = class WebsiteRepository {
    async findById(id) {
        return this.prisma.website.findUnique({
            where: {
                id
            }
        });
    }
    async findByDomain(domain) {
        return this.prisma.website.findUnique({
            where: {
                domain
            }
        });
    }
    async findOrCreate(domain, normalizedUrl) {
        const existing = await this.findByDomain(domain);
        if (existing) return existing;
        return this.prisma.website.upsert({
            where: {
                domain
            },
            update: {},
            create: {
                domain,
                normalizedUrl
            }
        });
    }
    /** Resolve a website for a specific user, persisting the owner association
   *  on first creation. Existing websites adopt the owner if not yet claimed. */ async findOrCreateWithOwner(domain, normalizedUrl, ownerId) {
        const existing = await this.findByDomain(domain);
        if (existing) {
            if (!existing.ownerId) {
                return this.prisma.website.update({
                    where: {
                        id: existing.id
                    },
                    data: {
                        ownerId
                    }
                });
            }
            return existing;
        }
        return this.prisma.website.create({
            data: {
                domain,
                normalizedUrl,
                ownerId
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
WebsiteRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], WebsiteRepository);

//# sourceMappingURL=website.repository.js.map