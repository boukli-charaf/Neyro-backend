import { LegalPageDiscoveryService } from './legal-page-discovery.service';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { WebsiteRepository } from 'src/modules/websites/repositories/website.repository';

jest.mock('src/shared/prisma/prisma.service');
jest.mock('src/modules/scans/repositories/scan.repository');
jest.mock('src/modules/websites/repositories/website.repository');

describe('LegalPageDiscoveryService', () => {
  let service: LegalPageDiscoveryService;
  let prisma: jest.Mocked<PrismaService>;
  let scans: jest.Mocked<ScanRepository>;
  let websites: jest.Mocked<WebsiteRepository>;

  beforeEach(() => {
    prisma = {
      scanEvent: { findMany: jest.fn() },
      legalPage: {
        deleteMany: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
      },
      $transaction: jest.fn(),
    } as any;
    scans = { findById: jest.fn() } as any;
    websites = { findById: jest.fn() } as any;

    service = new LegalPageDiscoveryService(prisma as any, scans, websites);
  });

  it('discovers privacy policy from path pattern', async () => {
    global.fetch = jest.fn(() =>
      Promise.resolve({ status: 200 } as Response),
    ) as any;

    scans.findById.mockResolvedValue({ id: 'scan', websiteId: 'site' } as any);
    websites.findById.mockResolvedValue({
      normalizedUrl: 'https://example.com',
      domain: 'example.com',
    } as any);
    prisma.scanEvent.findMany.mockResolvedValue([
      {
        type: 'PAGE_LOADED',
        metadata: { url: 'https://example.com/privacy-policy' },
      },
    ] as any);
    prisma.$transaction.mockImplementation(async (cb) => cb(prisma));
    prisma.legalPage.create.mockResolvedValue({} as any);

    await service.discoverFromScan('scan');

    expect(prisma.legalPage.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          pageType: 'PRIVACY_POLICY',
          discoveredUrl: 'https://example.com/privacy-policy',
          discoverySource: 'path-pattern',
          confidence: 0.8,
        }),
      }),
    );
  });

  it('discovers terms from path pattern', async () => {
    global.fetch = jest.fn(() =>
      Promise.resolve({ status: 200 } as Response),
    ) as any;

    scans.findById.mockResolvedValue({ id: 'scan', websiteId: 'site' } as any);
    websites.findById.mockResolvedValue({
      normalizedUrl: 'https://example.com',
      domain: 'example.com',
    } as any);
    prisma.scanEvent.findMany.mockResolvedValue([
      {
        type: 'PAGE_LOADED',
        metadata: { url: 'https://example.com/terms-of-service' },
      },
    ] as any);
    prisma.$transaction.mockImplementation(async (cb) => cb(prisma));
    prisma.legalPage.create.mockResolvedValue({} as any);

    await service.discoverFromScan('scan');

    expect(prisma.legalPage.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          pageType: 'TERMS_CONDITIONS',
          discoveredUrl: 'https://example.com/terms-of-service',
          discoverySource: 'path-pattern',
          confidence: 0.8,
        }),
      }),
    );
  });
});
