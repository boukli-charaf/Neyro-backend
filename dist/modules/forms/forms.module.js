"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "FormsModule", {
    enumerable: true,
    get: function() {
        return FormsModule;
    }
});
const _common = require("@nestjs/common");
const _formscontroller = require("./controller/forms.controller");
const _formanalysisservice = require("./services/form-analysis.service");
const _formobservationrepository = require("./repositories/form-observation.repository");
const _prismamodule = require("../../shared/prisma/prisma.module");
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
let FormsModule = class FormsModule {
};
FormsModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _prismamodule.PrismaModule,
            _scansmodule.ScansModule
        ],
        controllers: [
            _formscontroller.FormsController
        ],
        providers: [
            _formanalysisservice.FormAnalysisService,
            _formobservationrepository.FormObservationRepository
        ],
        exports: [
            _formanalysisservice.FormAnalysisService,
            _formobservationrepository.FormObservationRepository
        ]
    })
], FormsModule);

//# sourceMappingURL=forms.module.js.map