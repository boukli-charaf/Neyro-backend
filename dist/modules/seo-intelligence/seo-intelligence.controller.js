"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "SeoIntelligenceController", {
    enumerable: true,
    get: function() {
        return SeoIntelligenceController;
    }
});
const _common = require("@nestjs/common");
const _seointelligenceservice = require("./services/seo-intelligence.service");
const _jwtauthguard = require("../../shared/guards/jwt-auth.guard");
const _requireauthdecorator = require("../../shared/decorators/require-auth.decorator");
const _currentuserdecorator = require("../../shared/decorators/current-user.decorator");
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
function _ts_param(paramIndex, decorator) {
    return function(target, key) {
        decorator(target, key, paramIndex);
    };
}
let SeoIntelligenceController = class SeoIntelligenceController {
    /**
   * Resolves a website by its domain (hostname) instead of a UUID.
   * Matches the convention used by the compliance and dashboard controllers.
   * Tries the exact domain first, then the www./non-www variant as a fallback.
   */ async resolveWebsite(hostname, userId) {
        const normalized = hostname.trim().toLowerCase().replace(/\/+$/, '');
        if (!normalized) {
            throw new _common.NotFoundException('Website not found');
        }
        const candidates = [
            normalized
        ];
        if (normalized.startsWith('www.')) {
            candidates.push(normalized.slice(4));
        } else {
            candidates.push(`www.${normalized}`);
        }
        for (const domain of candidates){
            const website = await this.seoIntelligenceService['prisma'].website.findUnique({
                where: {
                    domain
                }
            });
            if (website) {
                if (website.ownerId !== userId) {
                    throw new _common.ForbiddenException();
                }
                return website;
            }
        }
        throw new _common.NotFoundException(`Website '${hostname}' not found`);
    }
    async getSeoOverview(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const prisma = this.seoIntelligenceService['prisma'];
        const snapshot = await prisma.seoExternalData.findFirst({
            where: {
                websiteId: website.id,
                sourceType: 'SEO_SNAPSHOT'
            },
            orderBy: {
                retrievedAt: 'desc'
            }
        });
        const keywordSuggestions = await prisma.seoExternalData.findMany({
            where: {
                websiteId: website.id,
                sourceType: 'KEYWORD_SUGGESTION'
            },
            orderBy: {
                retrievedAt: 'desc'
            },
            take: 200
        });
        const sitemapRow = await prisma.seoExternalData.findFirst({
            where: {
                websiteId: website.id,
                sourceType: 'SEO_SITEMAP'
            },
            orderBy: {
                retrievedAt: 'desc'
            }
        });
        const sitemap = sitemapRow?.normalizedData ?? null;
        const pageCount = await prisma.seoPage.count({
            where: {
                websiteId: website.id
            }
        });
        return {
            available: Boolean(snapshot),
            lastScannedAt: snapshot?.retrievedAt?.toISOString() ?? null,
            snapshot: snapshot?.normalizedData ?? null,
            sitemap,
            pageCount,
            keywordSuggestions: keywordSuggestions.map((k)=>({
                    pageUrl: k.pageUrl,
                    keyword: k.query ?? undefined,
                    data: k.normalizedData
                }))
        };
    }
    async getStoredKeywordSuggestions(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const prisma = this.seoIntelligenceService['prisma'];
        const rows = await prisma.seoExternalData.findMany({
            where: {
                websiteId: website.id,
                sourceType: 'KEYWORD_SUGGESTION'
            },
            orderBy: {
                retrievedAt: 'desc'
            },
            take: 500
        });
        return rows.map((r)=>({
                pageUrl: r.pageUrl,
                keyword: r.query ?? undefined,
                suggestion: r.normalizedData
            }));
    }
    async seoPages(hostname, userId, page, limit, q, sort, dir, status, issues, hasKeyword, source) {
        const website = await this.resolveWebsite(hostname, userId);
        const prisma = this.seoIntelligenceService['prisma'];
        const pageNum = Math.max(1, parseInt(page ?? '1', 10) || 1);
        const pageSize = Math.min(100, Math.max(1, parseInt(limit ?? '25', 10) || 25));
        const where = {
            websiteId: website.id
        };
        if (q) {
            where.OR = [
                {
                    url: {
                        contains: q,
                        mode: 'insensitive'
                    }
                },
                {
                    title: {
                        contains: q,
                        mode: 'insensitive'
                    }
                }
            ];
        }
        if (status) where.status = Number(status);
        if (source && source !== 'orphan') where.source = source;
        let rows = await prisma.seoPage.findMany({
            where,
            take: 2000
        });
        const keywordRows = await prisma.seoExternalData.findMany({
            where: {
                websiteId: website.id,
                sourceType: 'KEYWORD_SUGGESTION'
            },
            select: {
                pageUrl: true
            }
        });
        const withKeyword = new Set(keywordRows.map((k)=>k.pageUrl));
        if (hasKeyword === 'yes') rows = rows.filter((r)=>withKeyword.has(r.url));
        else if (hasKeyword === 'no') rows = rows.filter((r)=>!withKeyword.has(r.url));
        if (issues) {
            rows = rows.filter((r)=>{
                const list = r.issues ?? [];
                const types = new Set(list.map((i)=>i.type));
                switch(issues){
                    case 'missing_title':
                        return r.titleLength === 0;
                    case 'missing_meta':
                        return !r.descriptionMatch;
                    case 'missing_h1':
                        return r.h1Count === 0;
                    case 'too_long':
                        return r.titleLength > 60;
                    case 'duplicate':
                        return false;
                    default:
                        return true;
                }
            });
        }
        if (source === 'orphan') {
            // Orphans = sitemap pages with no internal links pointing to them.
            rows = rows.filter((r)=>r.source === 'SITEMAP');
        }
        const sortField = sort ?? 'path';
        const dirFactor = dir === 'desc' ? -1 : 1;
        rows.sort((a, b)=>{
            const av = a[sortField] ?? '';
            const bv = b[sortField] ?? '';
            if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dirFactor;
            return String(av).localeCompare(String(bv)) * dirFactor;
        });
        const total = rows.length;
        const start = (pageNum - 1) * pageSize;
        const items = rows.slice(start, start + pageSize);
        return {
            items,
            total,
            page: pageNum,
            limit: pageSize,
            totalPages: Math.max(1, Math.ceil(total / pageSize))
        };
    }
    async listTrackedKeywords(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const keywords = await this.seoIntelligenceService['prisma'].trackedKeyword.findMany({
            where: {
                websiteId: website.id,
                status: 'ACTIVE'
            },
            include: {
                rankingSnapshots: {
                    orderBy: {
                        checkedAt: 'desc'
                    },
                    take: 1
                }
            }
        });
        return keywords.map((tk)=>({
                id: tk.id,
                keyword: tk.keyword,
                searchEngine: tk.searchEngine,
                location: tk.location,
                language: tk.language,
                device: tk.device,
                targetUrl: tk.targetUrl,
                lastCheckedAt: tk.lastCheckedAt,
                currentPosition: tk.rankingSnapshots[0]?.position ?? null,
                currentRankingUrl: tk.rankingSnapshots[0]?.rankingUrl ?? null,
                currentFound: tk.rankingSnapshots[0]?.found ?? false
            }));
    }
    async trackKeyword(hostname, userId, body) {
        const website = await this.resolveWebsite(hostname, userId);
        const targetDomain = website.domain.replace(/^www\./, '');
        const result = await this.seoIntelligenceService.trackKeyword(website.id, body, targetDomain);
        return result;
    }
    async getRankingHistory(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const snapshots = await this.seoIntelligenceService['prisma'].keywordRankingSnapshot.findMany({
            where: {
                trackedKeyword: {
                    websiteId: website.id
                }
            },
            include: {
                trackedKeyword: true
            },
            orderBy: {
                checkedAt: 'desc'
            },
            take: 500
        });
        const changes = this.seoIntelligenceService['rankingAnalyzer'].computeAllChanges(snapshots.map((s)=>({
                keyword: s.trackedKeyword.keyword,
                position: s.position ?? undefined,
                rankingUrl: s.rankingUrl ?? undefined,
                found: s.found,
                checkedAt: s.checkedAt
            })));
        return snapshots.map((s)=>({
                id: s.id,
                keyword: s.trackedKeyword.keyword,
                checkedAt: s.checkedAt,
                position: s.position,
                rankingUrl: s.rankingUrl,
                found: s.found,
                changeType: changes.get(s.trackedKeyword.keyword)?.type ?? 'UNCHANGED'
            }));
    }
    async searchSerp(hostname, userId, body) {
        const website = await this.resolveWebsite(hostname, userId);
        const targetDomain = website.domain.replace(/^www\./, '');
        const result = await this.seoIntelligenceService.searchSerp(website.id, body, targetDomain);
        return result;
    }
    async getKeywordIdeas(hostname, userId, seed, location, language) {
        const website = await this.resolveWebsite(hostname, userId);
        const result = await this.seoIntelligenceService.generateKeywordIdeas(website.id, {
            seedKeywords: seed ? [
                seed
            ] : undefined,
            location: location ?? 'United States',
            language: language ?? 'en',
            limit: 50
        });
        return result;
    }
    async discoverKeywords(hostname, userId, body) {
        const website = await this.resolveWebsite(hostname, userId);
        const result = await this.seoIntelligenceService.generateKeywordIdeas(website.id, {
            seedKeywords: body.seedKeywords,
            location: body.location ?? 'United States',
            language: body.language ?? 'en',
            limit: 100
        });
        return result;
    }
    async keywordSuggestions(hostname, userId, seed, location, language, limit, minLevel) {
        const website = await this.resolveWebsite(hostname, userId);
        const seedKeywords = seed ? [
            seed
        ] : [];
        const result = await this.seoIntelligenceService.keywordSuggestions(website.id, {
            seedKeywords,
            location,
            language,
            limit: limit ? parseInt(limit, 10) : undefined,
            minLevel: minLevel ?? 'MODERATE'
        });
        return result;
    }
    async getQuestions(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const questions = await this.seoIntelligenceService['prisma'].searchQuestion.findMany({
            where: {
                websiteId: website.id
            },
            orderBy: {
                retrievedAt: 'desc'
            },
            take: 50
        });
        return questions;
    }
    async getBacklinks(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const backlinks = await this.seoIntelligenceService['prisma'].backlink.findMany({
            where: {
                websiteId: website.id
            },
            orderBy: {
                retrievedAt: 'desc'
            },
            take: 100
        });
        const referringDomains = await this.seoIntelligenceService['prisma'].referringDomain.findMany({
            where: {
                websiteId: website.id
            },
            orderBy: {
                backlinkCount: 'desc'
            },
            take: 50
        });
        return {
            backlinks,
            referringDomains,
            totalBacklinks: backlinks.length,
            totalReferringDomains: referringDomains.length
        };
    }
    async fetchBacklinks(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const result = await this.seoIntelligenceService.fetchBacklinks(website.id, website.domain.replace(/^www\./, ''));
        return result;
    }
    async discoverBacklinks(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const result = await this.seoIntelligenceService.fetchBacklinks(website.id, website.domain.replace(/^www\./, ''));
        return {
            ...result,
            discoveryMethod: 'SEARCH_RESULT',
            coverageNote: 'Backlinks discovered via public web search. Coverage is partial and unverified.'
        };
    }
    async getUnifiedIntelligence(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const report = await this.seoIntelligenceService.generateUnifiedIntelligence(website.id);
        return report;
    }
    async connectSearchConsole(hostname, userId, body) {
        await this.resolveWebsite(hostname, userId);
        const token = await this.seoIntelligenceService['gscProvider'].exchangeCodeForToken(body.code);
        const properties = await this.seoIntelligenceService['gscProvider'].getProperties(token.access_token);
        return {
            success: true,
            token,
            properties
        };
    }
    async listProperties(hostname, userId, accessToken) {
        await this.resolveWebsite(hostname, userId);
        const properties = await this.seoIntelligenceService['gscProvider'].getProperties(accessToken);
        return properties;
    }
    async selectProperty(hostname, userId, body) {
        const website = await this.resolveWebsite(hostname, userId);
        const connection = await this.seoIntelligenceService['prisma'].searchConsoleConnection.upsert({
            where: {
                websiteId_property: {
                    websiteId: website.id,
                    property: body.property
                }
            },
            create: {
                websiteId: website.id,
                property: body.property,
                propertyType: body.propertyType === 'DOMAIN' ? 'DOMAIN' : 'URL_PREFIX',
                googleAccountIdentifier: 'user',
                status: 'CONNECTED',
                connectedAt: new Date(),
                encryptedAccessToken: body.encryptedAccessToken,
                encryptedRefreshToken: body.encryptedRefreshToken ?? null,
                tokenExpiresAt: body.tokenExpiresAt ? new Date(body.tokenExpiresAt) : null
            },
            update: {
                property: body.property,
                propertyType: body.propertyType === 'DOMAIN' ? 'DOMAIN' : 'URL_PREFIX',
                status: 'CONNECTED',
                connectedAt: new Date(),
                encryptedAccessToken: body.encryptedAccessToken,
                encryptedRefreshToken: body.encryptedRefreshToken ?? null,
                tokenExpiresAt: body.tokenExpiresAt ? new Date(body.tokenExpiresAt) : null
            }
        });
        return connection;
    }
    async disconnectSearchConsole(hostname, userId, property) {
        const website = await this.resolveWebsite(hostname, userId);
        await this.seoIntelligenceService['prisma'].searchConsoleConnection.updateMany({
            where: {
                websiteId: website.id,
                property
            },
            data: {
                status: 'NOT_CONNECTED',
                encryptedAccessToken: null,
                encryptedRefreshToken: null
            }
        });
        return {
            success: true
        };
    }
    async getPerformance(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const connection = await this.seoIntelligenceService['prisma'].searchConsoleConnection.findFirst({
            where: {
                websiteId: website.id,
                status: 'CONNECTED'
            }
        });
        if (!connection) return {
            error: 'Search Console not connected',
            hasGscData: false
        };
        const metrics = await this.seoIntelligenceService['prisma'].searchConsoleMetric.findMany({
            where: {
                websiteId: website.id,
                connectionId: connection.id
            },
            orderBy: {
                date: 'desc'
            },
            take: 10000
        });
        const totalClicks = metrics.reduce((s, m)=>s + m.clicks, 0);
        const totalImpressions = metrics.reduce((s, m)=>s + m.impressions, 0);
        const avgCtr = totalImpressions > 0 ? totalClicks / totalImpressions : 0;
        const avgPosition = metrics.length > 0 ? metrics.reduce((s, m)=>s + m.position, 0) / metrics.length : 0;
        return {
            connection: {
                property: connection.property,
                lastSyncAt: connection.lastSyncAt
            },
            metrics: {
                totalClicks,
                totalImpressions,
                avgCtr,
                avgPosition,
                rowCount: metrics.length
            }
        };
    }
    async getQueries(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const connection = await this.seoIntelligenceService['prisma'].searchConsoleConnection.findFirst({
            where: {
                websiteId: website.id,
                status: 'CONNECTED'
            }
        });
        if (!connection) return {
            error: 'Search Console not connected'
        };
        const metrics = await this.seoIntelligenceService['prisma'].searchConsoleMetric.findMany({
            where: {
                websiteId: website.id,
                connectionId: connection.id,
                query: {
                    not: null
                }
            },
            select: {
                query: true,
                clicks: true,
                impressions: true,
                ctr: true,
                position: true
            },
            orderBy: {
                impressions: 'desc'
            },
            take: 100
        });
        return metrics;
    }
    async getPages(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const connection = await this.seoIntelligenceService['prisma'].searchConsoleConnection.findFirst({
            where: {
                websiteId: website.id,
                status: 'CONNECTED'
            }
        });
        if (!connection) return {
            error: 'Search Console not connected'
        };
        const metrics = await this.seoIntelligenceService['prisma'].searchConsoleMetric.findMany({
            where: {
                websiteId: website.id,
                connectionId: connection.id,
                page: {
                    not: null
                }
            },
            select: {
                page: true,
                clicks: true,
                impressions: true,
                ctr: true,
                position: true
            },
            orderBy: {
                impressions: 'desc'
            },
            take: 100
        });
        return metrics;
    }
    async syncSearchConsole(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const connection = await this.seoIntelligenceService['prisma'].searchConsoleConnection.findFirst({
            where: {
                websiteId: website.id,
                status: 'CONNECTED'
            }
        });
        if (!connection) return {
            error: 'Search Console not connected'
        };
        const result = await this.seoIntelligenceService.syncSearchConsole(connection.id);
        return result;
    }
    async getDigitalPr(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const result = await this.seoIntelligenceService.getDigitalPrMentions(website.id);
        return result;
    }
    async recordDigitalPrMention(hostname, userId, body) {
        const website = await this.resolveWebsite(hostname, userId);
        const mention = await this.seoIntelligenceService.recordDigitalPrMention(website.id, body);
        return mention;
    }
    async discoverDigitalPr(hostname, userId) {
        const website = await this.resolveWebsite(hostname, userId);
        const domain = website.domain.replace(/^www\./, '');
        const brandName = domain.replace(/\.[a-z]{2,}$/i, '').replace(/^www\./, '');
        const result = await this.seoIntelligenceService.discoverDigitalPrSignals(website.id, {
            brandName,
            domain,
            language: 'en',
            maxQueries: 10
        });
        return {
            ...result,
            coverageNote: 'Mentions discovered via public web search. Coverage is partial and unverified.'
        };
    }
    constructor(seoIntelligenceService){
        this.seoIntelligenceService = seoIntelligenceService;
        this.logger = new _common.Logger(SeoIntelligenceController.name);
    }
};
_ts_decorate([
    (0, _common.Get)('websites/:hostname/seo/overview'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "getSeoOverview", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/seo/keyword-suggestions/pages'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "getStoredKeywordSuggestions", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/seo/pages'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(2, (0, _common.Query)('page')),
    _ts_param(3, (0, _common.Query)('limit')),
    _ts_param(4, (0, _common.Query)('q')),
    _ts_param(5, (0, _common.Query)('sort')),
    _ts_param(6, (0, _common.Query)('dir')),
    _ts_param(7, (0, _common.Query)('status')),
    _ts_param(8, (0, _common.Query)('issues')),
    _ts_param(9, (0, _common.Query)('hasKeyword')),
    _ts_param(10, (0, _common.Query)('source')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        String,
        String,
        String,
        String,
        String,
        String,
        String,
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "seoPages", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/seo/keywords'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "listTrackedKeywords", null);
_ts_decorate([
    (0, _common.Post)('websites/:hostname/seo/keywords'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(2, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "trackKeyword", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/seo/rankings'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "getRankingHistory", null);
_ts_decorate([
    (0, _common.Post)('websites/:hostname/seo/serp/search'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(2, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "searchSerp", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/seo/keyword-ideas'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(2, (0, _common.Query)('seed')),
    _ts_param(3, (0, _common.Query)('location')),
    _ts_param(4, (0, _common.Query)('language')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        String,
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "getKeywordIdeas", null);
_ts_decorate([
    (0, _common.Post)('websites/:hostname/seo/keywords/discover'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(2, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "discoverKeywords", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/seo/keyword-suggestions'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(2, (0, _common.Query)('seed')),
    _ts_param(3, (0, _common.Query)('location')),
    _ts_param(4, (0, _common.Query)('language')),
    _ts_param(5, (0, _common.Query)('limit')),
    _ts_param(6, (0, _common.Query)('minLevel')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        String,
        String,
        String,
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "keywordSuggestions", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/seo/questions'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "getQuestions", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/seo/backlinks'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "getBacklinks", null);
_ts_decorate([
    (0, _common.Post)('websites/:hostname/seo/backlinks/fetch'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "fetchBacklinks", null);
_ts_decorate([
    (0, _common.Post)('websites/:hostname/seo/backlinks/discover'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "discoverBacklinks", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/seo/intelligence'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "getUnifiedIntelligence", null);
_ts_decorate([
    (0, _common.Post)('websites/:hostname/search-console/connect'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(2, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "connectSearchConsole", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/search-console/properties'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(2, (0, _common.Query)('accessToken')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "listProperties", null);
_ts_decorate([
    (0, _common.Post)('websites/:hostname/search-console/select-property'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(2, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "selectProperty", null);
_ts_decorate([
    (0, _common.Delete)('websites/:hostname/search-console/disconnect'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(2, (0, _common.Query)('property')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "disconnectSearchConsole", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/search-console/performance'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "getPerformance", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/search-console/queries'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "getQueries", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/search-console/pages'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "getPages", null);
_ts_decorate([
    (0, _common.Post)('websites/:hostname/search-console/sync'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "syncSearchConsole", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/digital-pr'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "getDigitalPr", null);
_ts_decorate([
    (0, _common.Post)('websites/:hostname/digital-pr/record'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(2, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "recordDigitalPrMention", null);
_ts_decorate([
    (0, _common.Post)('websites/:hostname/seo/digital-pr/discover'),
    (0, _common.UseGuards)(_jwtauthguard.JwtAuthGuard),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoIntelligenceController.prototype, "discoverDigitalPr", null);
SeoIntelligenceController = _ts_decorate([
    (0, _common.Controller)(),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _seointelligenceservice.SeoIntelligenceService === "undefined" ? Object : _seointelligenceservice.SeoIntelligenceService
    ])
], SeoIntelligenceController);

//# sourceMappingURL=seo-intelligence.controller.js.map