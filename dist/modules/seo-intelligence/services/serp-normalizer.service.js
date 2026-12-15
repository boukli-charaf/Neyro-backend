"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "SerpNormalizerService", {
    enumerable: true,
    get: function() {
        return SerpNormalizerService;
    }
});
const _common = require("@nestjs/common");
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
let SerpNormalizerService = class SerpNormalizerService {
    normalize(rawProviderData, params) {
        const { keyword, searchEngine, location, language, device } = params;
        const items = rawProviderData?.items ?? rawProviderData?.result?.[0]?.items ?? [];
        const organicResults = [];
        const features = [];
        for (const item of items){
            const type = (item.type ?? '').toLowerCase();
            if (type === 'organic' || type === '') {
                const url = item.url || item.link;
                organicResults.push({
                    position: item.rank_absolute ?? item.rank_group ?? organicResults.length + 1,
                    rankGroup: item.rank_group,
                    rankAbsolute: item.rank_absolute,
                    title: item.title,
                    url,
                    domain: this.extractDomain(url),
                    snippet: item.description ?? item.snippet,
                    resultType: item.type,
                    isTargetDomain: false
                });
            } else {
                features.push({
                    featureType: this.mapFeatureType(type),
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
    markTargetDomain(serp, targetDomain) {
        const cleanTarget = targetDomain.replace(/^www\./, '').toLowerCase();
        const updatedResults = serp.results.map((r)=>({
                ...r,
                isTargetDomain: this.isSameDomain(r.domain, cleanTarget)
            }));
        return {
            ...serp,
            results: updatedResults
        };
    }
    findTargetRanking(serp, targetDomain) {
        const cleanTarget = targetDomain.replace(/^www\./, '').toLowerCase();
        for (const result of serp.results){
            if (this.isSameDomain(result.domain, cleanTarget)) {
                return {
                    position: result.position,
                    url: result.url,
                    found: true
                };
            }
        }
        return {
            position: 0,
            found: false
        };
    }
    extractDomain(url) {
        try {
            return new URL(url).hostname.replace(/^www\./, '');
        } catch  {
            return url;
        }
    }
    isSameDomain(observed, target) {
        const cleanObserved = observed.replace(/^www\./, '').toLowerCase();
        return cleanObserved === target || cleanObserved.endsWith(`.${target}`);
    }
    mapFeatureType(type) {
        const map = {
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
            faq: 'FAQ',
            related_searches: 'RELATED_SEARCHES',
            answer_box: 'ANSWER_BOX'
        };
        return map[type] || type.toUpperCase();
    }
    constructor(){
        this.logger = new _common.Logger(SerpNormalizerService.name);
    }
};
SerpNormalizerService = _ts_decorate([
    (0, _common.Injectable)()
], SerpNormalizerService);

//# sourceMappingURL=serp-normalizer.service.js.map