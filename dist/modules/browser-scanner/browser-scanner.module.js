"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "BrowserScannerModule", {
    enumerable: true,
    get: function() {
        return BrowserScannerModule;
    }
});
const _common = require("@nestjs/common");
const _playwrightbrowserobserver = require("./infrastructure/playwright/observers/playwright-browser-observer");
const _browsermanagerservice = require("./infrastructure/playwright/services/browser-manager.service");
const _scanqueueservice = require("./infrastructure/playwright/services/scan-queue.service");
const _targetvalidatorservice = require("./infrastructure/playwright/services/target-validator.service");
const _browserscannerinterface = require("./interfaces/browser-scanner.interface");
const _scansmodule = require("../scans/scans.module");
const _analysismodule = require("../analysis/analysis.module");
const _trustmodule = require("../trust/trust.module");
const _monitoringmodule = require("../monitoring/monitoring.module");
const _progressmodule = require("../progress/progress.module");
const _browserscanpipelineservice = require("./infrastructure/playwright/services/browser-scan-pipeline.service");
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
let BrowserScannerModule = class BrowserScannerModule {
};
BrowserScannerModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            (0, _common.forwardRef)(()=>_scansmodule.ScansModule),
            _analysismodule.AnalysisModule,
            _trustmodule.TrustModule,
            (0, _common.forwardRef)(()=>_monitoringmodule.MonitoringModule),
            _progressmodule.ProgressModule
        ],
        providers: [
            _browsermanagerservice.BrowserManagerService,
            _targetvalidatorservice.TargetValidatorService,
            {
                provide: _browserscannerinterface.BROWSER_SCANNER,
                useClass: _playwrightbrowserobserver.PlaywrightBrowserScanner
            },
            _scanqueueservice.ScanQueueService,
            _browserscanpipelineservice.BrowserScanPipelineService,
            {
                provide: _scanqueueservice.AnalysisPipelineService,
                useExisting: _browserscanpipelineservice.BrowserScanPipelineService
            }
        ],
        exports: [
            _browsermanagerservice.BrowserManagerService,
            _browserscannerinterface.BROWSER_SCANNER,
            _scanqueueservice.ScanQueueService,
            _browserscanpipelineservice.BrowserScanPipelineService,
            _scanqueueservice.AnalysisPipelineService
        ]
    })
], BrowserScannerModule);

//# sourceMappingURL=browser-scanner.module.js.map