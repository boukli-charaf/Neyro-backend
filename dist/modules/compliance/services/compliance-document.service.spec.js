"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _compliancedocumentservice = require("./compliance-document.service");
const _client = require("@prisma/client");
jest.mock('src/shared/prisma/prisma.service');
jest.mock('../repositories/compliance-document.repository');
jest.mock('src/modules/websites/repositories/website.repository');
jest.mock('../../legal-pages/services/legal-page-discovery.service');
describe('ComplianceDocumentService', ()=>{
    let service;
    let prisma;
    let documents;
    let websites;
    let legalPageDiscovery;
    beforeEach(()=>{
        prisma = {
            complianceDocument: {
                findFirst: jest.fn()
            }
        };
        documents = {
            findByWebsiteId: jest.fn(),
            update: jest.fn(),
            upsertByWebsiteAndType: jest.fn(),
            findByWebsiteIdAndType: jest.fn()
        };
        websites = {
            findByDomain: jest.fn()
        };
        legalPageDiscovery = {
            findByScanId: jest.fn()
        };
        service = new _compliancedocumentservice.ComplianceDocumentService(documents, websites, legalPageDiscovery, prisma);
    });
    it('returns documents for a website', async ()=>{
        documents.findByWebsiteId.mockResolvedValue([
            {
                id: 'doc',
                type: 'PRIVACY_POLICY',
                status: _client.ComplianceDocumentStatus.ACTIVE,
                isRecommended: true,
                sourceUrl: 'https://example.com/privacy',
                notes: null,
                lastReviewedAt: new Date('2024-01-01'),
                updatedAt: new Date('2024-01-01')
            }
        ]);
        const result = await service.getDocuments('site');
        expect(result.items).toHaveLength(1);
        expect(result.items[0].type).toBe('PRIVACY_POLICY');
    });
    it('calculates readiness summary', async ()=>{
        documents.findByWebsiteId.mockResolvedValue([
            {
                id: 'doc1',
                type: 'PRIVACY_POLICY',
                status: _client.ComplianceDocumentStatus.ACTIVE,
                isRecommended: true,
                sourceUrl: 'https://example.com/privacy',
                notes: null,
                lastReviewedAt: new Date('2024-01-01'),
                updatedAt: new Date('2024-01-01')
            }
        ]);
        const result = await service.getReadinessSummary('site');
        expect(result.readinessState).toBe('PARTIALLY_READY');
        expect(result.metCount).toBe(1);
        expect(result.totalRequired).toBe(2);
    });
    it('throws when updating non-existent document', async ()=>{
        prisma.complianceDocument.findFirst.mockResolvedValue(null);
        await expect(service.updateDocumentStatus('site', 'missing', _client.ComplianceDocumentStatus.ACTIVE)).rejects.toThrow('Document not found');
    });
});

//# sourceMappingURL=compliance-document.service.spec.js.map