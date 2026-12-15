"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ComplianceController", {
    enumerable: true,
    get: function() {
        return ComplianceController;
    }
});
const _common = require("@nestjs/common");
const _compliancedocumentservice = require("../services/compliance-document.service");
const _jurisdictionprofileservice = require("../services/jurisdiction-profile.service");
const _enterprisereadinessservice = require("../services/enterprise-readiness.service");
const _dpareadinessservice = require("../services/dpa-readiness.service");
const _fullauditservice = require("../services/full-audit.service");
const _currentuserdecorator = require("../../../shared/decorators/current-user.decorator");
const _requireauthdecorator = require("../../../shared/decorators/require-auth.decorator");
const _scanrepository = require("../../scans/repositories/scan.repository");
const _websiterepository = require("../../websites/repositories/website.repository");
const _domainexceptions = require("../../../shared/exceptions/domain.exceptions");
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
function _ts_param(paramIndex, decorator) {
    return function(target, key) {
        decorator(target, key, paramIndex);
    };
}
let ComplianceController = class ComplianceController {
    async getDocuments(userId, hostname) {
        const website = await this.websites.findByDomain(hostname);
        if (!website) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        if (website.ownerId !== userId) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        return this.documents.getDocuments(website.id);
    }
    async updateDocument(userId, hostname, documentId, dto) {
        const website = await this.websites.findByDomain(hostname);
        if (!website) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        if (website.ownerId !== userId) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        return this.documents.updateDocumentStatus(website.id, documentId, dto.status, dto.sourceUrl, dto.notes);
    }
    async getReadiness(userId, hostname) {
        const website = await this.websites.findByDomain(hostname);
        if (!website) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        if (website.ownerId !== userId) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        return this.documents.getReadinessSummary(website.id);
    }
    async getEnterpriseReadiness(userId, hostname) {
        const website = await this.websites.findByDomain(hostname);
        if (!website) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        if (website.ownerId !== userId) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        return this.enterprise.calculate(website.id);
    }
    async getJurisdiction(userId, hostname) {
        const website = await this.websites.findByDomain(hostname);
        if (!website) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        if (website.ownerId !== userId) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        return this.jurisdiction.getProfile(website.id);
    }
    async setJurisdiction(userId, hostname, dto) {
        const website = await this.websites.findByDomain(hostname);
        if (!website) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        if (website.ownerId !== userId) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        return this.jurisdiction.setProfile({
            websiteId: website.id,
            name: dto.name,
            regions: dto.regions,
            regulatoryRegimes: dto.regulatoryRegimes,
            ruleVersion: dto.ruleVersion
        });
    }
    async evaluateDpa(userId, hostname, dto) {
        const website = await this.websites.findByDomain(hostname);
        if (!website) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        if (website.ownerId !== userId) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        return this.dpa.evaluate(website.id, dto);
    }
    async runFullAudit(userId, scanId) {
        const scan = await this.scans.findByIdAndOwner(scanId, userId);
        if (!scan) {
            throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        }
        return this.fullAudit.runFullAudit(scanId);
    }
    constructor(documents, jurisdiction, enterprise, dpa, fullAudit, scans, websites){
        this.documents = documents;
        this.jurisdiction = jurisdiction;
        this.enterprise = enterprise;
        this.dpa = dpa;
        this.fullAudit = fullAudit;
        this.scans = scans;
        this.websites = websites;
    }
};
_ts_decorate([
    (0, _common.Get)('websites/:hostname/documents'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], ComplianceController.prototype, "getDocuments", null);
_ts_decorate([
    (0, _common.Patch)('websites/:hostname/documents/:documentId'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_param(2, (0, _common.Param)('documentId')),
    _ts_param(3, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        String,
        typeof UpdateDocumentDto === "undefined" ? Object : UpdateDocumentDto
    ]),
    _ts_metadata("design:returntype", Promise)
], ComplianceController.prototype, "updateDocument", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/documents/readiness'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], ComplianceController.prototype, "getReadiness", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/enterprise-readiness'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], ComplianceController.prototype, "getEnterpriseReadiness", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/jurisdiction'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], ComplianceController.prototype, "getJurisdiction", null);
_ts_decorate([
    (0, _common.Post)('websites/:hostname/jurisdiction'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_param(2, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        typeof SetJurisdictionDto === "undefined" ? Object : SetJurisdictionDto
    ]),
    _ts_metadata("design:returntype", Promise)
], ComplianceController.prototype, "setJurisdiction", null);
_ts_decorate([
    (0, _common.Post)('websites/:hostname/dpa/evaluate'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_param(2, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        typeof EvaluateDpaDto === "undefined" ? Object : EvaluateDpaDto
    ]),
    _ts_metadata("design:returntype", Promise)
], ComplianceController.prototype, "evaluateDpa", null);
_ts_decorate([
    (0, _common.Post)('scans/:scanId/full-audit'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('scanId')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], ComplianceController.prototype, "runFullAudit", null);
ComplianceController = _ts_decorate([
    (0, _common.Controller)({
        path: 'compliance',
        version: '1'
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _compliancedocumentservice.ComplianceDocumentService === "undefined" ? Object : _compliancedocumentservice.ComplianceDocumentService,
        typeof _jurisdictionprofileservice.JurisdictionProfileService === "undefined" ? Object : _jurisdictionprofileservice.JurisdictionProfileService,
        typeof _enterprisereadinessservice.EnterpriseReadinessService === "undefined" ? Object : _enterprisereadinessservice.EnterpriseReadinessService,
        typeof _dpareadinessservice.DpaReadinessService === "undefined" ? Object : _dpareadinessservice.DpaReadinessService,
        typeof _fullauditservice.FullAuditService === "undefined" ? Object : _fullauditservice.FullAuditService,
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository,
        typeof _websiterepository.WebsiteRepository === "undefined" ? Object : _websiterepository.WebsiteRepository
    ])
], ComplianceController);

//# sourceMappingURL=compliance.controller.js.map