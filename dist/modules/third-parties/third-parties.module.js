"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ThirdPartiesModule", {
    enumerable: true,
    get: function() {
        return ThirdPartiesModule;
    }
});
const _common = require("@nestjs/common");
const _thirdpartiescontroller = require("./controller/third-parties.controller");
const _thirdpartyinventoryservice = require("./services/third-party-inventory.service");
const _thirdpartyobservationrepository = require("./repositories/third-party-observation.repository");
const _prismamodule = require("../../shared/prisma/prisma.module");
const _scansmodule = require("../scans/scans.module");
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
let ThirdPartiesModule = class ThirdPartiesModule {
};
ThirdPartiesModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _prismamodule.PrismaModule,
            _scansmodule.ScansModule,
            _analysismodule.AnalysisModule
        ],
        controllers: [
            _thirdpartiescontroller.ThirdPartiesController
        ],
        providers: [
            _thirdpartyinventoryservice.ThirdPartyInventoryService,
            _thirdpartyobservationrepository.ThirdPartyObservationRepository
        ],
        exports: [
            _thirdpartyinventoryservice.ThirdPartyInventoryService,
            _thirdpartyobservationrepository.ThirdPartyObservationRepository
        ]
    })
], ThirdPartiesModule);

//# sourceMappingURL=third-parties.module.js.map