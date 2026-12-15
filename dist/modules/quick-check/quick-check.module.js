"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "QuickCheckModule", {
    enumerable: true,
    get: function() {
        return QuickCheckModule;
    }
});
const _common = require("@nestjs/common");
const _browserscannermodule = require("../browser-scanner/browser-scanner.module");
const _websitesmodule = require("../websites/websites.module");
const _scansmodule = require("../scans/scans.module");
const _trustmodule = require("../trust/trust.module");
const _seomodule = require("../seo/seo.module");
const _progressmodule = require("../progress/progress.module");
const _quickcheckcontroller = require("./quick-check.controller");
const _checkscontroller = require("./checks.controller");
const _quickcheckservice = require("./services/quick-check.service");
const _checkrunservice = require("./services/check-run.service");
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
let QuickCheckModule = class QuickCheckModule {
};
QuickCheckModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _browserscannermodule.BrowserScannerModule,
            _websitesmodule.WebsitesModule,
            _scansmodule.ScansModule,
            _trustmodule.TrustModule,
            _seomodule.SeoModule,
            _progressmodule.ProgressModule
        ],
        controllers: [
            _quickcheckcontroller.QuickCheckController,
            _checkscontroller.ChecksController
        ],
        providers: [
            _quickcheckservice.QuickCheckService,
            _checkrunservice.CheckRunService
        ]
    })
], QuickCheckModule);

//# sourceMappingURL=quick-check.module.js.map