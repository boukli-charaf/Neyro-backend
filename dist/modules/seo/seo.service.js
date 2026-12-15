"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "SeoService", {
    enumerable: true,
    get: function() {
        return SeoService;
    }
});
const _common = require("@nestjs/common");
const _browsermanagerservice = require("../browser-scanner/infrastructure/playwright/services/browser-manager.service");
const _prismaservice = require("../../shared/prisma/prisma.service");
const _urlnormalizer = require("../../shared/utils/url-normalizer");
const _ssrfguard = require("../../shared/utils/ssrf-guard");
const _keywordsuggestionservice = require("./services/keyword-suggestion.service");
const _pagediscoveryservice = require("./services/page-discovery.service");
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
const DEFAULT_MAX_PAGES = 50;
const PAGE_NAV_TIMEOUT = 15000;
const PAGE_WAIT_MS = 800;
const BACKLINK_TIMEOUT = 20000;
const SITEMAP_TIMEOUT = 15000;
const MAX_SITEMAP_SUBS = 25;
let SeoService = class SeoService {
    /** Persist an SEO crawl result as a stored snapshot (read by the dashboard
   *  overview endpoint so opening the SEO page never triggers a crawl). */ async persistSnapshot(hostname, result) {
        const prisma = this.prisma;
        if (!prisma) return;
        try {
            const normalized = _urlnormalizer.UrlNormalizer.normalize(`https://${hostname}`);
            const website = await prisma.website.upsert({
                where: {
                    domain: normalized.hostname
                },
                update: {},
                create: {
                    domain: normalized.hostname,
                    normalizedUrl: normalized.origin
                }
            });
            await prisma.seoExternalData.create({
                data: {
                    websiteId: website.id,
                    sourceType: 'SEO_SNAPSHOT',
                    source: 'seo-crawler',
                    rawReference: hostname,
                    normalizedData: result,
                    retrievedAt: new Date()
                }
            });
        // Keyword suggestions are ON-DEMAND only (see KeywordSuggestionService).
        // Nothing is generated automatically during a crawl.
        } catch (err) {
            this.logger.warn(`Failed to persist SEO snapshot for ${hostname}: ${err.message}`);
        }
    }
    seoCacheKey(hostname) {
        return hostname.toLowerCase().replace(/^www\./, '');
    }
    /** Returns the most recent cached analysis for a hostname, or null when none is fresh. */ getCachedResult(hostname) {
        const key = this.seoCacheKey(hostname);
        const entry = this.seoCache.get(key);
        if (!entry) {
            return null;
        }
        if (Date.now() - entry.generatedAt > this.SEO_CACHE_TTL_MS) {
            this.seoCache.delete(key);
            return null;
        }
        return entry.result;
    }
    async analyze(hostname, options = {}) {
        const cleanHost = hostname.replace(/^www\./, '');
        const brand = cleanHost.split('.')[0];
        const origin = `https://${hostname}`;
        const analyzedAt = new Date().toISOString();
        const maxPages = options.maxPages ?? DEFAULT_MAX_PAGES;
        this.logger.log(`Starting SEO analysis for ${hostname} (maxPages=${maxPages})`);
        // SSRF guard: never crawl internal/reserved targets.
        await (0, _ssrfguard.assertPublicUrl)(origin);
        const context = await this.browserManager.createIsolatedContext();
        try {
            const robots = await this.checkRobotsTxt(hostname);
            this.logger.log(`Discovering URLs for ${hostname} with maxPages=${maxPages}`);
            const { sitemapUrl, urls } = await this.discoverUrls(context, hostname, origin, maxPages, robots);
            this.logger.log(`Discovered ${urls.length} URLs, sitemap: ${sitemapUrl}`);
            const crawlTargets = this.prioritizeUrls(urls, origin);
            this.logger.log(`Prioritized to ${crawlTargets.length} crawl targets`);
            const pages = [];
            for (const pageUrl of crawlTargets){
                try {
                    await (0, _ssrfguard.assertPublicUrl)(pageUrl);
                } catch  {
                    continue; // never crawl internal/reserved targets
                }
                try {
                    const pageSeo = await this.analyzePage(context, pageUrl, hostname, brand);
                    pages.push(pageSeo);
                } catch (err) {
                    this.logger.warn(`Failed to analyze ${pageUrl}: ${err.message}`);
                }
            }
            if (pages.length === 0) {
                pages.push(this.emptyPage(origin, '/', 'couldnt_check', 'No pages discovered'));
            }
            const backlinks = await this.checkBacklinks(hostname);
            const faq = this.extractFaq(pages, backlinks);
            const internalLinking = this.computeInternalLinking(pages, origin);
            const homepage = pages.find((p)=>p.slug === '/' || p.slug === '') ?? pages[0];
            const { checks, issues, score, grade } = this.aggregate(pages, hostname, brand, homepage, robots, sitemapUrl, faq, backlinks);
            const result = {
                url: origin,
                hostname,
                analyzedAt,
                pageCount: pages.length,
                pages,
                sitemapUrl,
                robotsTxt: robots,
                title: homepage.title,
                titleLength: homepage.titleLength,
                titleMatch: homepage.titleMatch,
                description: homepage.description,
                descriptionLength: homepage.descriptionLength,
                descriptionMatch: homepage.descriptionMatch,
                h1: homepage.h1,
                h1Match: homepage.h1 !== null,
                canonical: homepage.canonical,
                canonicalMatch: homepage.canonicalMatch,
                metaRobots: homepage.metaRobots,
                hasNoindex: homepage.hasNoindex,
                ogTags: homepage.ogTags,
                hasOpenGraph: homepage.hasOpenGraph,
                hasSchema: homepage.hasSchema,
                schemaType: homepage.schemaType,
                wordCount: homepage.wordCount,
                h2Count: homepage.h2Count,
                backlinks,
                faq,
                internalLinking,
                checks,
                issues,
                score,
                grade
            };
            this.seoCache.set(this.seoCacheKey(hostname), {
                result,
                generatedAt: Date.now()
            });
            await this.persistSnapshot(hostname, result);
            return result;
        } finally{
            await this.browserManager.closeContext(context);
        }
    }
    prioritizeUrls(urls, origin) {
        const deduped = this.dedupeUrls(urls);
        const home = `${origin}/`;
        const rest = [];
        for (const u of deduped){
            const norm = u.replace(/\/+$/, '') || u;
            if (norm === origin || norm === home.replace(/\/+$/, '')) continue;
            rest.push(u);
        }
        return [
            home,
            ...rest
        ];
    }
    dedupeUrls(urls) {
        const seen = new Set();
        const out = [];
        for (const u of urls){
            const norm = this.normalizeForSet(u);
            if (!seen.has(norm)) {
                seen.add(norm);
                out.push(u);
            }
        }
        return out;
    }
    normalizeForSet(url) {
        try {
            const parsed = new URL(url);
            parsed.hash = '';
            parsed.search = '';
            return parsed.toString();
        } catch  {
            return url;
        }
    }
    slugOf(url) {
        try {
            return new URL(url).pathname.replace(/\/+$/, '') || '/';
        } catch  {
            return '/';
        }
    }
    isSameOrigin(url, origin) {
        try {
            return new URL(url).origin === new URL(origin).origin;
        } catch  {
            return false;
        }
    }
    async discoverUrls(context, hostname, origin, maxPages, robots) {
        // Use sitemap as a SEED source only, then crawl with Playwright
        // This matches the PageDiscoveryService approach
        const discoveryService = this.pageDiscovery ?? new _pagediscoveryservice.PageDiscoveryService(this.browserManager);
        const discovery = await discoveryService.discover(origin, hostname, maxPages);
        return {
            sitemapUrl: discovery.sitemapUrl,
            urls: discovery.pages.map((p)=>p.url)
        };
    }
    async fetchSitemapUrls(context, sitemapUrl, maxPages) {
        try {
            const response = await context.request.get(sitemapUrl, {
                timeout: SITEMAP_TIMEOUT
            });
            if (!response.ok()) return {
                found: false,
                urls: []
            };
            const text = await response.text();
            if (!text || text.length < 5) return {
                found: false,
                urls: []
            };
            let urls = [];
            const locMatches = text.match(/<loc>([^<]+)<\/loc>/gi) ?? [];
            for (const match of locMatches){
                const url = match.replace(/<loc>/i, '').replace(/<\/loc>/i, '').trim();
                if (url) urls.push(url);
            }
            if (urls.length === 0) return {
                found: false,
                urls: []
            };
            // Sitemap index: resolve sub-sitemaps (one level deep).
            if (text.match(/<sitemap>/i)) {
                let collected = urls;
                for (const match of locMatches.slice(0, MAX_SITEMAP_SUBS)){
                    const subUrl = match.replace(/<loc>/i, '').replace(/<\/loc>/i, '').trim();
                    if (!subUrl) continue;
                    const sub = await this.fetchSitemapUrls(context, subUrl, maxPages);
                    if (sub.found) {
                        collected = this.dedupeUrls([
                            ...collected,
                            ...sub.urls
                        ]);
                    }
                }
                urls = collected;
            }
            return {
                found: urls.length > 0,
                urls: urls.slice(0, maxPages)
            };
        } catch (err) {
            this.logger.debug(`Sitemap fetch failed for ${sitemapUrl}: ${err.message}`);
            return {
                found: false,
                urls: []
            };
        }
    }
    async discoverViaLinks(context, origin, hostname, maxPages) {
        let page = null;
        try {
            page = await context.newPage();
            await page.goto(origin, {
                timeout: PAGE_NAV_TIMEOUT,
                waitUntil: 'domcontentloaded'
            });
            await page.waitForTimeout(PAGE_WAIT_MS);
            const links = await page.$$eval('a[href]', (els)=>els.map((a)=>a.href).filter((href)=>href && href.startsWith(origin)));
            const deduped = this.dedupeUrls(links);
            return deduped.slice(0, maxPages - 1);
        } catch (err) {
            this.logger.warn(`Link discovery failed for ${hostname}: ${err.message}`);
            return [];
        } finally{
            if (page) await page.close().catch(()=>undefined);
        }
    }
    async checkRobotsTxt(hostname) {
        const url = `https://${hostname}/robots.txt`;
        const controller = new AbortController();
        const timeout = setTimeout(()=>controller.abort(), 10000);
        try {
            const response = await fetch(url, {
                signal: controller.signal
            });
            if (!response.ok) return {
                fetched: false,
                allowed: true,
                content: null,
                hasSitemap: false,
                sitemapUrl: null
            };
            const content = await response.text();
            clearTimeout(timeout);
            const sitemapMatch = content.match(/^\s*#?\s*Sitemap:\s*(.+)$/im);
            const sitemapUrl = sitemapMatch ? sitemapMatch[1].trim() : null;
            const disallows = [];
            let currentUserAgent = '';
            for (const rawLine of content.split('\n')){
                const line = rawLine.trim();
                if (!line || line.startsWith('#')) continue;
                const [field, ...rest] = line.split(':');
                if (!field) continue;
                const value = rest.join(':').trim();
                if (/^user-agent$/i.test(field)) {
                    currentUserAgent = value.toLowerCase();
                } else if (/^disallow$/i.test(field)) {
                    if (currentUserAgent === '*' || currentUserAgent === '') {
                        disallows.push(value);
                    }
                }
            }
            const blocksAll = disallows.some((d)=>d === '/' || d === '');
            return {
                fetched: true,
                allowed: !blocksAll,
                content,
                hasSitemap: Boolean(sitemapUrl),
                sitemapUrl
            };
        } catch (err) {
            clearTimeout(timeout);
            this.logger.debug(`robots.txt fetch failed for ${hostname}: ${err.message}`);
            return {
                fetched: false,
                allowed: true,
                content: null,
                hasSitemap: false,
                sitemapUrl: null
            };
        }
    }
    /** Public single-page scan used by the background SEO job. */ async scanPage(context, pageUrl, hostname) {
        const brand = hostname.replace(/^www\./, '').split('.')[0];
        return this.analyzePage(context, pageUrl, hostname, brand);
    }
    async analyzePage(context, pageUrl, hostname, brand) {
        const cleanHost = hostname.replace(/^www\./, '');
        const page = await context.newPage();
        try {
            const response = await page.goto(pageUrl, {
                timeout: PAGE_NAV_TIMEOUT,
                waitUntil: 'domcontentloaded'
            });
            const status = response?.status() ?? 0;
            const slug = this.slugOf(pageUrl);
            const contentType = response?.headers()['content-type'] ?? '';
            if (!contentType || !contentType.toLowerCase().includes('html')) {
                this.logger.debug(`Skipping non-HTML page ${pageUrl} (${contentType})`);
                return this.emptyPage(pageUrl, slug, 'couldnt_check', `Non-HTML content type: ${contentType}`);
            }
            // Wait for the load event (bounded) plus a settle so JS-rendered content
            // (FAQ accordions, JSON-LD injected client-side) is present in the DOM
            // before extraction — otherwise FAQ detection is timing-dependent.
            await page.waitForLoadState('load', {
                timeout: 5000
            }).catch(()=>undefined);
            await page.waitForTimeout(PAGE_WAIT_MS);
            const html = await page.content();
            const title = await page.title() || '';
            const extracted = await this.extractPageMetadata(page, html);
            const internalLinks = await this.extractInternalLinks(page, pageUrl);
            const titleLength = title.length;
            const descriptionLength = extracted.description.length;
            const titleMatch = Boolean(title && title.toLowerCase().includes(brand.toLowerCase()));
            const descriptionMatch = Boolean(extracted.description && extracted.description.toLowerCase().includes(brand.toLowerCase()));
            const canonicalMatch = extracted.canonical ? extracted.canonical.includes(hostname) || extracted.canonical.includes(cleanHost) : false;
            const hasNoindex = extracted.metaRobots ? extracted.metaRobots.toLowerCase().includes('noindex') : false;
            const checks = this.buildPageChecks(titleLength, descriptionLength, extracted.h1, canonicalMatch, extracted.canonical, hasNoindex, extracted.ogTags, extracted.hasSchema, extracted.faqQuestions);
            const issues = this.buildPageIssues(titleLength, descriptionLength, extracted.h1, hasNoindex, canonicalMatch, extracted.canonical, extracted.ogTags, extracted.hasSchema);
            const score = this.calculateScore(checks, issues, titleMatch, descriptionMatch);
            return {
                url: pageUrl,
                slug,
                status,
                checkStatus: 'ok',
                title,
                titleLength,
                titleMatch,
                description: extracted.description,
                descriptionLength,
                descriptionMatch,
                h1: extracted.h1,
                canonical: extracted.canonical,
                canonicalMatch,
                metaRobots: extracted.metaRobots,
                hasNoindex,
                ogTags: extracted.ogTags,
                hasOpenGraph: extracted.hasOpenGraph,
                hasSchema: extracted.hasSchema,
                schemaType: extracted.schemaType,
                wordCount: extracted.wordCount,
                h2Count: extracted.h2Count,
                faqQuestions: extracted.faqQuestions,
                internalLinks,
                internalLinkCount: internalLinks.length,
                score,
                checks,
                issues
            };
        } finally{
            await page.close().catch(()=>undefined);
        }
    }
    async extractPageMetadata(page, html) {
        const description = await this.getMetaContent(page, 'meta[name="description"]');
        const h1 = await this.getFirstText(page, 'h1');
        const canonical = await this.getFirstAttribute(page, 'link[rel="canonical"]', 'href');
        const metaRobots = await this.getMetaContent(page, 'meta[name="robots"]');
        const ogTags = await this.extractOpenGraph(page);
        const hasSchema = html.includes('application/ld+json');
        const schemaType = hasSchema ? this.extractSchemaType(html) : null;
        const faqQuestions = this.extractFaqQuestions(html);
        const wordCount = await this.countWords(page);
        const h2Count = await this.countHeadings(page, 'h2');
        const hasOpenGraph = Boolean(ogTags['og:title']);
        return {
            description,
            h1,
            canonical,
            metaRobots,
            ogTags,
            hasSchema,
            hasOpenGraph,
            schemaType,
            faqQuestions,
            wordCount,
            h2Count
        };
    }
    /** Collects same-origin page slugs linked from a crawled page. */ async extractInternalLinks(page, pageUrl) {
        let origin;
        try {
            origin = new URL(pageUrl).origin;
        } catch  {
            return [];
        }
        try {
            const hrefs = await page.$$eval('a[href]', (els)=>els.map((a)=>a.href).filter(Boolean));
            const slugs = new Set();
            for (const href of hrefs){
                try {
                    const url = new URL(href);
                    if (url.origin !== origin) continue;
                    if (url.hash) continue;
                    const slug = url.pathname.replace(/\/+$/, '') || '/';
                    slugs.add(slug);
                } catch  {
                // ignore malformed hrefs
                }
            }
            return Array.from(slugs);
        } catch  {
            return [];
        }
    }
    /** Builds the internal link graph: outbound links per page, inbound link
   *  counts, orphan pages (no inbound links), and the most-linked pages. */ computeInternalLinking(pages, origin) {
        const linkGraph = {};
        const inbound = new Map();
        let totalInternalLinks = 0;
        let pagesWithOutboundLinks = 0;
        for (const p of pages){
            const targets = p.internalLinks.filter((l)=>l !== p.slug);
            linkGraph[p.slug] = targets;
            if (targets.length > 0) pagesWithOutboundLinks++;
            totalInternalLinks += targets.length;
            for (const target of targets){
                inbound.set(target, (inbound.get(target) ?? 0) + 1);
            }
        }
        const crawledSlugs = new Set(pages.map((p)=>p.slug));
        const orphanPages = pages.filter((p)=>p.slug !== '/' && p.slug !== '' && (inbound.get(p.slug) ?? 0) === 0).map((p)=>p.slug);
        const mostLinkedPages = Array.from(inbound.entries()).filter(([slug])=>crawledSlugs.has(slug)).map(([slug, count])=>({
                slug,
                url: `${origin}${slug === '/' ? '' : slug}`,
                inboundLinks: count
            })).sort((a, b)=>b.inboundLinks - a.inboundLinks).slice(0, 10);
        return {
            totalInternalLinks,
            pagesWithOutboundLinks,
            averageOutboundLinks: pages.length > 0 ? Math.round(totalInternalLinks / pages.length * 10) / 10 : 0,
            orphanPages,
            mostLinkedPages,
            linkGraph
        };
    }
    emptyPage(url, slug, checkStatus = 'couldnt_check', checkError) {
        const checks = this.buildPageChecks(0, 0, null, false, null, false, {}, false, []);
        const issues = this.buildPageIssues(0, 0, null, false, false, null, {}, false);
        const score = this.calculateScore(checks, issues, false, false);
        return {
            url,
            slug,
            status: 0,
            checkStatus,
            checkError,
            title: '',
            titleLength: 0,
            titleMatch: false,
            description: '',
            descriptionLength: 0,
            descriptionMatch: false,
            h1: null,
            canonical: null,
            canonicalMatch: false,
            metaRobots: null,
            hasNoindex: false,
            ogTags: {},
            hasOpenGraph: false,
            hasSchema: false,
            schemaType: null,
            wordCount: 0,
            h2Count: 0,
            score,
            checks,
            issues,
            faqQuestions: [],
            internalLinks: [],
            internalLinkCount: 0
        };
    }
    async getFirstText(page, selector) {
        try {
            return await page.$eval(selector, (el)=>el.textContent ?? null);
        } catch  {
            return null;
        }
    }
    async getFirstAttribute(page, selector, attr) {
        try {
            return await page.$eval(selector, (el)=>el.getAttribute(attr));
        } catch  {
            return null;
        }
    }
    async countWords(page) {
        try {
            const text = await page.evaluate(()=>document.body.innerText ?? '');
            return text ? text.trim().split(/\s+/).filter(Boolean).length : 0;
        } catch  {
            return 0;
        }
    }
    async countHeadings(page, selector) {
        try {
            return await page.$$eval(selector, (els)=>els.length);
        } catch  {
            return 0;
        }
    }
    extractFaqQuestions(html) {
        const questions = [];
        const jsonLdMatches = html.match(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) ?? [];
        for (const raw of jsonLdMatches){
            const inner = raw.replace(/<\/?script[^>]*>/gi, '').trim();
            if (!inner) continue;
            try {
                const parsed = JSON.parse(inner);
                this.collectFaqFromJsonLd(parsed, questions);
            } catch  {
            // ignore malformed JSON-LD
            }
        }
        // Fallback: H2/H3 headings that look like FAQ anchors on ANY page
        const headingMatches = html.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi);
        if (headingMatches) {
            const faqRegex = /faq|frequently asked|q&a|questions|help|support/i;
            for (const match of headingMatches){
                const innerText = match.replace(/<[^>]+>/g, '').trim();
                if (faqRegex.test(innerText) && innerText.length < 160 && innerText.length >= 3) {
                    questions.push(innerText);
                }
            }
        }
        // Also check for FAQ sections with question-answer patterns (dt/dd, details/summary, etc.)
        const faqSectionMatches = html.match(/<(details|section|div)[^>]*(faq|questions|q&a)[^>]*>([\s\S]*?)<\/\1>/gi);
        if (faqSectionMatches) {
            for (const match of faqSectionMatches){
                // Extract questions from summary, dt, h3, h4 within FAQ sections
                const innerQuestions = match.match(/<(summary|dt|h[34]|strong|b)[^>]*>([\s\S]*?)<\/\1>/gi);
                if (innerQuestions) {
                    for (const qMatch of innerQuestions){
                        const qText = qMatch.replace(/<[^>]+>/g, '').trim();
                        if (qText.length < 200 && qText.length >= 5) {
                            questions.push(qText);
                        }
                    }
                }
            }
        }
        return this.dedupeStrings(questions);
    }
    collectFaqFromJsonLd(node, questions) {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) {
            for (const item of node)this.collectFaqFromJsonLd(item, questions);
            return;
        }
        const obj = node;
        const type = obj['@type'];
        const typeStr = Array.isArray(type) ? type.join(',') : typeof type === 'string' ? type : '';
        if (typeStr.toLowerCase().includes('question')) {
            const q = obj['name'] ?? obj['question'];
            if (typeof q === 'string' && q.trim()) questions.push(q.trim());
        }
        if (typeStr.toLowerCase().includes('faqpage')) {
            const main = obj['mainEntity'];
            this.collectFaqFromJsonLd(main, questions);
        }
        for (const value of Object.values(obj)){
            if (value && typeof value === 'object') {
                this.collectFaqFromJsonLd(value, questions);
            }
        }
    }
    /** Aggregate FAQ info from crawled pages (used by the background SEO job,
   *  which doesn't run the backlink check). */ buildFaqInfo(pages) {
        return this.extractFaq(pages, {
            hasBacklinks: false,
            estimatedCount: 0,
            topBacklinks: [],
            lastChecked: new Date().toISOString()
        });
    }
    extractFaq(pages, backlinks) {
        const allQuestions = this.dedupeStrings(pages.flatMap((p)=>p.faqQuestions));
        if (allQuestions.length > 0) {
            return {
                detected: true,
                questionCount: allQuestions.length,
                questions: allQuestions,
                source: 'Structured data (FAQPage/Question) + content analysis'
            };
        }
        // Check ANY page for FAQ-like content (not just /faq pages)
        const hasFaqContent = pages.some((p)=>p.faqQuestions && p.faqQuestions.length > 0);
        if (hasFaqContent) {
            return {
                detected: true,
                questionCount: 0,
                questions: [],
                source: 'FAQ-like content detected on pages'
            };
        }
        // Legacy check for /faq page
        const hasFaqPage = pages.some((p)=>p.h2Count > 0 && this.slugOf(p.url).toLowerCase().includes('faq'));
        if (hasFaqPage) {
            return {
                detected: true,
                questionCount: 0,
                questions: [],
                source: 'Crawled /faq page'
            };
        }
        return {
            detected: backlinks.hasBacklinks,
            questionCount: 0,
            questions: [],
            source: 'Crawled pages'
        };
    }
    dedupeStrings(values) {
        const seen = new Set();
        const out = [];
        for (const v of values){
            const key = v.toLowerCase().trim();
            if (!seen.has(key)) {
                seen.add(key);
                out.push(v);
            }
        }
        return out;
    }
    buildPageChecks(titleLength, descriptionLength, h1, canonicalMatch, canonical, hasNoindex, ogTags, hasSchema, faqQuestions) {
        return [
            {
                id: 'title',
                label: 'Page title',
                status: titleLength === 0 ? 'fail' : titleLength >= 30 && titleLength <= 60 ? 'pass' : 'warning',
                value: `${titleLength} chars`,
                recommendation: titleLength === 0 ? 'Add a page title' : titleLength > 60 ? 'Shorten title to â‰¤ 60 chars' : titleLength < 30 ? 'Make title at least 30 chars' : undefined
            },
            {
                id: 'description',
                label: 'Meta description',
                status: descriptionLength === 0 ? 'fail' : descriptionLength >= 120 && descriptionLength <= 160 ? 'pass' : 'warning',
                value: `${descriptionLength} chars`,
                recommendation: descriptionLength === 0 ? 'Add a meta description' : descriptionLength > 160 ? 'Shorten description to â‰¤ 160 chars' : 'Expand description to â‰¥ 120 chars'
            },
            {
                id: 'h1',
                label: 'H1 heading',
                status: h1 ? 'pass' : 'fail',
                value: h1 ? 'Present' : 'Missing',
                recommendation: h1 ? undefined : 'Add an H1 heading'
            },
            {
                id: 'canonical',
                label: 'Canonical URL',
                status: canonicalMatch ? 'pass' : canonical ? 'warning' : 'fail',
                value: canonicalMatch ? 'Self-referencing' : 'Missing',
                recommendation: canonical ? 'Fix canonical to point to this page' : 'Add a canonical tag'
            },
            {
                id: 'noindex',
                label: 'Noindex tag',
                status: hasNoindex ? 'fail' : 'pass',
                value: hasNoindex ? 'Blocked' : 'Not blocked',
                recommendation: hasNoindex ? 'Remove noindex meta tag' : undefined
            },
            {
                id: 'open-graph',
                label: 'Open Graph tags',
                status: ogTags['og:title'] && ogTags['og:description'] ? 'pass' : ogTags['og:title'] ? 'warning' : 'fail',
                value: Object.keys(ogTags).length > 0 ? `${Object.keys(ogTags).length} tags` : 'None',
                recommendation: !ogTags['og:title'] ? 'Add og:title for social sharing' : undefined
            },
            {
                id: 'schema',
                label: 'Schema markup',
                status: hasSchema ? 'pass' : 'warning',
                value: hasSchema ? 'Present' : 'Missing',
                recommendation: hasSchema ? undefined : 'Add JSON-LD structured data'
            },
            {
                id: 'faq',
                label: 'FAQ presence',
                status: faqQuestions.length > 0 ? 'pass' : 'info',
                value: faqQuestions.length > 0 ? `${faqQuestions.length} questions` : 'Not detected'
            }
        ];
    }
    buildPageIssues(titleLength, descriptionLength, h1, hasNoindex, canonicalMatch, canonical, ogTags, hasSchema) {
        const issues = [];
        if (titleLength === 0) {
            issues.push({
                severity: 'high',
                type: 'missing_title',
                title: 'Missing page title',
                description: "This page doesn't have a title tag.",
                recommendation: 'Add a descriptive title tag with primary keywords.'
            });
        }
        if (descriptionLength === 0) {
            issues.push({
                severity: 'medium',
                type: 'missing_meta_description',
                title: 'Missing meta description',
                description: "This page doesn't have a meta description tag.",
                recommendation: 'Add a compelling meta description (120-160 chars).'
            });
        }
        if (!h1) {
            issues.push({
                severity: 'medium',
                type: 'missing_h1',
                title: 'Missing H1 heading',
                description: "This page doesn't have an H1 heading.",
                recommendation: 'Add an H1 heading with your main topic.'
            });
        }
        if (hasNoindex) {
            issues.push({
                severity: 'critical',
                type: 'noindex',
                title: 'Page is noindex',
                description: 'This page is set to noindex and will not appear in search results.',
                recommendation: 'Remove the noindex directive if this page should be indexed.'
            });
        }
        if (!canonicalMatch) {
            issues.push({
                severity: 'low',
                type: 'canonical_issue',
                title: 'Canonical tag issue',
                description: canonical ? "Canonical URL doesn't match this page." : 'No canonical tag found.',
                recommendation: 'Add or fix the canonical tag to prevent duplicate content.'
            });
        }
        if (!ogTags['og:title']) {
            issues.push({
                severity: 'low',
                type: 'missing_og',
                title: 'Missing Open Graph tags',
                description: 'No Open Graph tags found, which affects social sharing.',
                recommendation: 'Add og:title, og:description, and og:image for rich sharing.'
            });
        }
        if (!hasSchema) {
            issues.push({
                severity: 'low',
                type: 'missing_schema',
                title: 'Missing structured data (Schema.org)',
                description: 'No JSON-LD schema markup detected.',
                recommendation: 'Add schema.org markup for rich results.'
            });
        }
        return issues;
    }
    findDuplicates(pages) {
        const titleCounts = new Map();
        const descCounts = new Map();
        for (const p of pages){
            if (p.title) {
                titleCounts.set(p.title, (titleCounts.get(p.title) ?? 0) + 1);
            }
            if (p.description) {
                descCounts.set(p.description, (descCounts.get(p.description) ?? 0) + 1);
            }
        }
        const duplicateTitles = new Map();
        const duplicateDescriptions = new Map();
        for (const [k, v] of titleCounts){
            if (v > 1) duplicateTitles.set(k, v);
        }
        for (const [k, v] of descCounts){
            if (v > 1) duplicateDescriptions.set(k, v);
        }
        return {
            duplicateTitles,
            duplicateDescriptions
        };
    }
    aggregate(pages, hostname, brand, homepage, robots, sitemapUrl, faq, backlinks) {
        const checks = [];
        const issues = [];
        checks.push({
            id: 'sitemap',
            label: 'Sitemap',
            status: sitemapUrl ? 'pass' : 'warning',
            value: sitemapUrl ? 'Found' : 'Not found',
            recommendation: sitemapUrl ? undefined : 'Submit a sitemap.xml to search engines'
        });
        checks.push({
            id: 'robots',
            label: 'robots.txt',
            status: robots.fetched ? robots.allowed ? 'pass' : 'fail' : 'warning',
            value: robots.fetched ? robots.allowed ? 'Allowing indexing' : 'Blocking all' : 'Not found',
            recommendation: robots.fetched ? robots.allowed ? undefined : 'Remove "Disallow: /" from robots.txt' : 'Add a robots.txt file'
        });
        checks.push({
            id: 'internal-links',
            label: 'Internal linking',
            status: pages.length > 1 ? 'pass' : pages.length === 1 ? 'info' : 'fail',
            value: `${pages.length} pages crawled`,
            recommendation: pages.length > 1 ? undefined : 'Link your pages together to help crawling and indexing'
        });
        checks.push({
            id: 'https',
            label: 'HTTPS',
            status: homepage?.status === 200 ? 'pass' : 'warning',
            value: 'Active'
        });
        const { duplicateTitles, duplicateDescriptions } = this.findDuplicates(pages);
        checks.push({
            id: 'duplicate-titles',
            label: 'Duplicate titles',
            status: duplicateTitles.size === 0 ? 'pass' : duplicateTitles.size <= 3 ? 'warning' : 'fail',
            value: duplicateTitles.size > 0 ? `${duplicateTitles.size} duplicates` : 'Unique',
            recommendation: duplicateTitles.size > 0 ? 'Make each page title unique' : undefined
        });
        checks.push({
            id: 'duplicate-descriptions',
            label: 'Duplicate descriptions',
            status: duplicateDescriptions.size === 0 ? 'pass' : duplicateDescriptions.size <= 3 ? 'warning' : 'fail',
            value: duplicateDescriptions.size > 0 ? `${duplicateDescriptions.size} duplicates` : 'Unique',
            recommendation: duplicateDescriptions.size > 0 ? 'Write unique meta descriptions per page' : undefined
        });
        checks.push({
            id: 'backlinks',
            label: 'Backlinks',
            status: backlinks.hasBacklinks ? 'pass' : 'warning',
            value: backlinks.estimatedCount > 0 ? backlinks.estimatedCount.toString() : 'Not found',
            recommendation: backlinks.hasBacklinks ? undefined : 'No backlinks detected â€” build links'
        });
        checks.push({
            id: 'faq',
            label: 'FAQ presence',
            status: faq.detected ? 'pass' : 'info',
            value: faq.detected ? `${faq.questionCount} questions` : 'Not detected'
        });
        if (duplicateTitles.size > 0) {
            issues.push({
                severity: 'medium',
                type: 'duplicate_titles',
                title: 'Duplicate page titles',
                description: `${duplicateTitles.size} pages share the same title, which can cause SEO cannibalisation.`,
                recommendation: 'Give every page a unique, descriptive title.'
            });
        }
        if (duplicateDescriptions.size > 0) {
            issues.push({
                severity: 'medium',
                type: 'duplicate_descriptions',
                title: 'Duplicate meta descriptions',
                description: `${duplicateDescriptions.size} pages share the same meta description.`,
                recommendation: 'Write a unique meta description for each page.'
            });
        }
        if (!robots.allowed) {
            issues.push({
                severity: 'critical',
                type: 'robots_blocks_indexing',
                title: 'robots.txt blocks indexing',
                description: 'robots.txt disallows crawling of the entire site.',
                recommendation: 'Remove the "Disallow: /" rule.'
            });
        }
        if (!sitemapUrl) {
            issues.push({
                severity: 'low',
                type: 'missing_sitemap',
                title: 'Missing sitemap',
                description: 'No sitemap.xml was found for the site.',
                recommendation: 'Create and submit an XML sitemap to Google Search Console.'
            });
        }
        if (!homepage?.titleMatch) {
            issues.push({
                severity: 'info',
                type: 'title_no_brand',
                title: 'Title does not mention brand',
                description: 'The homepage title does not contain the brand name.',
                recommendation: `Include "${brand}" in your page titles.`
            });
        }
        const score = this.calculateAggregateScore(pages, checks, issues, homepage, faq, backlinks);
        const grade = this.computeGrade(score);
        return {
            checks,
            issues,
            score,
            grade
        };
    }
    calculateAggregateScore(pages, checks, issues, homepage, faq, backlinks) {
        const pageScores = pages.length > 0 ? pages.reduce((sum, p)=>sum + p.score, 0) / pages.length : 0;
        const baseScore = pageScores || homepage?.score || 0;
        let score = Math.round(baseScore);
        for (const check of checks){
            if (check.status === 'fail') score -= 7;
            else if (check.status === 'warning') score -= 5;
        }
        for (const issue of issues){
            if (issue.severity === 'critical') score -= 10;
            else if (issue.severity === 'high') score -= 7;
            else if (issue.severity === 'medium') score -= 5;
            else if (issue.severity === 'low') score -= 3;
            else if (issue.severity === 'info') score -= 2;
        }
        if (!backlinks.hasBacklinks) score -= 3;
        if (!faq.detected) score -= 2;
        return Math.max(0, Math.min(100, score));
    }
    async getMetaContent(page, selector) {
        try {
            const meta = await page.$(selector);
            if (!meta) return '';
            return await meta.getAttribute('content') || '';
        } catch  {
            return '';
        }
    }
    async extractOpenGraph(page) {
        const ogTags = {};
        const ogElements = await page.$$('meta[property^="og:"], meta[name^="og:"]').catch(()=>[]);
        for (const el of ogElements){
            const property = await el.getAttribute('property') || await el.getAttribute('name');
            const content = await el.getAttribute('content');
            if (property && content) {
                ogTags[property] = content;
            }
        }
        return ogTags;
    }
    extractSchemaType(html) {
        const match = html.match(/"@type"\s*:\s*"?([A-Za-z]+)"?/);
        return match ? match[1] : null;
    }
    async checkBacklinks(hostname) {
        const cleanHost = hostname.replace(/^www\./, '');
        const searchContext = await this.browserManager.createIsolatedContext();
        const searchPage = await searchContext.newPage();
        try {
            const searchUrl = `https://www.google.com/search?q=site:${encodeURIComponent(cleanHost)}`;
            await searchPage.goto(searchUrl, {
                timeout: BACKLINK_TIMEOUT,
                waitUntil: 'domcontentloaded'
            });
            await searchPage.waitForTimeout(1500);
            let countText = '';
            try {
                countText = await searchPage.$eval('#result-stats', (el)=>el.textContent ?? '').catch(()=>'');
            } catch  {
                countText = '';
            }
            let estimatedCount = 0;
            const match = countText?.match(/([\d,.]+)/);
            if (match) {
                const numStr = match[1].replace(/[,.]/g, '');
                estimatedCount = parseInt(numStr, 10) || 0;
            }
            return {
                hasBacklinks: estimatedCount > 0,
                estimatedCount,
                topBacklinks: [],
                lastChecked: new Date().toISOString()
            };
        } catch (err) {
            this.logger.warn(`Backlink check failed for ${hostname}: ${err.message}`);
            return {
                hasBacklinks: false,
                estimatedCount: 0,
                topBacklinks: [],
                lastChecked: new Date().toISOString()
            };
        } finally{
            await this.browserManager.closeContext(searchContext);
        }
    }
    calculateScore(checks, issues, titleMatch, descriptionMatch) {
        let score = 100;
        for (const check of checks){
            if (check.status === 'fail') score -= 15;
            else if (check.status === 'warning') score -= 8;
        }
        for (const issue of issues){
            if (issue.severity === 'critical') score -= 20;
            else if (issue.severity === 'high') score -= 15;
            else if (issue.severity === 'medium') score -= 10;
            else if (issue.severity === 'low') score -= 5;
        }
        if (!titleMatch) score -= 5;
        if (!descriptionMatch) score -= 5;
        return Math.max(0, Math.min(100, score));
    }
    computeGrade(score) {
        if (score >= 90) return 'A';
        if (score >= 80) return 'B';
        if (score >= 70) return 'C';
        if (score >= 55) return 'D';
        if (score >= 40) return 'E';
        return 'F';
    }
    constructor(browserManager, prisma, keywordSuggestions, pageDiscovery){
        this.browserManager = browserManager;
        this.prisma = prisma;
        this.keywordSuggestions = keywordSuggestions;
        this.pageDiscovery = pageDiscovery;
        this.logger = new _common.Logger(SeoService.name);
        this.seoCache = new Map();
        this.SEO_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
    }
};
SeoService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _browsermanagerservice.BrowserManagerService === "undefined" ? Object : _browsermanagerservice.BrowserManagerService,
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _keywordsuggestionservice.KeywordSuggestionService === "undefined" ? Object : _keywordsuggestionservice.KeywordSuggestionService,
        typeof _pagediscoveryservice.PageDiscoveryService === "undefined" ? Object : _pagediscoveryservice.PageDiscoveryService
    ])
], SeoService);

//# sourceMappingURL=seo.service.js.map