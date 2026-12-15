"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "FullAuditService", {
    enumerable: true,
    get: function() {
        return FullAuditService;
    }
});
const _common = require("@nestjs/common");
const _scanrepository = require("../../scans/repositories/scan.repository");
const _scananalysisservice = require("../../analysis/services/scan-analysis.service");
const _legalpagediscoveryservice = require("../../legal-pages/services/legal-page-discovery.service");
const _formanalysisservice = require("../../forms/services/form-analysis.service");
const _thirdpartyinventoryservice = require("../../third-parties/services/third-party-inventory.service");
const _privacyconsistencyservice = require("../../privacy-consistency/services/privacy-consistency.service");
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
let FullAuditService = class FullAuditService {
    async runFullAudit(scanId) {
        const scan = await this.scans.findById(scanId);
        if (!scan) {
            throw new Error('Scan not found');
        }
        const websiteId = scan.websiteId;
        const modules = {
            consent: {
                status: 'pending',
                findings: 0
            },
            seo: {
                status: 'pending',
                findings: 0
            },
            legalPages: {
                status: 'pending',
                discovered: 0
            },
            privacyConsistency: {
                status: 'pending',
                findings: 0
            },
            forms: {
                status: 'pending',
                formsFound: 0
            },
            thirdParties: {
                status: 'pending',
                servicesFound: 0
            },
            documents: {
                status: 'pending',
                readiness: 'UNKNOWN'
            }
        };
        const allFindings = [];
        try {
            await this.analysis.analyze(scanId);
            modules.consent.status = 'completed';
        } catch (err) {
            this.logger.warn(`Consent analysis failed: ${err.message}`);
            modules.consent.status = 'failed';
        }
        try {
            await this.legalPageDiscovery.discoverFromScan(scanId);
            const legalPages = await this.legalPageDiscovery.findByScanId(scanId);
            modules.legalPages.discovered = legalPages.length;
            modules.legalPages.status = 'completed';
            await this.complianceDocuments.syncWithScan(scanId, websiteId);
            modules.documents.status = 'completed';
        } catch (err) {
            this.logger.warn(`Legal page discovery failed: ${err.message}`);
            modules.legalPages.status = 'failed';
        }
        try {
            const forms = await this.formAnalysis.analyzeScan(scanId);
            await this.formAnalysis.persistFormObservations(scanId, forms);
            modules.forms.formsFound = forms.length;
            modules.forms.status = 'completed';
        } catch (err) {
            this.logger.warn(`Form analysis failed: ${err.message}`);
            modules.forms.status = 'failed';
        }
        try {
            await this.thirdPartyInventory.buildFromScan(scanId);
            const inventory = await this.thirdPartyInventory.getInventory(scanId);
            modules.thirdParties.servicesFound = inventory.length;
            modules.thirdParties.status = 'completed';
        } catch (err) {
            this.logger.warn(`Third-party inventory failed: ${err.message}`);
            modules.thirdParties.status = 'failed';
        }
        try {
            await this.privacyConsistency.analyzeScan(scanId);
            const consistency = await this.privacyConsistency.getPrivacyConsistency(scanId);
            modules.privacyConsistency.findings = consistency.findings.length;
            modules.privacyConsistency.status = 'completed';
            for (const finding of consistency.findings){
                allFindings.push({
                    module: 'PRIVACY_CONSISTENCY',
                    category: finding.claimTopic,
                    severity: finding.severity,
                    title: finding.title,
                    description: finding.description,
                    recommendation: finding.recommendation ?? undefined,
                    evidence: finding.evidence
                });
            }
        } catch (err) {
            this.logger.warn(`Privacy consistency analysis failed: ${err.message}`);
            modules.privacyConsistency.status = 'failed';
        }
        try {
            const readiness = await this.complianceDocuments.getReadinessSummary(websiteId);
            modules.documents.readiness = readiness.readinessState;
        } catch (err) {
            this.logger.warn(`Document readiness check failed: ${err.message}`);
            modules.documents.readiness = 'UNKNOWN';
        }
        const seoHealth = 0;
        const privacyRuntimeHealth = 0;
        const complianceReadiness = modules.documents.readiness;
        return {
            scanId,
            status: 'completed',
            seoHealth,
            privacyRuntimeHealth,
            complianceReadiness,
            modules,
            findings: allFindings
        };
    }
    constructor(scans, analysis, legalPageDiscovery, formAnalysis, thirdPartyInventory, privacyConsistency, complianceDocuments){
        this.scans = scans;
        this.analysis = analysis;
        this.legalPageDiscovery = legalPageDiscovery;
        this.formAnalysis = formAnalysis;
        this.thirdPartyInventory = thirdPartyInventory;
        this.privacyConsistency = privacyConsistency;
        this.complianceDocuments = complianceDocuments;
        this.logger = new _common.Logger(FullAuditService.name);
    }
};
FullAuditService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository,
        typeof _scananalysisservice.ScanAnalysisService === "undefined" ? Object : _scananalysisservice.ScanAnalysisService,
        typeof _legalpagediscoveryservice.LegalPageDiscoveryService === "undefined" ? Object : _legalpagediscoveryservice.LegalPageDiscoveryService,
        typeof _formanalysisservice.FormAnalysisService === "undefined" ? Object : _formanalysisservice.FormAnalysisService,
        typeof _thirdpartyinventoryservice.ThirdPartyInventoryService === "undefined" ? Object : _thirdpartyinventoryservice.ThirdPartyInventoryService,
        typeof _privacyconsistencyservice.PrivacyConsistencyService === "undefined" ? Object : _privacyconsistencyservice.PrivacyConsistencyService,
        typeof _compliancedocumentservice.ComplianceDocumentService === "undefined" ? Object : _compliancedocumentservice.ComplianceDocumentService
    ])
], FullAuditService);

//# sourceMappingURL=full-audit.service.js.map