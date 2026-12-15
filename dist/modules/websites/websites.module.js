"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "WebsitesModule", {
    enumerable: true,
    get: function() {
        return WebsitesModule;
    }
});
const _common = require("@nestjs/common");
const _websitescontroller = require("./controller/websites.controller");
const _websiteservice = require("./services/website.service");
const _websiterepository = require("./repositories/website.repository");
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
let WebsitesModule = class WebsitesModule {
};
WebsitesModule = _ts_decorate([
    (0, _common.Module)({
        providers: [
            _websiterepository.WebsiteRepository,
            _websiteservice.WebsiteService
        ],
        controllers: [
            _websitescontroller.WebsitesController
        ],
        exports: [
            _websiteservice.WebsiteService,
            _websiterepository.WebsiteRepository
        ]
    })
], WebsitesModule);

//# sourceMappingURL=websites.module.js.map