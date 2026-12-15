"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "EnterpriseReadinessService", {
    enumerable: true,
    get: function() {
        return EnterpriseReadinessService;
    }
});
const _common = require("@nestjs/common");
const _compliancedocumentservice = require("./compliance-document.service");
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
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}
let EnterpriseReadinessService = class EnterpriseReadinessService {
    async calculate(websiteId) {
        const summary = await this.documents.getReadinessSummary(websiteId);
        const docMap = new Map(summary.documents.map((d)=>[
                d.type,
                d
            ]));
        const requirements = [
            {
                name: 'Terms of Service',
                met: (docMap.get('TERMS_OF_SERVICE')?.status ?? 'MISSING') === 'ACTIVE',
                status: docMap.get('TERMS_OF_SERVICE')?.status ?? 'MISSING'
            },
            {
                name: 'Privacy Policy',
                met: (docMap.get('PRIVACY_POLICY')?.status ?? 'MISSING') === 'ACTIVE',
                status: docMap.get('PRIVACY_POLICY')?.status ?? 'MISSING'
            },
            {
                name: 'DPA',
                met: (docMap.get('DPA')?.status ?? 'MISSING') === 'ACTIVE',
                status: docMap.get('DPA')?.status ?? 'MISSING'
            },
            {
                name: 'MSA',
                met: (docMap.get('MSA')?.status ?? 'MISSING') === 'ACTIVE',
                status: docMap.get('MSA')?.status ?? 'MISSING'
            }
        ];
        const metCount = requirements.filter((r)=>r.met).length;
        const totalCount = requirements.length;
        let state;
        if (metCount === totalCount) {
            state = 'DOCUMENT_READY';
        } else if (metCount > 0) {
            state = 'PARTIALLY_READY';
        } else {
            state = 'NOT_READY';
        }
        return {
            state,
            requirements,
            metCount,
            totalCount
        };
    }
    constructor(documents){
        this.documents = documents;
        this.logger = new _common.Logger(EnterpriseReadinessService.name);
    }
};
EnterpriseReadinessService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _compliancedocumentservice.ComplianceDocumentService === "undefined" ? Object : _compliancedocumentservice.ComplianceDocumentService
    ])
], EnterpriseReadinessService);

//# sourceMappingURL=enterprise-readiness.service.js.map