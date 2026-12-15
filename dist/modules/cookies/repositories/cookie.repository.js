"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CookieRepository", {
    enumerable: true,
    get: function() {
        return CookieRepository;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _cookieobservationentity = require("../entities/cookie-observation.entity");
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
let CookieRepository = class CookieRepository {
    async findByScanId(scanId, page, limit, filters) {
        const safePage = page && page > 0 ? page : 1;
        const safeLimit = limit && limit > 0 ? limit : 50;
        const skip = (safePage - 1) * safeLimit;
        const where = {
            scanId
        };
        if (filters?.type) where.type = filters.type;
        if (filters?.domain) where.cookie = {
            domain: {
                contains: filters.domain,
                mode: 'insensitive'
            }
        };
        if (filters?.consentRelation) where.consentRelation = filters.consentRelation;
        const scanCookies = await this.prisma.scanCookie.findMany({
            where,
            skip,
            take: safeLimit,
            orderBy: {
                detectedAt: 'asc'
            },
            include: {
                cookie: true
            }
        });
        return scanCookies.map((sc)=>this.mapToEntity(sc));
    }
    async countByScan(scanId, filters) {
        const where = {
            scanId
        };
        if (filters?.type) where.type = filters.type;
        if (filters?.domain) where.cookie = {
            domain: {
                contains: filters.domain,
                mode: 'insensitive'
            }
        };
        if (filters?.consentRelation) where.consentRelation = filters.consentRelation;
        return this.prisma.scanCookie.count({
            where
        });
    }
    async findByIdAndScan(cookieId, scanId) {
        const scanCookie = await this.prisma.scanCookie.findFirst({
            where: {
                cookieId,
                scanId
            },
            include: {
                cookie: true
            }
        });
        if (!scanCookie) return null;
        return this.mapToEntity(scanCookie);
    }
    async upsertFromObservation(scanId, input) {
        const cookie = await this.prisma.cookie.upsert({
            where: {
                name_domain_path: {
                    name: input.name,
                    domain: input.domain,
                    path: input.path ?? ''
                }
            },
            update: {},
            create: {
                name: input.name,
                domain: input.domain,
                path: input.path,
                secure: input.secure,
                httpOnly: input.httpOnly,
                sameSite: input.sameSite,
                expiration: input.expiration,
                firstParty: input.firstParty
            }
        });
        const scanCookie = await this.prisma.scanCookie.upsert({
            where: {
                scanId_cookieId: {
                    scanId,
                    cookieId: cookie.id
                }
            },
            update: {
                secure: input.secure,
                httpOnly: input.httpOnly,
                sameSite: input.sameSite,
                expiration: input.expiration,
                firstParty: input.firstParty,
                detectedAt: input.detectedAt,
                consentRelation: input.consentRelation,
                metadata: {
                    ...input.metadata,
                    firstObservedRelativeMs: input.firstObservedRelativeMs
                }
            },
            create: {
                scanId,
                cookieId: cookie.id,
                secure: input.secure,
                httpOnly: input.httpOnly,
                sameSite: input.sameSite,
                expiration: input.expiration,
                firstParty: input.firstParty,
                detectedAt: input.detectedAt,
                consentRelation: input.consentRelation,
                metadata: {
                    firstObservedRelativeMs: input.firstObservedRelativeMs
                }
            }
        });
        return this.mapToEntity(scanCookie);
    }
    mapToEntity(sc) {
        const entity = new _cookieobservationentity.CookieObservation();
        entity.id = sc.id;
        entity.scanId = sc.scanId;
        entity.cookieId = sc.cookieId;
        entity.name = sc.cookie?.name ?? '';
        entity.domain = sc.cookie?.domain ?? '';
        entity.path = sc.cookie?.path ?? undefined;
        entity.type = this.mapClassification(sc.cookie?.classification);
        entity.secure = sc.secure;
        entity.httpOnly = sc.httpOnly;
        entity.sameSite = this.mapSameSite(sc.sameSite);
        entity.expiration = sc.expiration ?? undefined;
        entity.firstParty = sc.firstParty;
        entity.detectedAt = sc.detectedAt;
        entity.firstObservedRelativeMs = sc.metadata?.firstObservedRelativeMs ?? undefined;
        entity.consentRelation = this.mapConsentRelation(sc.consentRelation);
        entity.metadata = sc.metadata ?? undefined;
        return entity;
    }
    mapClassification(classification) {
        if (!classification) return _cookieobservationentity.CookieType.UNKNOWN;
        switch(classification){
            case 'NECESSARY':
                return _cookieobservationentity.CookieType.NECESSARY;
            case 'ANALYTICS':
                return _cookieobservationentity.CookieType.ANALYTICS;
            case 'ADVERTISING':
                return _cookieobservationentity.CookieType.ADVERTISING;
            case 'FUNCTIONAL':
                return _cookieobservationentity.CookieType.FUNCTIONAL;
            default:
                return _cookieobservationentity.CookieType.UNKNOWN;
        }
    }
    mapSameSite(sameSite) {
        if (!sameSite) return _cookieobservationentity.CookieSameSite.UNKNOWN;
        switch(sameSite){
            case 'STRICT':
                return _cookieobservationentity.CookieSameSite.STRICT;
            case 'LAX':
                return _cookieobservationentity.CookieSameSite.LAX;
            case 'NONE':
                return _cookieobservationentity.CookieSameSite.NONE;
            default:
                return _cookieobservationentity.CookieSameSite.UNKNOWN;
        }
    }
    mapConsentRelation(relation) {
        if (!relation) return undefined;
        switch(relation){
            case 'BEFORE_CONSENT':
                return _cookieobservationentity.CookieConsentRelation.BEFORE_CONSENT;
            case 'AFTER_CONSENT':
                return _cookieobservationentity.CookieConsentRelation.AFTER_CONSENT;
            case 'CONSENT_UNKNOWN':
                return _cookieobservationentity.CookieConsentRelation.CONSENT_UNKNOWN;
            default:
                return undefined;
        }
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
CookieRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], CookieRepository);

//# sourceMappingURL=cookie.repository.js.map