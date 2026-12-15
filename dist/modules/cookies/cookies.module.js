"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CookiesModule", {
    enumerable: true,
    get: function() {
        return CookiesModule;
    }
});
const _common = require("@nestjs/common");
const _cookierepository = require("./repositories/cookie.repository");
const _cookieclassifierservice = require("./services/cookie-classifier.service");
const _cookieservice = require("./services/cookie.service");
const _cookiecontroller = require("./controller/cookie.controller");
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
let CookiesModule = class CookiesModule {
};
CookiesModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            (0, _common.forwardRef)(()=>_scansmodule.ScansModule)
        ],
        providers: [
            _cookierepository.CookieRepository,
            _cookieclassifierservice.CookieClassifierService,
            _cookieservice.CookieService
        ],
        controllers: [
            _cookiecontroller.CookieController
        ],
        exports: [
            _cookierepository.CookieRepository,
            _cookieclassifierservice.CookieClassifierService,
            _cookieservice.CookieService
        ]
    })
], CookiesModule);

//# sourceMappingURL=cookies.module.js.map