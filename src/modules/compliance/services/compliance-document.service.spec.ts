import { ComplianceDocumentService } from './compliance-document.service';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { ComplianceDocumentRepository } from '../repositories/compliance-document.repository';
import { WebsiteRepository } from 'src/modules/websites/repositories/website.repository';
import { LegalPageDiscoveryService } from '../../legal-pages/services/legal-page-discovery.service';
import { ComplianceDocumentStatus } from '@prisma/client';

jest.mock('src/shared/prisma/prisma.service');
jest.mock('../repositories/compliance-document.repository');
jest.mock('src/modules/websites/repositories/website.repository');
jest.mock('../../legal-pages/services/legal-page-discovery.service');

describe('ComplianceDocumentService', () => {
  let service: ComplianceDocumentService;
  let prisma: jest.Mocked<PrismaService>;
  let documents: jest.Mocked<ComplianceDocumentRepository>;
  let websites: jest.Mocked<WebsiteRepository>;
  let legalPageDiscovery: jest.Mocked<LegalPageDiscoveryService>;

  beforeEach(() => {
    prisma = {
      complianceDocument: { findFirst: jest.fn() },
    } as any;
    documents = {
      findByWebsiteId: jest.fn(),
      update: jest.fn(),
      upsertByWebsiteAndType: jest.fn(),
      findByWebsiteIdAndType: jest.fn(),
    } as any;
    websites = { findByDomain: jest.fn() } as any;
    legalPageDiscovery = { findByScanId: jest.fn() } as any;

    service = new ComplianceDocumentService(
      documents,
      websites,
      legalPageDiscovery,
      prisma,
    );
  });

  it('returns documents for a website', async () => {
    documents.findByWebsiteId.mockResolvedValue([
      {
        id: 'doc',
        type: 'PRIVACY_POLICY',
        status: ComplianceDocumentStatus.ACTIVE,
        isRecommended: true,
        sourceUrl: 'https://example.com/privacy',
        notes: null,
        lastReviewedAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      },
    ]);

    const result = await service.getDocuments('site');
    expect(result.items).toHaveLength(1);
    expect(result.items[0].type).toBe('PRIVACY_POLICY');
  });

  it('calculates readiness summary', async () => {
    documents.findByWebsiteId.mockResolvedValue([
      {
        id: 'doc1',
        type: 'PRIVACY_POLICY',
        status: ComplianceDocumentStatus.ACTIVE,
        isRecommended: true,
        sourceUrl: 'https://example.com/privacy',
        notes: null,
        lastReviewedAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      },
    ]);

    const result = await service.getReadinessSummary('site');
    expect(result.readinessState).toBe('PARTIALLY_READY');
    expect(result.metCount).toBe(1);
    expect(result.totalRequired).toBe(2);
  });

  it('throws when updating non-existent document', async () => {
    prisma.complianceDocument.findFirst.mockResolvedValue(null);

    await expect(
      service.updateDocumentStatus(
        'site',
        'missing',
        ComplianceDocumentStatus.ACTIVE,
      ),
    ).rejects.toThrow('Document not found');
  });
});
