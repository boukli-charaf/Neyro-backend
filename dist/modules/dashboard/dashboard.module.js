"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "DashboardModule", {
    enumerable: true,
    get: function() {
        return DashboardModule;
    }
});
const _common = require("@nestjs/common");
const _scansmodule = require("../scans/scans.module");
const _websitesmodule = require("../websites/websites.module");
const _browserscannermodule = require("../browser-scanner/browser-scanner.module");
const _authmodule = require("../auth/auth.module");
const _progressmodule = require("../progress/progress.module");
const _dashboardcontroller = require("./controller/dashboard.controller");
const _dashboardservice = require("./services/dashboard.service");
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
let DashboardModule = class DashboardModule {
};
DashboardModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _scansmodule.ScansModule,
            _websitesmodule.WebsitesModule,
            _browserscannermodule.BrowserScannerModule,
            _authmodule.AuthModule,
            _progressmodule.ProgressModule
        ],
        controllers: [
            _dashboardcontroller.DashboardController
        ],
        providers: [
            _dashboardservice.DashboardService
        ],
        exports: [
            _dashboardservice.DashboardService
        ]
    })
], DashboardModule);

//# sourceMappingURL=dashboard.module.js.map