"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CrawleeKeywordDiscoveryService", {
    enumerable: true,
    get: function() {
        return CrawleeKeywordDiscoveryService;
    }
});
const _common = require("@nestjs/common");
const _crawleewebsearchprovider = require("./crawlee-web-search.provider");
const _keywordspecificityservice = require("../../services/keyword-specificity.service");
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
let CrawleeKeywordDiscoveryService = class CrawleeKeywordDiscoveryService {
    async discoverKeywords(params) {
        const { seedKeywords, location, language = 'en', websiteTopics = [] } = params;
        const discovered = [];
        const seen = new Set();
        const addKeyword = (keyword, source, sourceQuery, sourceUrl)=>{
            const normalized = keyword.toLowerCase().trim();
            if (!normalized || seen.has(normalized)) return;
            seen.add(normalized);
            discovered.push({
                keyword: keyword.trim(),
                source,
                sourceUrl,
                sourceQuery,
                location,
                language,
                intent: this.classifyIntent(keyword),
                confidence: 0.6,
                retrievedAt: new Date(),
                ...this.specificityService.compute(keyword.trim(), language)
            });
        };
        for (const seed of seedKeywords){
            try {
                const result = await this.searchCrawler.search({
                    query: seed,
                    location,
                    language,
                    maxResults: 10
                });
                if (result.status === 'SUCCESS') {
                    for (const item of result.results){
                        addKeyword(item.title, 'SERP_RESULT', seed, item.url);
                        if (item.snippet) {
                            this.extractTermsFromText(item.snippet, seed).forEach((term)=>addKeyword(term, 'SERP_RESULT', seed, item.url));
                        }
                    }
                    for (const feature of result.features){
                        if (feature.featureType === 'PEOPLE_ALSO_ASK' && feature.title) {
                            addKeyword(feature.title, 'PAA', seed, feature.url);
                        }
                    }
                }
            } catch (err) {
                this.logger.warn(`Keyword discovery failed for seed "${seed}": ${err.message}`);
            }
        }
        for (const topic of websiteTopics){
            const variations = this.generateTopicVariations(topic);
            for (const variation of variations){
                addKeyword(variation, 'DERIVED', topic);
            }
        }
        return {
            keywords: discovered.slice(0, 100),
            status: 'SUCCESS',
            discoveredAt: new Date()
        };
    }
    extractTermsFromText(text, seed) {
        const terms = [];
        const words = text.split(/[\s,.;:!?]+/);
        const seedWords = seed.toLowerCase().split(/\s+/);
        for(let i = 0; i < words.length - 1; i++){
            const bigram = `${words[i]} ${words[i + 1]}`.toLowerCase();
            if (bigram.length > 5 && !seedWords.every((w)=>bigram.includes(w))) {
                terms.push(bigram);
            }
        }
        return terms.slice(0, 10);
    }
    generateTopicVariations(topic) {
        const variations = [
            topic,
            `best ${topic}`,
            `${topic} services`,
            `${topic} near me`,
            `${topic} pricing`,
            `how to ${topic}`,
            `what is ${topic}`
        ];
        return variations;
    }
    classifyIntent(keyword) {
        const lower = keyword.toLowerCase();
        if (lower.startsWith('what is') || lower.startsWith('how to') || lower.startsWith('why ')) return 'INFORMATIONAL';
        if (lower.includes('near me') || lower.includes(' in ') || lower.includes(' prix ')) return 'LOCAL';
        if (lower.includes('buy') || lower.includes('price') || lower.includes('cost') || lower.includes('book')) return 'TRANSACTIONAL';
        if (lower.includes('best') || lower.includes('top') || lower.includes('review')) return 'COMMERCIAL';
        return 'UNKNOWN';
    }
    constructor(searchCrawler, specificityService){
        this.searchCrawler = searchCrawler;
        this.specificityService = specificityService;
        this.name = 'crawlee-keyword-discovery';
        this.logger = new _common.Logger(CrawleeKeywordDiscoveryService.name);
    }
};
CrawleeKeywordDiscoveryService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _crawleewebsearchprovider.CrawleeWebSearchCrawler === "undefined" ? Object : _crawleewebsearchprovider.CrawleeWebSearchCrawler,
        typeof _keywordspecificityservice.KeywordSpecificityService === "undefined" ? Object : _keywordspecificityservice.KeywordSpecificityService
    ])
], CrawleeKeywordDiscoveryService);

//# sourceMappingURL=crawlee-keyword-discovery.service.js.map