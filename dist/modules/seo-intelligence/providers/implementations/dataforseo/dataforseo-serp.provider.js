"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "DataForSeoSerpProvider", {
    enumerable: true,
    get: function() {
        return DataForSeoSerpProvider;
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
let DataForSeoSerpProvider = class DataForSeoSerpProvider {
    async search(params) {
        if (!this.login || !this.password) {
            return {
                success: false,
                status: 'NOT_CONFIGURED',
                errorMessage: 'DataForSEO credentials are not configured.'
            };
        }
        const { keyword, searchEngine = 'google', location, language = 'en', device = 'desktop' } = params;
        try {
            const task = this.buildTask(keyword, searchEngine, location, language, device);
            const response = await this.post('/serp/google/organic/live/advanced', {
                tasks: [
                    task
                ]
            });
            if (!response.tasks?.[0]?.result?.[0]?.items) {
                return {
                    success: false,
                    status: 'NO_RESULTS',
                    errorMessage: 'No SERP results returned.',
                    providerRequestId: response.tasks?.[0]?.id
                };
            }
            const serpResult = this.normalize(response.tasks[0].result[0], keyword, searchEngine, location, language, device);
            return {
                success: true,
                status: 'SUCCESS',
                data: serpResult,
                providerRequestId: response.tasks[0].id
            };
        } catch (err) {
            this.logger.error(`DataForSEO SERP failed for "${keyword}": ${err.message}`);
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
    buildTask(keyword, searchEngine, location, language, device) {
        const depth = 100;
        const os = device === 'mobile' ? 'android' : 'windows';
        return {
            keyword,
            depth,
            location_name: location || 'United States',
            language_name: language,
            device,
            os,
            se_type: searchEngine === 'google' ? 'google' : searchEngine
        };
    }
    normalize(raw, keyword, searchEngine, location, language, device) {
        const items = raw.items ?? [];
        const organicResults = [];
        const features = [];
        for (const item of items){
            if (item.type === 'organic') {
                organicResults.push({
                    position: item.rank_absolute ?? item.rank_group ?? organicResults.length + 1,
                    rankGroup: item.rank_group,
                    rankAbsolute: item.rank_absolute,
                    title: item.title,
                    url: item.url,
                    domain: this.extractDomain(item.url),
                    snippet: item.description,
                    resultType: item.type,
                    isTargetDomain: false
                });
            } else {
                features.push({
                    featureType: this.normalizeFeatureType(item.type),
                    position: item.rank_group,
                    title: item.title,
                    url: item.url,
                    domain: item.domain || this.extractDomain(item.url)
                });
            }
        }
        return {
            keyword,
            searchEngine,
            location: location ?? null,
            language,
            device,
            searchedAt: new Date(),
            results: organicResults,
            features,
            resultCount: items.length
        };
    }
    extractDomain(url) {
        try {
            return new URL(url).hostname.replace(/^www\./, '');
        } catch  {
            return url;
        }
    }
    normalizeFeatureType(type) {
        const mapping = {
            featured_snippet: 'FEATURED_SNIPPET',
            people_also_ask: 'PEOPLE_ALSO_ASK',
            local_pack: 'LOCAL_PACK',
            knowledge_panel: 'KNOWLEDGE_PANEL',
            image_pack: 'IMAGE_PACK',
            video_pack: 'VIDEO_PACK',
            news_pack: 'NEWS_PACK',
            shopping_pack: 'SHOPPING_PACK',
            top_stories: 'TOP_STORIES',
            recipe_pack: 'RECIPE_PACK',
            sitelinks: 'SITELINKS',
            twitter: 'TWITTER',
            faq: 'FAQ',
            related_searches: 'RELATED_SEARCHES',
            answer_box: 'ANSWER_BOX'
        };
        return mapping[type] || type.toUpperCase();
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
        this.logger = new _common.Logger(DataForSeoSerpProvider.name);
        this.baseUrl = this.configService.get('DATAFORSEO_BASE_URL', 'https://api.dataforseo.com/v3');
        this.login = this.configService.get('DATAFORSEO_LOGIN', '');
        this.password = this.configService.get('DATAFORSEO_PASSWORD', '');
    }
};
DataForSeoSerpProvider = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _config.ConfigService === "undefined" ? Object : _config.ConfigService
    ])
], DataForSeoSerpProvider);

//# sourceMappingURL=dataforseo-serp.provider.js.map