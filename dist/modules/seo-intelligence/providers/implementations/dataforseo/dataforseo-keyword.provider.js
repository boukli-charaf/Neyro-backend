"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "DataForSeoKeywordProvider", {
    enumerable: true,
    get: function() {
        return DataForSeoKeywordProvider;
    }
});
const _common = require("@nestjs/common");
const _config = require("@nestjs/config");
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
let DataForSeoKeywordProvider = class DataForSeoKeywordProvider {
    async generateIdeas(params) {
        if (!this.login || !this.password) {
            return {
                success: false,
                status: 'NOT_CONFIGURED',
                errorMessage: 'DataForSEO credentials are not configured.'
            };
        }
        const { seedKeywords, seedUrl, keywordUrlSeed, location = 'United States', language = 'en', limit = 100 } = params;
        try {
            const tasks = [];
            if (seedKeywords && seedKeywords.length > 0) {
                for (const seed of seedKeywords.slice(0, 5)){
                    tasks.push(this.buildKeywordTask(seed, location, language, limit));
                }
            }
            if (seedUrl) {
                tasks.push(this.buildUrlTask(seedUrl, location, language, limit));
            }
            if (keywordUrlSeed) {
                tasks.push(this.buildKeywordUrlTask(keywordUrlSeed.keyword, keywordUrlSeed.url, location, language, limit));
            }
            if (tasks.length === 0) {
                return {
                    success: false,
                    status: 'INVALID_REQUEST',
                    errorMessage: 'No seed keywords or URLs provided.'
                };
            }
            const response = await this.post('/keywords_data/google/keyword_ideas/live', {
                tasks
            });
            const results = this.normalize(response, location, language);
            return {
                success: true,
                status: 'SUCCESS',
                ideas: results
            };
        } catch (err) {
            this.logger.error(`DataForSEO keyword ideas failed: ${err.message}`);
            return {
                success: false,
                status: 'PROVIDER_UNAVAILABLE',
                errorMessage: err.message
            };
        }
    }
    async checkConfiguration() {
        return Boolean(this.login && this.password);
    }
    buildKeywordTask(keyword, location, language, limit) {
        return {
            keyword,
            location_name: location,
            language_name: language,
            limit,
            filters: []
        };
    }
    buildUrlTask(url, location, language, limit) {
        return {
            url,
            location_name: location,
            language_name: language,
            limit,
            filters: []
        };
    }
    buildKeywordUrlTask(keyword, url, location, language, limit) {
        return {
            keyword,
            url,
            location_name: location,
            language_name: language,
            limit,
            filters: []
        };
    }
    normalize(response, location, language) {
        const tasks = response.tasks ?? [];
        const ideas = [];
        const seen = new Set();
        for (const task of tasks){
            for (const result of task.result ?? []){
                for (const item of result.items ?? []){
                    const keywordText = item.keyword;
                    if (!keywordText || seen.has(keywordText.toLowerCase())) continue;
                    seen.add(keywordText.toLowerCase());
                    ideas.push({
                        keyword: keywordText,
                        avgMonthlySearches: item.keyword_info?.search_volume ?? item.search_volume,
                        competition: item.keyword_info?.competition,
                        competitionIndex: item.keyword_info?.competition_index,
                        location,
                        language,
                        provider: 'DataForSEO',
                        retrievedAt: new Date()
                    });
                }
            }
        }
        return ideas;
    }
    async post(path, body) {
        const url = `${this.baseUrl}${path}`;
        const auth = Buffer.from(`${this.login}:${this.password}`).toString('base64');
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                Authorization: `Basic ${auth}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });
        if (!response.ok) {
            const text = await response.text();
            throw new Error(`DataForSEO API error ${response.status}: ${text}`);
        }
        return response.json();
    }
    constructor(configService){
        this.configService = configService;
        this.name = 'DataForSEO';
        this.status = 'configured';
        this.logger = new _common.Logger(DataForSeoKeywordProvider.name);
        this.baseUrl = this.configService.get('DATAFORSEO_BASE_URL', 'https://api.dataforseo.com/v3');
        this.login = this.configService.get('DATAFORSEO_LOGIN', '');
        this.password = this.configService.get('DATAFORSEO_PASSWORD', '');
    }
};
DataForSeoKeywordProvider = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _config.ConfigService === "undefined" ? Object : _config.ConfigService
    ])
], DataForSeoKeywordProvider);

//# sourceMappingURL=dataforseo-keyword.provider.js.map