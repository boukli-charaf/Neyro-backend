"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ComplianceModule", {
    enumerable: true,
    get: function() {
        return ComplianceModule;
    }
});
const _common = require("@nestjs/common");
const _compliancecontroller = require("./controller/compliance.controller");
const _compliancedocumentservice = require("./services/compliance-document.service");
const _jurisdictionprofileservice = require("./services/jurisdiction-profile.service");
const _dpareadinessservice = require("./services/dpa-readiness.service");
const _enterprisereadinessservice = require("./services/enterprise-readiness.service");
const _fullauditservice = require("./services/full-audit.service");
const _compliancedocumentrepository = require("./repositories/compliance-document.repository");
const _jurisdictionprofilerepository = require("./repositories/jurisdiction-profile.repository");
const _prismamodule = require("../../shared/prisma/prisma.module");
const _scansmodule = require("../scans/scans.module");
const _websitesmodule = require("../websites/websites.module");
const _analysismodule = require("../analysis/analysis.module");
const _legalpagesmodule = require("../legal-pages/legal-pages.module");
const _formsmodule = require("../forms/forms.module");
const _thirdpartiesmodule = require("../third-parties/third-parties.module");
const _privacyconsistencymodule = require("../privacy-consistency/privacy-consistency.module");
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
let ComplianceModule = class ComplianceModule {
};
ComplianceModule = _ts_decorate([
    (0, _common.Module)({
        imports: [
            _prismamodule.PrismaModule,
            _scansmodule.ScansModule,
            _websitesmodule.WebsitesModule,
            _analysismodule.AnalysisModule,
            _legalpagesmodule.LegalPagesModule,
            _formsmodule.FormsModule,
            _thirdpartiesmodule.ThirdPartiesModule,
            _privacyconsistencymodule.PrivacyConsistencyModule
        ],
        controllers: [
            _compliancecontroller.ComplianceController
        ],
        providers: [
            _compliancedocumentservice.ComplianceDocumentService,
            _jurisdictionprofileservice.JurisdictionProfileService,
            _dpareadinessservice.DpaReadinessService,
            _enterprisereadinessservice.EnterpriseReadinessService,
            _fullauditservice.FullAuditService,
            _compliancedocumentrepository.ComplianceDocumentRepository,
            _jurisdictionprofilerepository.JurisdictionProfileRepository
        ],
        exports: [
            _compliancedocumentservice.ComplianceDocumentService,
            _jurisdictionprofileservice.JurisdictionProfileService,
            _dpareadinessservice.DpaReadinessService,
            _enterprisereadinessservice.EnterpriseReadinessService,
            _fullauditservice.FullAuditService
        ]
    })
], ComplianceModule);

//# sourceMappingURL=compliance.module.js.map