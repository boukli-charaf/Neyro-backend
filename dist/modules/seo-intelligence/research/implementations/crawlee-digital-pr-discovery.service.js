"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CrawleeDigitalPrDiscoveryService", {
    enumerable: true,
    get: function() {
        return CrawleeDigitalPrDiscoveryService;
    }
});
const _common = require("@nestjs/common");
const _crawleewebsearchprovider = require("./crawlee-web-search.provider");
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
let CrawleeDigitalPrDiscoveryService = class CrawleeDigitalPrDiscoveryService {
    async discoverSignals(params) {
        const { brandName, domain, location, language = 'en', maxQueries = 10 } = params;
        const signals = [];
        const seen = new Set();
        const queries = this.generateDiscoveryQueries(brandName, domain, maxQueries);
        for (const query of queries){
            try {
                const result = await this.searchCrawler.search({
                    query,
                    location,
                    language,
                    maxResults: 10
                });
                if (result.status !== 'SUCCESS') {
                    continue;
                }
                for (const item of result.results){
                    if (item.domain === domain) continue;
                    const key = item.url;
                    if (seen.has(key)) continue;
                    seen.add(key);
                    const sourceType = this.classifySourceType(item.domain, item.resultType);
                    const signalType = this.classifySignalType(item, domain, brandName);
                    signals.push({
                        brandId: domain,
                        sourceUrl: item.url,
                        sourceDomain: item.domain,
                        sourceType,
                        signalType,
                        targetUrl: item.snippet?.toLowerCase().includes(domain.toLowerCase()) ? `https://${domain}` : undefined,
                        anchorText: item.title,
                        verified: false,
                        confidence: 0.5,
                        discoveredAt: new Date(),
                        evidence: {
                            query,
                            snippet: item.snippet,
                            title: item.title
                        }
                    });
                }
            } catch (err) {
                this.logger.warn(`Digital PR discovery failed for query "${query}": ${err.message}`);
            }
        }
        return {
            signals,
            status: 'SUCCESS',
            discoveredAt: new Date()
        };
    }
    generateDiscoveryQueries(brand, domain, max) {
        const queries = [
            `"${brand}"`,
            `"${brand}" Algeria`,
            `"${brand}" article`,
            `"${brand}" interview`,
            `"${brand}" partnership`,
            `"${brand}" collaboration`,
            `site:linkedin.com "${brand}"`,
            `site:youtube.com "${brand}"`
        ];
        return queries.slice(0, max);
    }
    classifySourceType(domain, resultType) {
        if (domain.includes('news') || domain.includes('press')) return 'NEWS';
        if (domain.includes('blog')) return 'BLOG';
        if (domain.includes('forum')) return 'FORUM';
        if (domain.includes('linkedin') || domain.includes('youtube') || domain.includes('instagram')) return 'SOCIAL';
        return 'EDITORIAL';
    }
    classifySignalType(item, domain, brand) {
        const text = `${item.title || ''} ${item.snippet || ''}`.toLowerCase();
        const hasLink = text.includes(domain.toLowerCase());
        const hasMention = text.includes(brand.toLowerCase());
        if (!hasMention) return 'UNLINKED_MENTION';
        if (hasLink) return 'LINKED_MENTION';
        return 'UNLINKED_MENTION';
    }
    constructor(searchCrawler){
        this.searchCrawler = searchCrawler;
        this.name = 'crawlee-digital-pr-discovery';
        this.logger = new _common.Logger(CrawleeDigitalPrDiscoveryService.name);
    }
};
CrawleeDigitalPrDiscoveryService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _crawleewebsearchprovider.CrawleeWebSearchCrawler === "undefined" ? Object : _crawleewebsearchprovider.CrawleeWebSearchCrawler
    ])
], CrawleeDigitalPrDiscoveryService);

//# sourceMappingURL=crawlee-digital-pr-discovery.service.js.map