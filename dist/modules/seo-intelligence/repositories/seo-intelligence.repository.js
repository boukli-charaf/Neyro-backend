"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "SeoIntelligenceRepository", {
    enumerable: true,
    get: function() {
        return SeoIntelligenceRepository;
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
let SeoIntelligenceRepository = class SeoIntelligenceRepository {
    async findWebsiteByDomain(domain) {
        return this.prisma.website.findFirst({
            where: {
                OR: [
                    {
                        domain
                    },
                    {
                        normalizedUrl: {
                            equals: `https://${domain}`
                        }
                    }
                ]
            }
        });
    }
    async findTrackedKeywords(websiteId) {
        return this.prisma.trackedKeyword.findMany({
            where: {
                websiteId,
                status: 'ACTIVE'
            },
            include: {
                rankingSnapshots: {
                    orderBy: {
                        checkedAt: 'desc'
                    },
                    take: 10
                }
            }
        });
    }
    async findRankingSnapshots(trackedKeywordId, limit = 100) {
        return this.prisma.keywordRankingSnapshot.findMany({
            where: {
                trackedKeywordId
            },
            orderBy: {
                checkedAt: 'desc'
            },
            take: limit
        });
    }
    async findSerpSnapshots(websiteId, limit = 100) {
        return this.prisma.serpSnapshot.findMany({
            where: {
                websiteId
            },
            include: {
                organicResults: true,
                features: true
            },
            orderBy: {
                searchedAt: 'desc'
            },
            take: limit
        });
    }
    async findGscConnection(websiteId) {
        return this.prisma.searchConsoleConnection.findFirst({
            where: {
                websiteId,
                status: 'CONNECTED'
            }
        });
    }
    async findGscMetrics(connectionId, limit = 10000) {
        return this.prisma.searchConsoleMetric.findMany({
            where: {
                connectionId
            },
            orderBy: {
                date: 'desc'
            },
            take: limit
        });
    }
    async findKeywordIdeas(websiteId, limit = 100) {
        return this.prisma.keywordIdea.findMany({
            where: {
                websiteId
            },
            orderBy: {
                retrievedAt: 'desc'
            },
            take: limit
        });
    }
    async findSearchQuestions(websiteId, limit = 100) {
        return this.prisma.searchQuestion.findMany({
            where: {
                websiteId
            },
            orderBy: {
                retrievedAt: 'desc'
            },
            take: limit
        });
    }
    async findBacklinks(websiteId, limit = 1000) {
        return this.prisma.backlink.findMany({
            where: {
                websiteId
            },
            orderBy: {
                retrievedAt: 'desc'
            },
            take: limit
        });
    }
    async findReferringDomains(websiteId) {
        return this.prisma.referringDomain.findMany({
            where: {
                websiteId
            },
            orderBy: {
                backlinkCount: 'desc'
            }
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
SeoIntelligenceRepository = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], SeoIntelligenceRepository);

//# sourceMappingURL=seo-intelligence.repository.js.map