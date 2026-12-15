"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "AnalysisModule", {
    enumerable: true,
    get: function() {
        return AnalysisModule;
    }
});
const _common = require("@nestjs/common");
const _cookiesmodule = require("../cookies/cookies.module");
const _trackersmodule = require("../trackers/trackers.module");
const _scansmodule = require("../scans/scans.module");
const _scananalysisservice = require("./services/scan-analysis.service");
const _consentservice = require("./services/consent.service");
const _findingservice = require("./services/finding.service");
const _scoringservice = require("./services/scoring.service");
const _compositescoringservice = require("./services/composite-scoring.service");
const _evidenceevaluationservice = require("./services/evidence-evaluation.service");
const _legacyfindingadapterservice = require("./services/legacy-finding-adapter.service");
const _trackerclassifierservice = require("../trackers/services/tracker-classifier.service");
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
let AnalysisModule = class AnalysisModule {
};
AnalysisModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            (0, _common.forwardRef)(()=>_cookiesmodule.CookiesModule),
            (0, _common.forwardRef)(()=>_trackersmodule.TrackersModule),
            (0, _common.forwardRef)(()=>_scansmodule.ScansModule)
        ],
        providers: [
            _scananalysisservice.ScanAnalysisService,
            _consentservice.ConsentService,
            _findingservice.FindingService,
            _scoringservice.ScoringService,
            _compositescoringservice.CompositeScoringService,
            _evidenceevaluationservice.EvidenceEvaluationService,
            _legacyfindingadapterservice.LegacyFindingAdapterService,
            _trackerclassifierservice.TrackerClassifierService
        ],
        exports: [
            _scananalysisservice.ScanAnalysisService,
            _compositescoringservice.CompositeScoringService,
            _evidenceevaluationservice.EvidenceEvaluationService,
            _legacyfindingadapterservice.LegacyFindingAdapterService
        ]
    })
], AnalysisModule);

//# sourceMappingURL=analysis.module.js.map