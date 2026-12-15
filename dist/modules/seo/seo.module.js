"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "SeoModule", {
    enumerable: true,
    get: function() {
        return SeoModule;
    }
});
const _common = require("@nestjs/common");
const _seocontroller = require("./seo.controller");
const _seoservice = require("./seo.service");
const _enhancedseocontroller = require("./enhanced-seo.controller");
const _keywordsuggestionservice = require("./services/keyword-suggestion.service");
const _enhancedkeywordsuggestionservice = require("./services/enhanced-keyword-suggestion.service");
const _pagediscoveryservice = require("./services/page-discovery.service");
const _seoscanjobservice = require("./seo-scan-job.service");
const _keywordsuggestioncontroller = require("./keyword-suggestion.controller");
const _llmclient = require("../../shared/llm/llm-client");
const _openrouterclient = require("../../shared/llm/openrouter.client");
const _enhancedopenrouterclient = require("../../shared/llm/enhanced-openrouter.client");
const _browserscannermodule = require("../browser-scanner/browser-scanner.module");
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
let SeoModule = class SeoModule {
};
SeoModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _browserscannermodule.BrowserScannerModule
        ],
        controllers: [
            _seocontroller.SeoController,
            _keywordsuggestioncontroller.KeywordSuggestionController,
            _enhancedseocontroller.EnhancedSeoController
        ],
        providers: [
            _seoservice.SeoService,
            {
                provide: 'KeywordSource',
                useClass: _keywordsuggestionservice.GoogleAutocompleteSource
            },
            {
                provide: _llmclient.LLM_CLIENT,
                useClass: _openrouterclient.OpenRouterLlmClient
            },
            {
                provide: _enhancedopenrouterclient.ENHANCED_LLM_CLIENT,
                useClass: _enhancedopenrouterclient.EnhancedOpenRouterLlmClient
            },
            _keywordsuggestionservice.KeywordSuggestionService,
            _enhancedkeywordsuggestionservice.EnhancedKeywordSuggestionService,
            _pagediscoveryservice.PageDiscoveryService,
            _seoscanjobservice.SeoScanJobService
        ],
        exports: [
            _seoservice.SeoService,
            _seoscanjobservice.SeoScanJobService
        ]
    })
], SeoModule);

//# sourceMappingURL=seo.module.js.map