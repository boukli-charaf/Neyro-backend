"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "SeoIntelligenceModule", {
    enumerable: true,
    get: function() {
        return SeoIntelligenceModule;
    }
});
const _common = require("@nestjs/common");
const _prismamodule = require("../../shared/prisma/prisma.module");
const _seointelligenceservice = require("./services/seo-intelligence.service");
const _serpnormalizerservice = require("./services/serp-normalizer.service");
const _rankinganalyzerservice = require("./services/ranking-analyzer.service");
const _questionanalyzerservice = require("./services/question-analyzer.service");
const _keywordspecificityservice = require("./services/keyword-specificity.service");
const _crawleewebsearchprovider = require("./research/implementations/crawlee-web-search.provider");
const _crawleekeyworddiscoveryservice = require("./research/implementations/crawlee-keyword-discovery.service");
const _crawleebacklinkdiscoveryservice = require("./research/implementations/crawlee-backlink-discovery.service");
const _crawleedigitalprdiscoveryservice = require("./research/implementations/crawlee-digital-pr-discovery.service");
const _googlesearchconsoleprovider = require("./providers/implementations/google-search-console/google-search-console.provider");
const _seointelligencecontroller = require("./seo-intelligence.controller");
const _config = require("@nestjs/config");
const _authmodule = require("../auth/auth.module");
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
let SeoIntelligenceModule = class SeoIntelligenceModule {
};
SeoIntelligenceModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _prismamodule.PrismaModule,
            _config.ConfigModule,
            _authmodule.AuthModule
        ],
        controllers: [
            _seointelligencecontroller.SeoIntelligenceController
        ],
        providers: [
            _seointelligenceservice.SeoIntelligenceService,
            _serpnormalizerservice.SerpNormalizerService,
            _rankinganalyzerservice.RankingAnalyzerService,
            _questionanalyzerservice.QuestionAnalyzerService,
            _keywordspecificityservice.KeywordSpecificityService,
            _crawleewebsearchprovider.CrawleeWebSearchCrawler,
            _crawleekeyworddiscoveryservice.CrawleeKeywordDiscoveryService,
            _crawleebacklinkdiscoveryservice.CrawleeBacklinkDiscoveryService,
            _crawleedigitalprdiscoveryservice.CrawleeDigitalPrDiscoveryService,
            _googlesearchconsoleprovider.GoogleSearchConsoleProvider
        ],
        exports: [
            _seointelligenceservice.SeoIntelligenceService
        ]
    })
], SeoIntelligenceModule);

//# sourceMappingURL=seo-intelligence.module.js.map