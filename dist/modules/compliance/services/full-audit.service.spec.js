"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _fullauditservice = require("./full-audit.service");
jest.mock('src/modules/scans/repositories/scan.repository');
jest.mock('src/modules/analysis/services/scan-analysis.service');
jest.mock('../../legal-pages/services/legal-page-discovery.service');
jest.mock('../../forms/services/form-analysis.service');
jest.mock('../../third-parties/services/third-party-inventory.service');
jest.mock('../../privacy-consistency/services/privacy-consistency.service');
jest.mock('./compliance-document.service');
describe('FullAuditService', ()=>{
    let service;
    let scans;
    let analysis;
    let legalPageDiscovery;
    let formAnalysis;
    let thirdPartyInventory;
    let privacyConsistency;
    let complianceDocuments;
    beforeEach(()=>{
        scans = {
            findById: jest.fn()
        };
        analysis = {
            analyze: jest.fn()
        };
        legalPageDiscovery = {
            discoverFromScan: jest.fn(),
            findByScanId: jest.fn()
        };
        formAnalysis = {
            analyzeScan: jest.fn(),
            persistFormObservations: jest.fn()
        };
        thirdPartyInventory = {
            buildFromScan: jest.fn(),
            getInventory: jest.fn()
        };
        privacyConsistency = {
            analyzeScan: jest.fn(),
            getPrivacyConsistency: jest.fn()
        };
        complianceDocuments = {
            syncWithScan: jest.fn(),
            getReadinessSummary: jest.fn()
        };
        service = new _fullauditservice.FullAuditService(scans, analysis, legalPageDiscovery, formAnalysis, thirdPartyInventory, privacyConsistency, complianceDocuments);
    });
    it('runs full audit and returns aggregated results', async ()=>{
        scans.findById.mockResolvedValue({
            id: 'scan',
            websiteId: 'site'
        });
        analysis.analyze.mockResolvedValue(undefined);
        legalPageDiscovery.discoverFromScan.mockResolvedValue(undefined);
        legalPageDiscovery.findByScanId.mockResolvedValue([]);
        complianceDocuments.syncWithScan.mockResolvedValue(undefined);
        formAnalysis.analyzeScan.mockResolvedValue([]);
        formAnalysis.persistFormObservations.mockResolvedValue(undefined);
        thirdPartyInventory.buildFromScan.mockResolvedValue(undefined);
        thirdPartyInventory.getInventory.mockResolvedValue([]);
        privacyConsistency.analyzeScan.mockResolvedValue(undefined);
        privacyConsistency.getPrivacyConsistency.mockResolvedValue({
            findings: []
        });
        complianceDocuments.getReadinessSummary.mockResolvedValue({
            readinessState: 'NOT_READY'
        });
        const result = await service.runFullAudit('scan');
        expect(result.scanId).toBe('scan');
        expect(result.status).toBe('completed');
        expect(result.modules.consent.status).toBe('completed');
        expect(result.modules.legalPages.status).toBe('completed');
        expect(result.modules.forms.status).toBe('completed');
        expect(result.modules.thirdParties.status).toBe('completed');
        expect(result.modules.privacyConsistency.status).toBe('completed');
        expect(result.modules.documents.status).toBe('completed');
    });
    it('marks modules as failed when they throw', async ()=>{
        scans.findById.mockResolvedValue({
            id: 'scan',
            websiteId: 'site'
        });
        analysis.analyze.mockRejectedValue(new Error('boom'));
        legalPageDiscovery.discoverFromScan.mockRejectedValue(new Error('boom'));
        formAnalysis.analyzeScan.mockRejectedValue(new Error('boom'));
        thirdPartyInventory.buildFromScan.mockRejectedValue(new Error('boom'));
        privacyConsistency.analyzeScan.mockRejectedValue(new Error('boom'));
        complianceDocuments.getReadinessSummary.mockResolvedValue({
            readinessState: 'UNKNOWN'
        });
        const result = await service.runFullAudit('scan');
        expect(result.status).toBe('completed');
        expect(result.modules.consent.status).toBe('failed');
        expect(result.modules.legalPages.status).toBe('failed');
        expect(result.modules.forms.status).toBe('failed');
        expect(result.modules.thirdParties.status).toBe('failed');
        expect(result.modules.privacyConsistency.status).toBe('failed');
    });
});

//# sourceMappingURL=full-audit.service.spec.js.map