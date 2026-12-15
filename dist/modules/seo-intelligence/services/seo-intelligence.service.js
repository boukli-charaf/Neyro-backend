"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "SeoIntelligenceService", {
    enumerable: true,
    get: function() {
        return SeoIntelligenceService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _serpnormalizerservice = require("./serp-normalizer.service");
const _rankinganalyzerservice = require("./ranking-analyzer.service");
const _questionanalyzerservice = require("./question-analyzer.service");
const _crawleewebsearchprovider = require("../research/implementations/crawlee-web-search.provider");
const _crawleekeyworddiscoveryservice = require("../research/implementations/crawlee-keyword-discovery.service");
const _crawleebacklinkdiscoveryservice = require("../research/implementations/crawlee-backlink-discovery.service");
const _crawleedigitalprdiscoveryservice = require("../research/implementations/crawlee-digital-pr-discovery.service");
const _googlesearchconsoleprovider = require("../providers/implementations/google-search-console/google-search-console.provider");
const _keywordspecificityservice = require("./keyword-specificity.service");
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
let SeoIntelligenceService = class SeoIntelligenceService {
    async searchSerp(websiteId, params, targetDomain) {
        const searchResult = await this.searchCrawler.search({
            query: params.keyword,
            engine: params.searchEngine ?? 'google',
            location: params.location,
            language: params.language ?? 'en',
            device: params.device ?? 'desktop',
            maxResults: 20
        });
        if (searchResult.status !== 'SUCCESS' || !searchResult.results.length) {
            return {
                serpSnapshotId: '',
                result: null,
                rankingFound: null,
                status: searchResult.status
            };
        }
        const markedSerp = this.serpNormalizer.markTargetDomain({
            ...searchResult,
            resultCount: searchResult.results.length
        }, targetDomain);
        const rankingFound = this.serpNormalizer.findTargetRanking(markedSerp, targetDomain);
        const serpSnapshot = await this.prisma.serpSnapshot.create({
            data: {
                websiteId,
                keyword: params.keyword,
                searchEngine: searchResult.engine.toUpperCase() ?? 'GOOGLE',
                location: params.location ?? null,
                language: params.language ?? null,
                device: params.device ?? 'DESKTOP',
                provider: this.searchCrawler.name,
                providerRequestId: searchResult.providerRequestId,
                resultCount: searchResult.results.length,
                status: this.mapProviderStatus(searchResult.status),
                errorMessage: searchResult.errorMessage,
                metadata: {
                    targetDomain
                },
                organicResults: {
                    create: searchResult.results.map((r)=>({
                            position: r.position,
                            rankGroup: r.rankGroup ?? null,
                            rankAbsolute: r.rankAbsolute ?? null,
                            title: r.title ?? null,
                            url: r.url,
                            domain: r.domain,
                            snippet: r.snippet ?? null,
                            resultType: r.resultType ?? null,
                            isTargetDomain: r.isTargetDomain ?? false
                        }))
                },
                features: {
                    create: searchResult.features.map((f)=>({
                            featureType: f.featureType,
                            position: f.position ?? null,
                            title: f.title ?? null,
                            url: f.url ?? null,
                            domain: f.domain ?? null
                        }))
                }
            },
            include: {
                organicResults: true,
                features: true
            }
        });
        return {
            serpSnapshotId: serpSnapshot.id,
            result: markedSerp,
            rankingFound,
            status: searchResult.status
        };
    }
    async trackKeyword(websiteId, params, targetDomain) {
        let trackedKeyword = await this.prisma.trackedKeyword.findFirst({
            where: {
                websiteId,
                keyword: params.keyword,
                status: 'ACTIVE'
            }
        });
        if (!trackedKeyword) {
            trackedKeyword = await this.prisma.trackedKeyword.create({
                data: {
                    websiteId,
                    keyword: params.keyword,
                    searchEngine: params.searchEngine ?? 'GOOGLE',
                    location: params.location ?? null,
                    language: params.language ?? null,
                    device: params.device ?? 'DESKTOP',
                    targetUrl: params.targetUrl ?? null
                }
            });
        }
        const serpResult = await this.searchSerp(websiteId, {
            keyword: params.keyword,
            searchEngine: params.searchEngine,
            location: params.location,
            language: params.language,
            device: params.device
        }, targetDomain);
        const rankingFound = serpResult.rankingFound;
        const previousSnapshots = await this.prisma.keywordRankingSnapshot.findMany({
            where: {
                trackedKeywordId: trackedKeyword.id
            },
            orderBy: {
                checkedAt: 'desc'
            },
            take: 2
        });
        const previous = previousSnapshots.length > 0 ? {
            checkedAt: previousSnapshots[0].checkedAt,
            position: previousSnapshots[0].position ?? undefined,
            rankingUrl: previousSnapshots[0].rankingUrl ?? undefined,
            found: previousSnapshots[0].found
        } : null;
        const currentForChange = rankingFound ? {
            position: rankingFound.position ?? undefined,
            rankingUrl: rankingFound.url,
            found: rankingFound.found
        } : {
            position: undefined,
            rankingUrl: undefined,
            found: false
        };
        const change = this.rankingAnalyzer.analyzeChange(previous, currentForChange);
        const snapshot = await this.prisma.keywordRankingSnapshot.create({
            data: {
                trackedKeywordId: trackedKeyword.id,
                position: rankingFound?.position ?? null,
                rankingUrl: rankingFound?.url ?? null,
                domain: targetDomain,
                found: rankingFound?.found ?? false,
                serpResultCount: serpResult.result?.resultCount ?? null,
                provider: this.searchCrawler.name,
                metadata: {
                    changeType: change.type
                }
            }
        });
        await this.prisma.trackedKeyword.update({
            where: {
                id: trackedKeyword.id
            },
            data: {
                lastCheckedAt: new Date(),
                updatedAt: new Date()
            }
        });
        return {
            trackedKeywordId: trackedKeyword.id,
            snapshotId: snapshot.id,
            rankingFound,
            change
        };
    }
    async generateKeywordIdeas(websiteId, params) {
        const targetDomain = await this.getWebsiteDomain(websiteId);
        const seedKeywords = params.seedKeywords?.length ? params.seedKeywords : [
            targetDomain.replace(/^https?:\/\//, '').replace(/^www\./, '')
        ];
        const result = await this.keywordDiscovery.discoverKeywords({
            seedKeywords,
            location: params.location,
            language: params.language
        });
        if (result.status !== 'SUCCESS' || !result.keywords?.length) {
            return {
                ideas: [],
                status: result.status
            };
        }
        const uniqueIdeas = result.keywords.filter((idea)=>idea.keyword && idea.keyword.trim().length > 0 && !idea.keyword.toLowerCase().includes('error'));
        if (uniqueIdeas.length === 0) {
            return {
                ideas: [],
                status: result.status
            };
        }
        try {
            await this.prisma.keywordIdea.createMany({
                data: uniqueIdeas.map((idea)=>({
                        websiteId,
                        keyword: idea.keyword,
                        avgMonthlySearches: null,
                        competition: null,
                        competitionIndex: null,
                        location: idea.location ?? null,
                        language: idea.language ?? null,
                        provider: this.keywordDiscovery.name || 'unknown',
                        specificityScore: idea.specificityScore ?? null,
                        specificityLevel: idea.specificityLevel ?? null,
                        metadata: {
                            source: idea.source,
                            sourceUrl: idea.sourceUrl,
                            sourceQuery: idea.sourceQuery,
                            intent: idea.intent,
                            confidence: idea.confidence,
                            specificity: {
                                score: idea.specificityScore ?? null,
                                level: idea.specificityLevel ?? null,
                                factors: idea.specificityScore != null ? this.specificityService.compute(idea.keyword, idea.language).factors : null
                            }
                        }
                    })),
                skipDuplicates: true
            });
        } catch (err) {
            // Best-effort persistence: never fail discovery because of a bad row.
            this.logger.warn(`keywordIdea persist skipped: ${err.message}`);
        }
        return {
            ideas: uniqueIdeas.map((idea)=>({
                    keyword: idea.keyword,
                    avgMonthlySearches: undefined,
                    competition: undefined,
                    location: idea.location,
                    language: idea.language,
                    specificityScore: idea.specificityScore ?? null,
                    specificityLevel: idea.specificityLevel ?? null
                })),
            status: 'SUCCESS'
        };
    }
    async keywordSuggestions(websiteId, params) {
        const targetDomain = await this.getWebsiteDomain(websiteId);
        const seeds = params.seedKeywords?.length ? params.seedKeywords : [
            targetDomain.replace(/^https?:\/\//, '').replace(/^www\./, '')
        ];
        const result = await this.keywordDiscovery.discoverKeywords({
            seedKeywords: seeds,
            location: params.location,
            language: params.language
        });
        if (result.status !== 'SUCCESS' || !result.keywords?.length) {
            return {
                suggestions: [],
                status: result.status
            };
        }
        const unique = result.keywords.filter((idea)=>!idea.keyword.toLowerCase().includes('error'));
        // Re-compute specificity to ensure consistent scoring and include factor detail.
        const suggestions = unique.map((idea)=>{
            const computed = this.specificityService.compute(idea.keyword, idea.language);
            return {
                keyword: idea.keyword,
                specificityScore: computed.score,
                specificityLevel: computed.level,
                isLongTail: computed.isLongTail,
                wordCount: computed.wordCount,
                source: idea.source,
                language: idea.language ?? null
            };
        });
        // Rank by specificity descending, favor long-tail first.
        suggestions.sort((a, b)=>{
            const scoreA = a.specificityScore ?? 0;
            const scoreB = b.specificityScore ?? 0;
            if (scoreB !== scoreA) return scoreB - scoreA;
            return b.wordCount - a.wordCount;
        });
        // Apply minimum level filter if requested.
        const filtered = params.minLevel ? suggestions.filter((s)=>{
            const rank = (level)=>{
                switch(level){
                    case 'TOO_GENERAL':
                        return 0;
                    case 'GENERAL':
                        return 1;
                    case 'MODERATE':
                        return 2;
                    case 'SPECIFIC':
                        return 3;
                    case 'VERY_SPECIFIC':
                        return 4;
                    default:
                        return -1;
                }
            };
            return rank(s.specificityLevel ?? null) >= rank(params.minLevel ?? null);
        }) : suggestions;
        const limited = filtered.slice(0, params.limit ?? 50);
        return {
            suggestions: limited,
            status: 'SUCCESS'
        };
    }
    async discoverAndAssessQuestions(websiteId, topic, pages) {
        let questions = await this.prisma.searchQuestion.findMany({
            where: {
                websiteId,
                topic
            },
            orderBy: {
                retrievedAt: 'desc'
            },
            take: 50
        });
        if (questions.length === 0) {
            const serpResponse = await this.searchCrawler.search({
                query: topic,
                device: 'desktop',
                maxResults: 20
            });
            if (serpResponse.status === 'SUCCESS' && serpResponse.features.length) {
                const paaFeatures = serpResponse.features.filter((f)=>f.featureType === 'PEOPLE_ALSO_ASK');
                for (const feature of paaFeatures){
                    if (feature.title) {
                        await this.prisma.searchQuestion.create({
                            data: {
                                websiteId,
                                question: feature.title,
                                topic: topic,
                                source: this.searchCrawler.name,
                                sourceType: 'SERP_PROVIDER',
                                coverageStatus: 'NOT_DETECTED',
                                metadata: {}
                            }
                        });
                    }
                }
                questions = await this.prisma.searchQuestion.findMany({
                    where: {
                        websiteId,
                        topic
                    },
                    orderBy: {
                        retrievedAt: 'desc'
                    },
                    take: 50
                });
            }
        }
        const mappedQuestions = questions.map((q)=>({
                id: q.id,
                question: q.question,
                topic: q.topic ?? undefined,
                source: q.source,
                sourceType: q.sourceType,
                location: q.location ?? undefined,
                language: q.language ?? undefined,
                frequency: q.frequency ?? undefined,
                searchVolume: q.searchVolume ?? undefined,
                confidence: q.confidence ?? undefined,
                coverageStatus: q.coverageStatus,
                retrievedAt: q.retrievedAt
            }));
        const coverage = this.questionAnalyzer.assessBatch(mappedQuestions, pages);
        return {
            questions: mappedQuestions,
            coverage: coverage.map((c)=>({
                    question: c.question.question,
                    overallStatus: c.overallStatus,
                    coveredPages: c.coveredPages.length
                }))
        };
    }
    async syncSearchConsole(connectionId) {
        const connection = await this.prisma.searchConsoleConnection.findUnique({
            where: {
                id: connectionId
            }
        });
        if (!connection || !connection.encryptedAccessToken) {
            return {
                success: false,
                status: 'NOT_CONFIGURED',
                rowsInserted: 0,
                errorMessage: 'No access token available.'
            };
        }
        if (connection.status !== 'CONNECTED') {
            return {
                success: false,
                status: connection.status,
                rowsInserted: 0
            };
        }
        const endDate = new Date().toISOString().split('T')[0];
        const startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const hasData = await this.gscProvider.checkDataAvailability({
            property: connection.property,
            startDate,
            endDate
        }, connection.encryptedAccessToken);
        if (!hasData) {
            await this.prisma.searchConsoleConnection.update({
                where: {
                    id: connectionId
                },
                data: {
                    lastSyncAt: new Date(),
                    lastSyncStatus: 'NO_DATA'
                }
            });
            return {
                success: true,
                status: 'NO_DATA',
                rowsInserted: 0
            };
        }
        const dimensions = [
            'query',
            'page',
            'country',
            'device'
        ];
        const result = await this.gscProvider.getSearchAnalytics({
            property: connection.property,
            startDate,
            endDate,
            dimensions,
            rowLimit: 5000
        }, connection.encryptedAccessToken);
        if (!result.success || !result.rows?.length) {
            await this.prisma.searchConsoleConnection.update({
                where: {
                    id: connectionId
                },
                data: {
                    lastSyncAt: new Date(),
                    lastSyncStatus: result.status,
                    errorMessage: result.errorMessage ?? null
                }
            });
            return {
                success: false,
                status: result.status,
                rowsInserted: 0,
                errorMessage: result.errorMessage
            };
        }
        const metricRecords = result.rows.map((row)=>{
            const keys = row.keys ?? [];
            return {
                websiteId: connection.websiteId,
                connectionId: connection.id,
                property: connection.property,
                date: new Date(startDate),
                query: keys[0] ?? null,
                page: keys[1] ?? null,
                country: keys[2] ?? null,
                device: keys[3] ?? null,
                searchAppearance: keys[4] ?? null,
                clicks: row.clicks,
                impressions: row.impressions,
                ctr: row.ctr,
                position: row.position,
                metadata: {}
            };
        });
        const inserted = await this.prisma.searchConsoleMetric.createMany({
            data: metricRecords,
            skipDuplicates: true
        });
        await this.prisma.searchConsoleConnection.update({
            where: {
                id: connectionId
            },
            data: {
                lastSyncAt: new Date(),
                lastSyncStatus: 'SUCCESS',
                errorMessage: null
            }
        });
        return {
            success: true,
            status: 'SUCCESS',
            rowsInserted: inserted.count ?? metricRecords.length
        };
    }
    async generateUnifiedIntelligence(websiteId) {
        const website = await this.prisma.website.findUnique({
            where: {
                id: websiteId
            }
        });
        if (!website) throw new Error('Website not found');
        const evidence = [];
        const findings = [];
        const gscConnection = await this.prisma.searchConsoleConnection.findFirst({
            where: {
                websiteId,
                status: 'CONNECTED'
            }
        });
        let searchPerformance = {
            clicks: 0,
            impressions: 0,
            ctr: 0,
            position: 0,
            topQueries: [],
            topPages: [],
            hasGscData: false,
            dataSource: 'None'
        };
        if (gscConnection) {
            const recentMetrics = await this.prisma.searchConsoleMetric.findMany({
                where: {
                    websiteId,
                    connectionId: gscConnection.id
                },
                orderBy: {
                    date: 'desc'
                },
                take: 10000
            });
            if (recentMetrics.length > 0) {
                const totalClicks = recentMetrics.reduce((s, m)=>s + m.clicks, 0);
                const totalImpressions = recentMetrics.reduce((s, m)=>s + m.impressions, 0);
                const avgCtr = totalImpressions > 0 ? totalClicks / totalImpressions : 0;
                const avgPosition = recentMetrics.reduce((s, m)=>s + m.position, 0) / recentMetrics.length;
                const queryMap = new Map();
                const pageMap = new Map();
                for (const m of recentMetrics){
                    if (m.query) {
                        const existing = queryMap.get(m.query) ?? {
                            clicks: 0,
                            impressions: 0,
                            position: 0,
                            count: 0
                        };
                        queryMap.set(m.query, {
                            clicks: existing.clicks + m.clicks,
                            impressions: existing.impressions + m.impressions,
                            position: existing.position + m.position,
                            count: existing.count + 1
                        });
                    }
                    if (m.page) {
                        const existing = pageMap.get(m.page) ?? {
                            clicks: 0,
                            impressions: 0,
                            position: 0,
                            count: 0
                        };
                        pageMap.set(m.page, {
                            clicks: existing.clicks + m.clicks,
                            impressions: existing.impressions + m.impressions,
                            position: existing.position + m.position,
                            count: existing.count + 1
                        });
                    }
                }
                const topQueries = [
                    ...queryMap.entries()
                ].map(([query, v])=>({
                        query,
                        clicks: v.clicks,
                        impressions: v.impressions,
                        position: v.position / v.count
                    })).sort((a, b)=>b.impressions - a.impressions).slice(0, 20);
                const topPages = [
                    ...pageMap.entries()
                ].map(([page, v])=>({
                        page,
                        clicks: v.clicks,
                        impressions: v.impressions,
                        position: v.position / v.count
                    })).sort((a, b)=>b.impressions - a.impressions).slice(0, 20);
                searchPerformance = {
                    clicks: totalClicks,
                    impressions: totalImpressions,
                    ctr: avgCtr,
                    position: avgPosition,
                    topQueries,
                    topPages,
                    hasGscData: true,
                    dataSource: 'Google Search Console'
                };
                evidence.push({
                    sourceType: 'SEARCH_CONSOLE',
                    provider: 'Google Search Console',
                    retrievedAt: new Date(),
                    rawReference: gscConnection.property,
                    normalizedData: {
                        totalClicks,
                        totalImpressions,
                        avgCtr,
                        avgPosition
                    }
                });
            }
        }
        const trackedKeywords = await this.prisma.trackedKeyword.findMany({
            where: {
                websiteId,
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
        const topRankings = trackedKeywords.filter((tk)=>tk.rankingSnapshots[0]?.found && tk.rankingSnapshots[0].position).map((tk)=>({
                keyword: tk.keyword,
                position: tk.rankingSnapshots[0].position,
                url: tk.rankingSnapshots[0].rankingUrl ?? undefined
            })).sort((a, b)=>a.position - b.position).slice(0, 20);
        const keywordIdeas = await this.prisma.keywordIdea.findMany({
            where: {
                websiteId
            },
            orderBy: {
                retrievedAt: 'desc'
            },
            take: 50
        });
        const questions = await this.prisma.searchQuestion.findMany({
            where: {
                websiteId
            },
            orderBy: {
                retrievedAt: 'desc'
            },
            take: 50
        });
        const mappedQuestions = questions.map((q)=>({
                id: q.id,
                question: q.question,
                topic: q.topic ?? undefined,
                source: q.source,
                sourceType: q.sourceType,
                location: q.location ?? undefined,
                language: q.language ?? undefined,
                frequency: q.frequency ?? undefined,
                searchVolume: q.searchVolume ?? undefined,
                confidence: q.confidence ?? undefined,
                coverageStatus: q.coverageStatus,
                retrievedAt: q.retrievedAt
            }));
        const contentGaps = mappedQuestions.filter((q)=>q.coverageStatus === 'NOT_DETECTED');
        const backlinkStatus = await this.getBacklinkStatus(websiteId);
        const backlinkCount = backlinkStatus.summary?.backlinks ?? 0;
        const referringDomainCount = backlinkStatus.summary?.referringDomains ?? 0;
        if (backlinkStatus.status !== 'AVAILABLE') {
            evidence.push({
                sourceType: 'BACKLINK_PROVIDER',
                provider: backlinkStatus.provider,
                retrievedAt: new Date(),
                rawReference: backlinkStatus.target,
                normalizedData: {
                    status: backlinkStatus.status,
                    errorMessage: backlinkStatus.errorMessage
                }
            });
        }
        return {
            websiteId,
            generatedAt: new Date(),
            technicalSeo: {
                score: 0,
                grade: 'N/A',
                checks: [],
                issues: []
            },
            searchPerformance,
            searchVisibility: {
                trackedKeywords: trackedKeywords.length,
                rankingKeywords: topRankings.length,
                topRankings,
                serpFeatures: []
            },
            searchDemand: {
                keywordIdeas: keywordIdeas.length,
                questions: mappedQuestions.length,
                topKeywords: keywordIdeas.slice(0, 20).map((k)=>({
                        keyword: k.keyword,
                        volume: k.avgMonthlySearches ?? undefined
                    })),
                topQuestions: mappedQuestions.slice(0, 20).map((q)=>({
                        question: q.question,
                        coverageStatus: q.coverageStatus
                    }))
            },
            contentIntelligence: {
                contentGaps: contentGaps.map((q)=>({
                        topic: q.topic,
                        question: q.question,
                        keyword: undefined,
                        source: q.source
                    })),
                opportunities: []
            },
            authority: {
                totalBacklinks: backlinkCount,
                referringDomains: referringDomainCount,
                hasBacklinkData: backlinkStatus.status === 'AVAILABLE' && backlinkCount > 0,
                dataSource: backlinkStatus.provider ?? 'None',
                dataStatus: backlinkStatus.status
            },
            evidence,
            findings
        };
    }
    async getBacklinkStatus(websiteId) {
        const stored = await this.prisma.backlink.findMany({
            where: {
                websiteId
            },
            orderBy: {
                retrievedAt: 'desc'
            },
            take: 1
        });
        if (stored.length === 0) {
            return {
                status: 'NO_DATA',
                provider: this.backlinkDiscovery.name
            };
        }
        const latest = stored[0];
        const count = await this.prisma.backlink.count({
            where: {
                websiteId
            }
        });
        const domainCount = await this.prisma.referringDomain.count({
            where: {
                websiteId
            }
        });
        return {
            status: 'AVAILABLE',
            provider: this.backlinkDiscovery.name,
            target: latest.targetDomain,
            summary: {
                backlinks: count,
                referringDomains: domainCount
            },
            fetchedAt: latest.retrievedAt
        };
    }
    async fetchBacklinks(websiteId, domain) {
        const brandName = this.deriveBrandName(domain);
        const result = await this.backlinkDiscovery.discoverBacklinks({
            targetDomain: domain,
            brandName,
            language: 'en',
            maxQueries: 10
        });
        if (result.status !== 'SUCCESS') {
            return {
                backlinks: [],
                referringDomains: [],
                totalBacklinks: 0,
                totalReferringDomains: 0,
                status: result.status
            };
        }
        if (!result.backlinks?.length) {
            return {
                backlinks: [],
                referringDomains: [],
                totalBacklinks: 0,
                totalReferringDomains: 0,
                status: 'NO_BACKLINKS_RETURNED'
            };
        }
        const backlinkRecords = result.backlinks.map((b)=>({
                websiteId,
                sourceUrl: b.sourceUrl,
                sourceDomain: b.sourceDomain,
                targetUrl: b.targetUrl,
                targetDomain: b.targetDomain,
                anchorText: b.anchorText ?? null,
                followStatus: b.followStatus ?? null,
                firstSeenAt: b.firstSeen ?? null,
                lastSeenAt: b.lastSeen ?? null,
                status: 'AVAILABLE',
                domainType: 'UNKNOWN',
                provider: this.backlinkDiscovery.name,
                providerRecordId: null,
                metadata: {
                    discoveryMethod: b.discoveryMethod,
                    verified: b.verified
                }
            }));
        const domainGroups = new Map();
        for (const b of result.backlinks){
            domainGroups.set(b.sourceDomain, (domainGroups.get(b.sourceDomain) ?? 0) + 1);
        }
        const referringDomainRecords = [
            ...domainGroups.entries()
        ].map(([sourceDomain, backlinkCount])=>({
                websiteId,
                domain: sourceDomain,
                domainType: 'UNKNOWN',
                authorityMetric: null,
                backlinkCount,
                firstSeenAt: null,
                lastSeenAt: null,
                provider: this.backlinkDiscovery.name,
                metadata: {}
            }));
        await this.prisma.backlink.createMany({
            data: backlinkRecords,
            skipDuplicates: true
        });
        await this.prisma.referringDomain.createMany({
            data: referringDomainRecords,
            skipDuplicates: true
        });
        return {
            backlinks: result.backlinks,
            referringDomains: referringDomainRecords,
            totalBacklinks: result.backlinks.length,
            totalReferringDomains: referringDomainRecords.length,
            status: 'SUCCESS'
        };
    }
    async getDigitalPrMentions(websiteId) {
        const mentions = await this.prisma.digitalPrMention.findMany({
            where: {
                websiteId
            },
            orderBy: {
                discoveredAt: 'desc'
            },
            take: 100
        });
        const summary = {
            mentions: mentions.length,
            linkedMentions: mentions.filter((m)=>m.backlinkDetected).length,
            unlinkedMentions: mentions.filter((m)=>!m.backlinkDetected).length,
            editorialMentions: mentions.filter((m)=>m.sourceType === 'EDITORIAL' || m.sourceType === 'NEWS' || m.sourceType === 'INDUSTRY_PUBLICATION' || m.sourceType === 'LOCAL_PUBLICATION').length,
            socialMentions: mentions.filter((m)=>m.sourceType === 'SOCIAL' || m.sourceType === 'CREATOR' || m.sourceType === 'VIDEO').length,
            creatorMentions: mentions.filter((m)=>m.sourceType === 'CREATOR').length,
            partnershipSignals: mentions.filter((m)=>m.signalType === 'PARTNERSHIP' || m.signalType === 'COLLABORATION' || m.signalType === 'SPONSORSHIP').length
        };
        return {
            summary,
            mentions: mentions.map((m)=>({
                    id: m.id,
                    websiteId: m.websiteId,
                    sourceUrl: m.sourceUrl,
                    sourceDomain: m.sourceDomain,
                    sourceType: m.sourceType,
                    signalType: m.signalType,
                    targetUrl: m.targetUrl,
                    targetDomain: m.targetDomain,
                    anchorText: m.anchorText,
                    title: m.title,
                    author: m.author,
                    publishedAt: m.publishedAt,
                    discoveredAt: m.discoveredAt,
                    lastConfirmedAt: m.lastConfirmedAt,
                    brandMentioned: m.brandMentioned,
                    backlinkDetected: m.backlinkDetected,
                    confidence: m.confidence,
                    provider: m.provider,
                    evidence: m.evidence ?? undefined
                })),
            status: mentions.length > 0 ? 'AVAILABLE' : 'NO_DATA'
        };
    }
    async discoverDigitalPrSignals(websiteId, params) {
        const result = await this.digitalPrDiscovery.discoverSignals({
            brandName: params.brandName,
            domain: params.domain,
            location: params.location,
            language: params.language,
            maxQueries: params.maxQueries
        });
        const emptySummary = {
            mentions: 0,
            linkedMentions: 0,
            unlinkedMentions: 0,
            editorialMentions: 0,
            socialMentions: 0,
            creatorMentions: 0,
            partnershipSignals: 0
        };
        if (result.status !== 'SUCCESS') {
            return {
                summary: emptySummary,
                mentions: [],
                status: result.status,
                discovered: 0
            };
        }
        for (const signal of result.signals){
            await this.recordDigitalPrMention(websiteId, {
                sourceUrl: signal.sourceUrl,
                sourceDomain: signal.sourceDomain,
                sourceType: signal.sourceType,
                signalType: signal.signalType,
                targetUrl: signal.targetUrl,
                targetDomain: signal.targetUrl ? params.domain : undefined,
                anchorText: signal.anchorText,
                title: signal.evidence?.title ?? null,
                brandMentioned: signal.signalType !== 'UNLINKED_MENTION',
                backlinkDetected: signal.signalType === 'LINKED_MENTION' || signal.signalType === 'BACKLINK',
                confidence: (signal.confidence ?? 0.5) > 0.7 ? 'HIGH' : (signal.confidence ?? 0.5) > 0.4 ? 'MEDIUM' : 'LOW',
                provider: this.digitalPrDiscovery.name,
                evidence: signal.evidence
            });
        }
        const updated = await this.getDigitalPrMentions(websiteId);
        return {
            ...updated,
            discovered: result.signals.length
        };
    }
    async recordDigitalPrMention(websiteId, mention) {
        const existing = await this.prisma.digitalPrMention.findFirst({
            where: {
                websiteId,
                sourceUrl: mention.sourceUrl,
                signalType: mention.signalType
            }
        });
        if (existing) {
            return this.prisma.digitalPrMention.update({
                where: {
                    id: existing.id
                },
                data: {
                    lastConfirmedAt: new Date(),
                    brandMentioned: mention.brandMentioned ?? existing.brandMentioned,
                    backlinkDetected: mention.backlinkDetected ?? existing.backlinkDetected,
                    evidence: mention.evidence ?? existing.evidence
                }
            });
        }
        return this.prisma.digitalPrMention.create({
            data: {
                websiteId,
                sourceUrl: mention.sourceUrl,
                sourceDomain: mention.sourceDomain,
                sourceType: mention.sourceType,
                signalType: mention.signalType,
                targetUrl: mention.targetUrl,
                targetDomain: mention.targetDomain,
                anchorText: mention.anchorText,
                title: mention.title,
                author: mention.author,
                publishedAt: mention.publishedAt,
                brandMentioned: mention.brandMentioned ?? false,
                backlinkDetected: mention.backlinkDetected ?? false,
                confidence: mention.confidence ?? 'MEDIUM',
                provider: mention.provider,
                evidence: mention.evidence
            }
        });
    }
    async getWebsiteDomain(websiteId) {
        const website = await this.prisma.website.findUnique({
            where: {
                id: websiteId
            }
        });
        return website?.normalizedUrl ?? 'https://example.com';
    }
    deriveBrandName(domain) {
        const withoutTld = domain.replace(/\.[a-z]{2,}$/i, '').replace(/^www\./, '');
        return withoutTld.split(/[-_]/).map((part)=>part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
    }
    mapProviderStatus(status) {
        switch(status){
            case 'SUCCESS':
            case 'NO_RESULTS':
                return 'SUCCESS';
            case 'RATE_LIMITED':
                return 'RATE_LIMITED';
            case 'BLOCKED':
            case 'CAPTCHA':
            case 'UNSUPPORTED':
            case 'PROVIDER_UNAVAILABLE':
                return 'PROVIDER_UNAVAILABLE';
            case 'PARSE_FAILED':
            case 'NETWORK_ERROR':
                return 'TEMPORARY_ERROR';
            default:
                return 'PARTIAL_SUCCESS';
        }
    }
    constructor(prisma, serpNormalizer, rankingAnalyzer, questionAnalyzer, searchCrawler, keywordDiscovery, backlinkDiscovery, digitalPrDiscovery, gscProvider, specificityService){
        this.prisma = prisma;
        this.serpNormalizer = serpNormalizer;
        this.rankingAnalyzer = rankingAnalyzer;
        this.questionAnalyzer = questionAnalyzer;
        this.searchCrawler = searchCrawler;
        this.keywordDiscovery = keywordDiscovery;
        this.backlinkDiscovery = backlinkDiscovery;
        this.digitalPrDiscovery = digitalPrDiscovery;
        this.gscProvider = gscProvider;
        this.specificityService = specificityService;
        this.logger = new _common.Logger(SeoIntelligenceService.name);
    }
};
SeoIntelligenceService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _serpnormalizerservice.SerpNormalizerService === "undefined" ? Object : _serpnormalizerservice.SerpNormalizerService,
        typeof _rankinganalyzerservice.RankingAnalyzerService === "undefined" ? Object : _rankinganalyzerservice.RankingAnalyzerService,
        typeof _questionanalyzerservice.QuestionAnalyzerService === "undefined" ? Object : _questionanalyzerservice.QuestionAnalyzerService,
        typeof _crawleewebsearchprovider.CrawleeWebSearchCrawler === "undefined" ? Object : _crawleewebsearchprovider.CrawleeWebSearchCrawler,
        typeof _crawleekeyworddiscoveryservice.CrawleeKeywordDiscoveryService === "undefined" ? Object : _crawleekeyworddiscoveryservice.CrawleeKeywordDiscoveryService,
        typeof _crawleebacklinkdiscoveryservice.CrawleeBacklinkDiscoveryService === "undefined" ? Object : _crawleebacklinkdiscoveryservice.CrawleeBacklinkDiscoveryService,
        typeof _crawleedigitalprdiscoveryservice.CrawleeDigitalPrDiscoveryService === "undefined" ? Object : _crawleedigitalprdiscoveryservice.CrawleeDigitalPrDiscoveryService,
        typeof _googlesearchconsoleprovider.GoogleSearchConsoleProvider === "undefined" ? Object : _googlesearchconsoleprovider.GoogleSearchConsoleProvider,
        typeof _keywordspecificityservice.KeywordSpecificityService === "undefined" ? Object : _keywordspecificityservice.KeywordSpecificityService
    ])
], SeoIntelligenceService);

//# sourceMappingURL=seo-intelligence.service.js.map