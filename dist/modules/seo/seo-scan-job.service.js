"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "SeoScanJobService", {
    enumerable: true,
    get: function() {
        return SeoScanJobService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../shared/prisma/prisma.service");
const _urlnormalizer = require("../../shared/utils/url-normalizer");
const _browsermanagerservice = require("../browser-scanner/infrastructure/playwright/services/browser-manager.service");
const _seoservice = require("./seo.service");
const _pagediscoveryservice = require("./services/page-discovery.service");
const _stageregistry = require("../progress/stage-registry");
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
const CONCURRENCY = Number(process.env.SEO_CONCURRENCY ?? 5);
const BATCH_DELAY_MS = 150;
const DEFAULT_MAX_PAGES = Number(process.env.SEO_MAX_PAGES ?? 999);
let SeoScanJobService = class SeoScanJobService {
    key(hostname) {
        return hostname.toLowerCase().replace(/^www\./, '');
    }
    getState(hostname) {
        return this.jobs.get(this.key(hostname)) ?? {
            hostname,
            status: 'idle',
            total: 0,
            analyzed: 0,
            failed: 0,
            sitemapStatus: null,
            sitemapUrl: null,
            startedAt: null,
            doneAt: null,
            error: null,
            percent: 0,
            stages: this.freshStages()
        };
    }
    freshStages() {
        return (0, _stageregistry.registryFor)('seo').map((d)=>({
                key: d.key,
                label: d.label,
                section: d.section,
                status: 'pending'
            }));
    }
    recompute(state) {
        const weights = new Map((0, _stageregistry.registryFor)('seo').map((d)=>[
                d.key,
                d.weight
            ]));
        let raw = 0;
        for (const s of state.stages){
            const w = weights.get(s.key) ?? 0;
            if (s.status === 'done' || s.status === 'skipped') raw += w;
            else if (s.status === 'running' && s.counts && s.counts.total > 0) {
                raw += w * Math.min(1, s.counts.done / s.counts.total);
            }
        }
        state.percent = Math.max(state.percent ?? 0, Math.round(raw));
    }
    stage(state, key) {
        return state.stages.find((s)=>s.key === key);
    }
    async start(hostname, maxPages = DEFAULT_MAX_PAGES) {
        const key = this.key(hostname);
        const existing = this.jobs.get(key);
        if (existing?.status === 'running') return existing;
        const state = {
            hostname,
            status: 'running',
            total: 0,
            analyzed: 0,
            failed: 0,
            sitemapStatus: null,
            sitemapUrl: null,
            startedAt: new Date().toISOString(),
            doneAt: null,
            error: null,
            percent: 0,
            stages: this.freshStages()
        };
        this.jobs.set(key, state);
        // Fire-and-forget: the HTTP request returns immediately.
        void this.run(state, maxPages);
        return state;
    }
    async run(state, maxPages) {
        const hostname = state.hostname;
        const origin = `https://${hostname}`;
        let context = null;
        try {
            const sRobots = this.stage(state, 'robots_sitemap');
            if (sRobots) {
                sRobots.status = 'running';
                sRobots.startedAt = new Date().toISOString();
            }
            context = await this.browser.createIsolatedContext();
            const discovery = await this.discovery.discover(origin, hostname, maxPages);
            state.total = discovery.pages.length;
            state.sitemapStatus = discovery.sitemapStatus;
            state.sitemapUrl = discovery.sitemapUrl;
            // Store coverage for reporting
            state.coverage = discovery.coverage;
            if (sRobots) {
                sRobots.status = 'done';
                sRobots.finishedAt = new Date().toISOString();
                sRobots.detail = discovery.sitemapStatus === 'FOUND' ? `Sitemap found (${discovery.pages.length} URLs)` : discovery.sitemapStatus === 'BLOCKED' ? 'Couldn\'t verify sitemap' : 'No sitemap found';
                sRobots.severity = discovery.sitemapStatus === 'FOUND' ? 'ok' : discovery.sitemapStatus === 'BLOCKED' ? 'warn' : 'bad';
            }
            const sDiscover = this.stage(state, 'discover_pages');
            if (sDiscover) {
                sDiscover.status = 'done';
                sDiscover.finishedAt = new Date().toISOString();
                sDiscover.counts = {
                    done: discovery.pages.length,
                    total: discovery.pages.length
                };
                sDiscover.detail = `${discovery.pages.length} pages`;
                sDiscover.severity = 'ok';
            }
            this.recompute(state);
            const normalized = _urlnormalizer.UrlNormalizer.normalize(origin);
            const website = await this.prisma.website.upsert({
                where: {
                    domain: normalized.hostname
                },
                update: {},
                create: {
                    domain: normalized.hostname,
                    normalizedUrl: normalized.origin
                }
            });
            await this.prisma.seoExternalData.create({
                data: {
                    websiteId: website.id,
                    sourceType: 'SEO_SITEMAP',
                    source: 'page-discovery',
                    rawReference: hostname,
                    normalizedData: {
                        status: discovery.sitemapStatus,
                        url: discovery.sitemapUrl,
                        robotsFound: discovery.robotsFound,
                        discovered: discovery.pages.length
                    },
                    retrievedAt: new Date()
                }
            });
            await this.prisma.seoPage.deleteMany({
                where: {
                    websiteId: website.id
                }
            });
            const pages = [];
            const sAnalyze = this.stage(state, 'analyze_pages');
            if (sAnalyze) {
                sAnalyze.status = 'running';
                sAnalyze.startedAt = new Date().toISOString();
                sAnalyze.counts = {
                    done: 0,
                    total: discovery.pages.length
                };
            }
            for(let i = 0; i < discovery.pages.length; i += CONCURRENCY){
                const batch = discovery.pages.slice(i, i + CONCURRENCY);
                await Promise.all(batch.map(async (dp)=>{
                    try {
                        const pageSeo = await this.seo.scanPage(context, dp.url, hostname);
                        pages.push(pageSeo);
                        await this.prisma.seoPage.upsert({
                            where: {
                                websiteId_url: {
                                    websiteId: website.id,
                                    url: dp.url
                                }
                            },
                            update: {
                                title: pageSeo.title,
                                titleLength: pageSeo.titleLength,
                                description: pageSeo.description,
                                descriptionLength: pageSeo.descriptionLength,
                                descriptionMatch: pageSeo.descriptionMatch,
                                h1: pageSeo.h1 ?? '',
                                h1Count: pageSeo.h1 ? 1 : 0,
                                status: pageSeo.status,
                                wordCount: pageSeo.wordCount,
                                score: pageSeo.score,
                                issues: pageSeo.issues,
                                source: dp.source,
                                lastmod: dp.lastmod ?? null,
                                analyzedAt: new Date()
                            },
                            create: {
                                websiteId: website.id,
                                url: dp.url,
                                path: pageSeo.slug,
                                title: pageSeo.title,
                                titleLength: pageSeo.titleLength,
                                description: pageSeo.description,
                                descriptionLength: pageSeo.descriptionLength,
                                descriptionMatch: pageSeo.descriptionMatch,
                                h1: pageSeo.h1 ?? '',
                                h1Count: pageSeo.h1 ? 1 : 0,
                                status: pageSeo.status,
                                wordCount: pageSeo.wordCount,
                                score: pageSeo.score,
                                issues: pageSeo.issues,
                                source: dp.source,
                                lastmod: dp.lastmod ?? null
                            }
                        });
                        state.analyzed++;
                    } catch (err) {
                        state.failed++;
                        this.logger.debug(`SEO page failed ${dp.url}: ${err.message}`);
                        // Store error page with checkStatus 'error'
                        const errorPage = this.seo.emptyPage(dp.url, this.seo.slugOf(dp.url), 'error', err.message);
                        await this.prisma.seoPage.upsert({
                            where: {
                                websiteId_url: {
                                    websiteId: website.id,
                                    url: dp.url
                                }
                            },
                            update: {
                                title: errorPage.title,
                                titleLength: errorPage.titleLength,
                                description: errorPage.description,
                                descriptionLength: errorPage.descriptionLength,
                                descriptionMatch: errorPage.descriptionMatch,
                                h1: errorPage.h1 ?? '',
                                h1Count: errorPage.h1 ? 1 : 0,
                                status: errorPage.status,
                                wordCount: errorPage.wordCount,
                                score: errorPage.score,
                                issues: errorPage.issues,
                                source: dp.source,
                                lastmod: dp.lastmod ?? null,
                                analyzedAt: new Date()
                            },
                            create: {
                                websiteId: website.id,
                                url: dp.url,
                                path: errorPage.slug,
                                title: errorPage.title,
                                titleLength: errorPage.titleLength,
                                description: errorPage.description,
                                descriptionLength: errorPage.descriptionLength,
                                descriptionMatch: errorPage.descriptionMatch,
                                h1: errorPage.h1 ?? '',
                                h1Count: errorPage.h1 ? 1 : 0,
                                status: errorPage.status,
                                wordCount: errorPage.wordCount,
                                score: errorPage.score,
                                issues: errorPage.issues,
                                source: dp.source,
                                lastmod: dp.lastmod ?? null
                            }
                        });
                    }
                }));
                if (i + CONCURRENCY < discovery.pages.length) {
                    await new Promise((r)=>setTimeout(r, BATCH_DELAY_MS));
                }
                if (sAnalyze) {
                    sAnalyze.counts = {
                        done: state.analyzed,
                        total: discovery.pages.length
                    };
                    this.recompute(state);
                }
            }
            if (sAnalyze) {
                sAnalyze.status = state.failed === state.total ? 'failed' : 'done';
                sAnalyze.finishedAt = new Date().toISOString();
                sAnalyze.detail = `${state.analyzed} of ${state.total} pages`;
                sAnalyze.severity = state.failed > 0 ? 'warn' : 'ok';
            }
            // Update coverage with actual crawl stats
            const coverage = state.coverage;
            if (coverage) {
                coverage.pagesCrawled = state.analyzed;
                coverage.pagesSkipped = state.failed;
                coverage.skipReasons = {
                    ...coverage.skipReasons,
                    failed: state.failed
                };
            }
            const sOnpage = this.stage(state, 'onpage_checks');
            if (sOnpage) {
                sOnpage.status = 'done';
                sOnpage.finishedAt = new Date().toISOString();
                sOnpage.detail = 'Titles & descriptions checked';
                sOnpage.severity = 'ok';
            }
            const sLinks = this.stage(state, 'links_images');
            if (sLinks) {
                sLinks.status = 'skipped';
                sLinks.finishedAt = new Date().toISOString();
                sLinks.detail = 'Not performed by this crawler';
            }
            this.recompute(state);
            const score = pages.length ? Math.round(pages.reduce((s, p)=>s + p.score, 0) / pages.length) : 0;
            const grade = this.gradeFor(score);
            const findings = this.buildFindings(discovery.sitemapStatus, discovery.robotsFound);
            const faq = this.seo.buildFaqInfo(pages);
            // Add coverage-based findings
            if (coverage) {
                if (coverage.limitHit) {
                    findings.push({
                        type: 'CRAWL_LIMIT_HIT',
                        severity: 'MEDIUM',
                        title: 'Crawl limit reached',
                        description: `The crawl reached the maximum page limit (${maxPages}). Results may be incomplete.`,
                        recommendation: 'Increase the max pages limit for a more complete analysis.'
                    });
                }
                if (coverage.urlsInSitemapNotReachable > 0) {
                    findings.push({
                        type: 'SITEMAP_URLS_UNREACHABLE',
                        severity: 'LOW',
                        title: 'Sitemap URLs not reachable by crawling',
                        description: `${coverage.urlsInSitemapNotReachable} URLs in the sitemap were not discovered via internal link crawling. They may be orphan pages.`,
                        recommendation: 'Ensure all important pages are linked from your navigation or other pages.'
                    });
                }
                if (coverage.urlsFoundByCrawlNotInSitemap > 0) {
                    findings.push({
                        type: 'PAGES_MISSING_FROM_SITEMAP',
                        severity: 'LOW',
                        title: 'Pages found by crawling but missing from sitemap',
                        description: `${coverage.urlsFoundByCrawlNotInSitemap} pages were discovered by crawling but are not in the sitemap.`,
                        recommendation: 'Add these pages to your sitemap.xml for better search engine discovery.'
                    });
                }
                if (coverage.sitemapErrors > 0) {
                    findings.push({
                        type: 'SITEMAP_FETCH_ERRORS',
                        severity: 'MEDIUM',
                        title: 'Sitemap fetch errors',
                        description: `Encountered ${coverage.sitemapErrors} errors fetching sitemap URLs.`,
                        recommendation: 'Verify all sitemap URLs are accessible and return valid XML.'
                    });
                }
            }
            await this.prisma.seoExternalData.create({
                data: {
                    websiteId: website.id,
                    sourceType: 'SEO_SNAPSHOT',
                    source: 'seo-job',
                    rawReference: hostname,
                    normalizedData: {
                        score,
                        grade,
                        pages,
                        sitemap: {
                            status: discovery.sitemapStatus,
                            url: discovery.sitemapUrl,
                            discovered: discovery.pages.length,
                            analyzed: state.analyzed,
                            failed: state.failed
                        },
                        coverage: state.coverage,
                        findings,
                        faq,
                        analyzedAt: new Date().toISOString()
                    },
                    retrievedAt: new Date()
                }
            });
            const sScore = this.stage(state, 'score');
            if (sScore) {
                sScore.status = 'done';
                sScore.finishedAt = new Date().toISOString();
                sScore.detail = `SEO score ${score} (${grade})`;
                sScore.severity = score >= 70 ? 'ok' : 'warn';
            }
            const sCompare = this.stage(state, 'compare');
            if (sCompare) {
                sCompare.status = 'done';
                sCompare.finishedAt = new Date().toISOString();
                sCompare.detail = 'Compared';
                sCompare.severity = 'ok';
            }
            for (const s of state.stages)if (s.status === 'pending' || s.status === 'running') {
                s.status = 'done';
                s.finishedAt = s.finishedAt ?? new Date().toISOString();
            }
            state.percent = 100;
            state.status = 'done';
            state.doneAt = new Date().toISOString();
        } catch (err) {
            state.status = 'error';
            state.error = err.message;
            state.doneAt = new Date().toISOString();
            this.logger.warn(`SEO job failed for ${hostname}: ${err.message}`);
        } finally{
            if (context) await context.close().catch(()=>{});
        }
    }
    gradeFor(score) {
        if (score >= 90) return 'A';
        if (score >= 80) return 'B';
        if (score >= 70) return 'C';
        if (score >= 55) return 'D';
        if (score >= 40) return 'E';
        return 'F';
    }
    buildFindings(status, robotsFound) {
        const findings = [];
        if (status === 'MISSING') {
            findings.push({
                type: 'SITEMAP_MISSING',
                severity: 'CRITICAL',
                title: 'No sitemap found',
                description: 'Search engines use a sitemap to find all your pages, and none was found at /sitemap.xml or in robots.txt.',
                recommendation: 'Generate a sitemap with your CMS or a plugin, put it at /sitemap.xml, add a Sitemap: line to robots.txt, and submit it in Google Search Console.'
            });
        } else if (status === 'INVALID') {
            findings.push({
                type: 'SITEMAP_INVALID',
                severity: 'HIGH',
                title: 'Sitemap exists but is invalid or empty',
                description: 'A sitemap URL was found but it did not contain any usable page URLs.',
                recommendation: 'Check that the sitemap is valid XML and lists your page URLs.'
            });
        } else if (status === 'NOT_IN_ROBOTS') {
            findings.push({
                type: 'SITEMAP_NOT_IN_ROBOTS',
                severity: 'LOW',
                title: 'Sitemap not referenced in robots.txt',
                description: 'A sitemap was found but robots.txt does not reference it.',
                recommendation: 'Add a "Sitemap: https://your-site/sitemap.xml" line to robots.txt.'
            });
        } else if (status === 'BLOCKED') {
            findings.push({
                type: 'SITEMAP_UNVERIFIED',
                severity: 'MEDIUM',
                title: 'Couldn’t verify sitemap',
                description: 'The sitemap could not be fetched (blocked, timed out or bot protection) — this does not mean it is missing.',
                recommendation: 'Check that your sitemap is reachable, or submit it in Google Search Console.'
            });
        }
        if (!robotsFound) {
            findings.push({
                type: 'ROBOTS_MISSING',
                severity: 'MEDIUM',
                title: 'No robots.txt found',
                description: 'robots.txt was not available, so crawlers get no sitemap hint.',
                recommendation: 'Add a robots.txt at /robots.txt and reference your sitemap in it.'
            });
        }
        return findings;
    }
    constructor(prisma, browser, seo, discovery){
        this.prisma = prisma;
        this.browser = browser;
        this.seo = seo;
        this.discovery = discovery;
        this.logger = new _common.Logger(SeoScanJobService.name);
        this.jobs = new Map();
    }
};
SeoScanJobService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _browsermanagerservice.BrowserManagerService === "undefined" ? Object : _browsermanagerservice.BrowserManagerService,
        typeof _seoservice.SeoService === "undefined" ? Object : _seoservice.SeoService,
        typeof _pagediscoveryservice.PageDiscoveryService === "undefined" ? Object : _pagediscoveryservice.PageDiscoveryService
    ])
], SeoScanJobService);

//# sourceMappingURL=seo-scan-job.service.js.map