"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CrawleeWebSearchCrawler", {
    enumerable: true,
    get: function() {
        return CrawleeWebSearchCrawler;
    }
});
const _common = require("@nestjs/common");
const _crawlee = require("crawlee");
const _cheerio = /*#__PURE__*/ _interop_require_wildcard(require("cheerio"));
function _getRequireWildcardCache(nodeInterop) {
    if (typeof WeakMap !== "function") return null;
    var cacheBabelInterop = new WeakMap();
    var cacheNodeInterop = new WeakMap();
    return (_getRequireWildcardCache = function(nodeInterop) {
        return nodeInterop ? cacheNodeInterop : cacheBabelInterop;
    })(nodeInterop);
}
function _interop_require_wildcard(obj, nodeInterop) {
    if (!nodeInterop && obj && obj.__esModule) return obj;
    if (obj === null || typeof obj !== "object" && typeof obj !== "function") return {
        default: obj
    };
    var cache = _getRequireWildcardCache(nodeInterop);
    if (cache && cache.has(obj)) return cache.get(obj);
    var newObj = {
        __proto__: null
    };
    var hasPropertyDescriptor = Object.defineProperty && Object.getOwnPropertyDescriptor;
    for(var key in obj){
        if (key !== "default" && Object.prototype.hasOwnProperty.call(obj, key)) {
            var desc = hasPropertyDescriptor ? Object.getOwnPropertyDescriptor(obj, key) : null;
            if (desc && (desc.get || desc.set)) Object.defineProperty(newObj, key, desc);
            else newObj[key] = obj[key];
        }
    }
    newObj.default = obj;
    if (cache) cache.set(obj, newObj);
    return newObj;
}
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
let CrawleeWebSearchCrawler = class CrawleeWebSearchCrawler {
    async search(params) {
        const { query, location, language = 'en', device = 'desktop', maxResults } = params;
        const retrievedAt = new Date();
        const limit = Math.min(maxResults ?? this.maxResults, this.maxResults);
        try {
            await this.throttle();
            const response = await this.httpClient.sendRequest({
                url: this.buildUrl(query, location),
                method: 'GET',
                headers: {
                    'user-agent': this.userAgent(device)
                }
            });
            const body = (response.body ?? '').toString();
            if (response.statusCode === 202 || body.includes('anomaly')) {
                await this.throttle();
                const retry = await this.httpClient.sendRequest({
                    url: this.buildUrl(query, location),
                    method: 'GET',
                    headers: {
                        'user-agent': this.userAgent(device)
                    }
                });
                const retryBody = (retry.body ?? '').toString();
                if (retry.statusCode === 202 || retryBody.includes('anomaly')) {
                    return this.buildResult(query, location, language, device, retrievedAt, [], [], 'BLOCKED', 'Search engine returned an anomaly challenge.');
                }
                return this.parseAndBuild(query, location, language, device, retrievedAt, retryBody, limit);
            }
            return this.parseAndBuild(query, location, language, device, retrievedAt, body, limit);
        } catch (err) {
            this.logger.error(`Web search failed for "${query}": ${err.message}`);
            return this.buildResult(query, location, language, device, retrievedAt, [], [], 'NETWORK_ERROR', err.message);
        }
    }
    async checkAvailability() {
        return true;
    }
    async parseAndBuild(query, location, language, device, retrievedAt, body, limit) {
        const { results, features } = this.parse(body, limit);
        return this.buildResult(query, location, language, device, retrievedAt, results, features, results.length ? 'SUCCESS' : 'NO_RESULTS');
    }
    parse(body, limit) {
        const $ = _cheerio.load(body);
        const results = [];
        const features = [];
        $('.result').each((_, el)=>{
            if (results.length >= limit) return false;
            const anchor = $(el).find('.result__a');
            const title = anchor.text().trim();
            const href = anchor.attr('href') ?? '';
            const snippet = $(el).find('.result__snippet').text().trim();
            const url = this.extractUrl(href);
            if (!title || !url) return;
            let domain = '';
            try {
                domain = new URL(url).hostname.replace(/^www\./, '');
            } catch  {
                return;
            }
            results.push({
                position: results.length + 1,
                title,
                url,
                domain,
                snippet,
                resultType: 'organic',
                isTargetDomain: false
            });
        });
        return {
            results,
            features
        };
    }
    extractUrl(href) {
        try {
            if (href.includes('uddg=')) {
                const uddg = new URL(href, 'https://duckduckgo.com').searchParams.get('uddg');
                return uddg ?? null;
            }
            if (href.startsWith('//')) return `https:${href}`;
            if (href.startsWith('http')) return href;
            return null;
        } catch  {
            return null;
        }
    }
    buildUrl(query, location) {
        const params = new URLSearchParams({
            q: query
        });
        const region = this.mapRegion(location);
        if (region) params.set('kl', region);
        return `https://html.duckduckgo.com/html/?${params.toString()}`;
    }
    mapRegion(location) {
        if (!location) return undefined;
        const normalized = location.toLowerCase();
        if (normalized.includes('alger')) return 'dz-dz';
        if (normalized.includes('france') || normalized.includes('french')) return 'fr-fr';
        if (normalized.includes('canada')) return 'ca-en';
        if (normalized.includes('united kingdom') || normalized.includes('uk')) return 'uk-en';
        if (normalized.includes('germany')) return 'de-de';
        if (normalized.includes('spain')) return 'es-es';
        return undefined;
    }
    userAgent(device) {
        if (device === 'mobile') {
            return 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
        }
        return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
    }
    async throttle() {
        const now = Date.now();
        const elapsed = now - this.lastRequestAt;
        if (elapsed < this.minIntervalMs) {
            await new Promise((resolve)=>setTimeout(resolve, this.minIntervalMs - elapsed));
        }
        this.lastRequestAt = Date.now();
    }
    buildResult(query, location, language, device, retrievedAt, results, features, status, errorMessage) {
        return {
            query,
            engine: 'duckduckgo',
            location,
            language,
            device,
            retrievedAt,
            results,
            features,
            status,
            errorMessage
        };
    }
    constructor(){
        this.name = 'crawlee-web-search';
        this.status = 'configured';
        this.logger = new _common.Logger(CrawleeWebSearchCrawler.name);
        this.lastRequestAt = 0;
        this.minIntervalMs = 1500;
        this.httpClient = new _crawlee.GotScrapingHttpClient();
        this.maxResults = 20;
    }
};
CrawleeWebSearchCrawler = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [])
], CrawleeWebSearchCrawler);

//# sourceMappingURL=crawlee-web-search.provider.js.map