"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ScansModule", {
    enumerable: true,
    get: function() {
        return ScansModule;
    }
});
const _common = require("@nestjs/common");
const _scancontroller = require("./controller/scan.controller");
const _scaneventsrepository = require("./events/repositories/scan-events.repository");
const _scanrepository = require("./repositories/scan.repository");
const _scanservice = require("./services/scan.service");
const _scanreadservice = require("./services/scan-read.service");
const _websitesmodule = require("../websites/websites.module");
const _analysismodule = require("../analysis/analysis.module");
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
let ScansModule = class ScansModule {
};
ScansModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _websitesmodule.WebsitesModule,
            (0, _common.forwardRef)(()=>_analysismodule.AnalysisModule)
        ],
        controllers: [
            _scancontroller.ScanController
        ],
        providers: [
            _scanservice.ScanService,
            _scanrepository.ScanRepository,
            _scaneventsrepository.ScanEventRepository,
            _scanreadservice.ScanReadService
        ],
        exports: [
            _scanservice.ScanService,
            _scanrepository.ScanRepository,
            _scaneventsrepository.ScanEventRepository,
            _scanreadservice.ScanReadService
        ]
    })
], ScansModule);

//# sourceMappingURL=scans.module.js.map