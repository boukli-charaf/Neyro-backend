"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TrustModule", {
    enumerable: true,
    get: function() {
        return TrustModule;
    }
});
const _common = require("@nestjs/common");
const _businesslegitimacyservice = require("./services/business-legitimacy.service");
const _trustcontroller = require("./trust.controller");
const _scansmodule = require("../scans/scans.module");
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
let TrustModule = class TrustModule {
};
TrustModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _scansmodule.ScansModule
        ],
        controllers: [
            _trustcontroller.TrustController
        ],
        providers: [
            _businesslegitimacyservice.BusinessLegitimacyService
        ],
        exports: [
            _businesslegitimacyservice.BusinessLegitimacyService
        ]
    })
], TrustModule);

//# sourceMappingURL=trust.module.js.map