"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "LegalPagesModule", {
    enumerable: true,
    get: function() {
        return LegalPagesModule;
    }
});
const _common = require("@nestjs/common");
const _legalpagescontroller = require("./controller/legal-pages.controller");
const _legalpagediscoveryservice = require("./services/legal-page-discovery.service");
const _legalpagerepository = require("./repositories/legal-page.repository");
const _prismamodule = require("../../shared/prisma/prisma.module");
const _scansmodule = require("../scans/scans.module");
const _websitesmodule = require("../websites/websites.module");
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
let LegalPagesModule = class LegalPagesModule {
};
LegalPagesModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _prismamodule.PrismaModule,
            _scansmodule.ScansModule,
            _websitesmodule.WebsitesModule
        ],
        controllers: [
            _legalpagescontroller.LegalPagesController
        ],
        providers: [
            _legalpagediscoveryservice.LegalPageDiscoveryService,
            _legalpagerepository.LegalPageRepository
        ],
        exports: [
            _legalpagediscoveryservice.LegalPageDiscoveryService,
            _legalpagerepository.LegalPageRepository
        ]
    })
], LegalPagesModule);

//# sourceMappingURL=legal-pages.module.js.map