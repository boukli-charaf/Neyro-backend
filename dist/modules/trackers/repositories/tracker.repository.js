"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TrackerRepository", {
    enumerable: true,
    get: function() {
        return TrackerRepository;
    }
});
const _common = require("@nestjs/common");
const _crypto = require("crypto");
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
let TrackerRepository = class TrackerRepository {
    static trackerId(provider, product, category) {
        return (0, _crypto.createHash)('sha256').update(`${provider.toLowerCase()}|${product.toLowerCase()}|${category}`).digest('hex');
    }
    async upsertTracker(provider, product, category, confidence) {
        const id = TrackerRepository.trackerId(provider, product, category);
        await this.prisma.tracker.upsert({
            where: {
                id
            },
            update: {
                confidence
            },
            create: {
                id,
                provider,
                product,
                category,
                confidence
            }
        });
        return id;
    }
    async upsertScanTracker(scanId, trackerId, data) {
        const metadata = {
            firstSeenRelativeMs: data.firstSeenRelativeMs,
            lastSeenRelativeMs: data.lastSeenRelativeMs,
            evidence: data.evidence,
            detectionMethod: data.detectionMethod
        };
        await this.prisma.scanTracker.upsert({
            where: {
                scanId_trackerId: {
                    scanId,
                    trackerId
                }
            },
            update: {
                firstSeenAt: data.firstSeenAt,
                triggeredAt: data.triggeredAt,
                requestCount: data.requestCount,
                consentRelation: data.consentRelation,
                metadata
            },
            create: {
                scanId,
                trackerId,
                firstSeenAt: data.firstSeenAt,
                triggeredAt: data.triggeredAt,
                requestCount: data.requestCount,
                consentRelation: data.consentRelation,
                metadata
            }
        });
    }
    async findByScanId(scanId, page, limit, filters) {
        const safePage = page && page > 0 ? page : 1;
        const safeLimit = limit && limit > 0 ? limit : 50;
        const where = {
            scanId,
            tracker: {
                ...filters.provider ? {
                    provider: {
                        equals: filters.provider
                    }
                } : {},
                ...filters.category ? {
                    category: filters.category
                } : {}
            },
            ...filters.consentRelation ? {
                consentRelation: filters.consentRelation
            } : {}
        };
        const rows = await this.prisma.scanTracker.findMany({
            where,
            skip: (safePage - 1) * safeLimit,
            take: safeLimit,
            orderBy: [
                {
                    requestCount: 'desc'
                },
                {
                    firstSeenAt: 'asc'
                }
            ],
            include: {
                tracker: true
            }
        });
        return rows.map((r)=>({
                id: r.id,
                provider: r.tracker.provider,
                product: r.tracker.product,
                category: r.tracker.category,
                confidence: r.tracker.confidence,
                firstSeenAt: r.firstSeenAt,
                lastSeenAt: r.triggeredAt,
                requestCount: r.requestCount,
                consentRelation: r.consentRelation,
                metadata: r.metadata
            }));
    }
    async countByScan(scanId, filters) {
        const where = {
            scanId,
            tracker: {
                ...filters.provider ? {
                    provider: {
                        equals: filters.provider
                    }
                } : {},
                ...filters.category ? {
                    category: filters.category
                } : {}
            },
            ...filters.consentRelation ? {
                consentRelation: filters.consentRelation
            } : {}
        };
        return this.prisma.scanTracker.count({
            where
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
TrackerRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], TrackerRepository);

//# sourceMappingURL=tracker.repository.js.map