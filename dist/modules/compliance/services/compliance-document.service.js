"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ComplianceDocumentService", {
    enumerable: true,
    get: function() {
        return ComplianceDocumentService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _compliancedocumentrepository = require("../repositories/compliance-document.repository");
const _websiterepository = require("../../websites/repositories/website.repository");
const _legalpagediscoveryservice = require("../../legal-pages/services/legal-page-discovery.service");
const _client = require("@prisma/client");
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
let ComplianceDocumentService = class ComplianceDocumentService {
    async getDocuments(websiteId) {
        const documents = await this.documents.findByWebsiteId(websiteId);
        return {
            items: documents.map((d)=>({
                    id: d.id,
                    type: d.type,
                    status: d.status,
                    isRecommended: d.isRecommended,
                    sourceUrl: d.sourceUrl,
                    notes: d.notes,
                    lastReviewedAt: d.lastReviewedAt?.toISOString() ?? null,
                    updatedAt: d.updatedAt.toISOString()
                }))
        };
    }
    async updateDocumentStatus(websiteId, documentId, status, sourceUrl, notes) {
        const existing = await this.prisma.complianceDocument.findFirst({
            where: {
                id: documentId,
                websiteId
            }
        });
        if (!existing) {
            throw new Error('Document not found');
        }
        return this.documents.update(documentId, {
            status,
            ...sourceUrl !== undefined ? {
                sourceUrl
            } : {},
            ...notes !== undefined ? {
                notes
            } : {}
        });
    }
    async upsertDocument(websiteId, type, status, sourceUrl) {
        return this.documents.upsertByWebsiteAndType(websiteId, type, {
            status,
            sourceUrl,
            isRecommended: this.isRecommended(type)
        });
    }
    async syncWithScan(scanId, websiteId) {
        const legalPages = await this.legalPageDiscovery.findByScanId(scanId);
        for (const page of legalPages){
            const docType = this.pageTypeToDocumentType(page.pageType);
            if (!docType) continue;
            const existing = await this.documents.findByWebsiteIdAndType(websiteId, docType);
            const currentStatus = existing?.status ?? _client.ComplianceDocumentStatus.MISSING;
            if (currentStatus === _client.ComplianceDocumentStatus.MISSING && page.httpStatus && page.httpStatus < 400) {
                await this.documents.upsertByWebsiteAndType(websiteId, docType, {
                    status: _client.ComplianceDocumentStatus.DRAFTED,
                    sourceUrl: page.discoveredUrl
                });
            }
        }
    }
    async getReadinessSummary(websiteId) {
        const documents = await this.documents.findByWebsiteId(websiteId);
        const requiredDocs = [
            _client.ComplianceDocumentType.PRIVACY_POLICY,
            _client.ComplianceDocumentType.TERMS_OF_SERVICE
        ];
        const results = requiredDocs.map((type)=>{
            const doc = documents.find((d)=>d.type === type);
            return {
                type,
                status: doc?.status ?? _client.ComplianceDocumentStatus.MISSING,
                isRecommended: doc?.isRecommended ?? false,
                sourceUrl: doc?.sourceUrl ?? null
            };
        });
        const activeCount = documents.filter((d)=>d.status === _client.ComplianceDocumentStatus.ACTIVE).length;
        const totalRequired = requiredDocs.length;
        const metCount = results.filter((r)=>r.status === _client.ComplianceDocumentStatus.ACTIVE).length;
        let readinessState;
        if (metCount === totalRequired) {
            readinessState = 'DOCUMENT_READY';
        } else if (metCount > 0) {
            readinessState = 'PARTIALLY_READY';
        } else {
            readinessState = 'NOT_READY';
        }
        return {
            documents: results,
            readinessState,
            activeCount,
            totalRequired,
            metCount
        };
    }
    isRecommended(type) {
        switch(type){
            case _client.ComplianceDocumentType.CYBER_INSURANCE:
                return true;
            default:
                return false;
        }
    }
    pageTypeToDocumentType(pageType) {
        switch(pageType){
            case 'PRIVACY_POLICY':
                return _client.ComplianceDocumentType.PRIVACY_POLICY;
            case 'TERMS_CONDITIONS':
                return _client.ComplianceDocumentType.TERMS_OF_SERVICE;
            case 'COOKIE_POLICY':
                return _client.ComplianceDocumentType.COOKIE_POLICY;
            case 'REFUND_POLICY':
                return _client.ComplianceDocumentType.REFUND_POLICY;
            default:
                return null;
        }
    }
    constructor(documents, websites, legalPageDiscovery, prisma){
        this.documents = documents;
        this.websites = websites;
        this.legalPageDiscovery = legalPageDiscovery;
        this.prisma = prisma;
        this.logger = new _common.Logger(ComplianceDocumentService.name);
    }
};
ComplianceDocumentService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _compliancedocumentrepository.ComplianceDocumentRepository === "undefined" ? Object : _compliancedocumentrepository.ComplianceDocumentRepository,
        typeof _websiterepository.WebsiteRepository === "undefined" ? Object : _websiterepository.WebsiteRepository,
        typeof _legalpagediscoveryservice.LegalPageDiscoveryService === "undefined" ? Object : _legalpagediscoveryservice.LegalPageDiscoveryService,
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], ComplianceDocumentService);

//# sourceMappingURL=compliance-document.service.js.map