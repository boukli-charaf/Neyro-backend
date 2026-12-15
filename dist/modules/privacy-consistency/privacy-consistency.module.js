"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "PrivacyConsistencyModule", {
    enumerable: true,
    get: function() {
        return PrivacyConsistencyModule;
    }
});
const _common = require("@nestjs/common");
const _privacyconsistencycontroller = require("./controller/privacy-consistency.controller");
const _privacyconsistencyservice = require("./services/privacy-consistency.service");
const _privacyclaimrepository = require("./repositories/privacy-claim.repository");
const _privacyconsistencyfindingrepository = require("./repositories/privacy-consistency-finding.repository");
const _prismamodule = require("../../shared/prisma/prisma.module");
const _scansmodule = require("../scans/scans.module");
const _websitesmodule = require("../websites/websites.module");
const _trackersmodule = require("../trackers/trackers.module");
const _cookiesmodule = require("../cookies/cookies.module");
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
let PrivacyConsistencyModule = class PrivacyConsistencyModule {
};
PrivacyConsistencyModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _prismamodule.PrismaModule,
            _scansmodule.ScansModule,
            _websitesmodule.WebsitesModule,
            _trackersmodule.TrackersModule,
            _cookiesmodule.CookiesModule
        ],
        controllers: [
            _privacyconsistencycontroller.PrivacyConsistencyController
        ],
        providers: [
            _privacyconsistencyservice.PrivacyConsistencyService,
            _privacyclaimrepository.PrivacyClaimRepository,
            _privacyconsistencyfindingrepository.PrivacyConsistencyFindingRepository
        ],
        exports: [
            _privacyconsistencyservice.PrivacyConsistencyService,
            _privacyclaimrepository.PrivacyClaimRepository,
            _privacyconsistencyfindingrepository.PrivacyConsistencyFindingRepository
        ]
    })
], PrivacyConsistencyModule);

//# sourceMappingURL=privacy-consistency.module.js.map