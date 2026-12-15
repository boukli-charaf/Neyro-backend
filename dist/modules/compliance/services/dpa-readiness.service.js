"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "DpaReadinessService", {
    enumerable: true,
    get: function() {
        return DpaReadinessService;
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
let DpaReadinessService = class DpaReadinessService {
    async evaluate(websiteId, signals = {}) {
        const score = this.computeSignalScore(signals);
        const dpaReviewRecommended = score >= 2;
        const summary = await this.documents.getReadinessSummary(websiteId);
        const hasDpa = summary.documents.some((d)=>d.type === 'DPA' && d.status !== 'MISSING');
        return {
            dpaReviewRecommended: dpaReviewRecommended && !hasDpa,
            reason: dpaReviewRecommended ? 'DPA review recommended based on detected processing relationship signals.' : 'Insufficient signals detected for DPA review recommendation.',
            confidence: Math.min(score / 5, 1)
        };
    }
    computeSignalScore(signals) {
        let score = 0;
        if (signals.b2bPositioning) score += 1;
        if (signals.enterprisePlan) score += 1;
        if (signals.integrationsReceivingData) score += 1;
        if (signals.apiDataProcessing) score += 1;
        if (signals.uploadedCustomerData) score += 1;
        if (signals.thirdPartyDataIngestion) score += 1;
        return score;
    }
    constructor(documents){
        this.documents = documents;
        this.logger = new _common.Logger(DpaReadinessService.name);
    }
};
DpaReadinessService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _compliancedocumentservice.ComplianceDocumentService === "undefined" ? Object : _compliancedocumentservice.ComplianceDocumentService
    ])
], DpaReadinessService);

//# sourceMappingURL=dpa-readiness.service.js.map