"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CrawleeBacklinkDiscoveryService", {
    enumerable: true,
    get: function() {
        return CrawleeBacklinkDiscoveryService;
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
let CrawleeBacklinkDiscoveryService = class CrawleeBacklinkDiscoveryService {
    async discoverBacklinks(params) {
        const { targetDomain, brandName, location, language = 'en', maxQueries = 10 } = params;
        const discovered = [];
        const seen = new Set();
        const queries = this.generateDiscoveryQueries(targetDomain, brandName, maxQueries);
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
                    if (item.domain === targetDomain) continue;
                    const key = `${item.url}-${targetDomain}`;
                    if (seen.has(key)) continue;
                    seen.add(key);
                    const hasLink = item.snippet?.toLowerCase().includes(targetDomain.toLowerCase()) || item.title?.toLowerCase().includes(targetDomain.toLowerCase());
                    discovered.push({
                        sourceUrl: item.url,
                        sourceDomain: item.domain,
                        targetUrl: `https://${targetDomain}`,
                        targetDomain,
                        anchorText: item.title,
                        followStatus: 'UNKNOWN',
                        discoveryMethod: 'SEARCH_RESULT',
                        verified: false,
                        retrievedAt: new Date()
                    });
                }
            } catch (err) {
                this.logger.warn(`Backlink discovery failed for query "${query}": ${err.message}`);
            }
        }
        return {
            backlinks: discovered,
            status: 'SUCCESS',
            discoveredAt: new Date()
        };
    }
    generateDiscoveryQueries(domain, brand, max) {
        const queries = [
            `"${domain}"`,
            `"${brand}"`,
            `"${domain}" -site:${domain}`,
            `"${brand}" -site:${domain}`
        ];
        if (queries.length < max) {
            queries.push(`"${brand}" article`, `"${brand}" interview`, `"${brand}" news`);
        }
        return queries.slice(0, max);
    }
    constructor(searchCrawler){
        this.searchCrawler = searchCrawler;
        this.name = 'crawlee-backlink-discovery';
        this.logger = new _common.Logger(CrawleeBacklinkDiscoveryService.name);
    }
};
CrawleeBacklinkDiscoveryService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _crawleewebsearchprovider.CrawleeWebSearchCrawler === "undefined" ? Object : _crawleewebsearchprovider.CrawleeWebSearchCrawler
    ])
], CrawleeBacklinkDiscoveryService);

//# sourceMappingURL=crawlee-backlink-discovery.service.js.map