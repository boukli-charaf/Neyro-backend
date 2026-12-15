"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _legalpagediscoveryservice = require("./legal-page-discovery.service");
jest.mock('src/shared/prisma/prisma.service');
jest.mock('src/modules/scans/repositories/scan.repository');
jest.mock('src/modules/websites/repositories/website.repository');
describe('LegalPageDiscoveryService', ()=>{
    let service;
    let prisma;
    let scans;
    let websites;
    beforeEach(()=>{
        prisma = {
            scanEvent: {
                findMany: jest.fn()
            },
            legalPage: {
                deleteMany: jest.fn(),
                create: jest.fn(),
                findMany: jest.fn()
            },
            $transaction: jest.fn()
        };
        scans = {
            findById: jest.fn()
        };
        websites = {
            findById: jest.fn()
        };
        service = new _legalpagediscoveryservice.LegalPageDiscoveryService(prisma, scans, websites);
    });
    it('discovers privacy policy from path pattern', async ()=>{
        global.fetch = jest.fn(()=>Promise.resolve({
                status: 200
            }));
        scans.findById.mockResolvedValue({
            id: 'scan',
            websiteId: 'site'
        });
        websites.findById.mockResolvedValue({
            normalizedUrl: 'https://example.com',
            domain: 'example.com'
        });
        prisma.scanEvent.findMany.mockResolvedValue([
            {
                type: 'PAGE_LOADED',
                metadata: {
                    url: 'https://example.com/privacy-policy'
                }
            }
        ]);
        prisma.$transaction.mockImplementation(async (cb)=>cb(prisma));
        prisma.legalPage.create.mockResolvedValue({});
        await service.discoverFromScan('scan');
        expect(prisma.legalPage.create).toHaveBeenCalledWith(expect.objectContaining({
            data: expect.objectContaining({
                pageType: 'PRIVACY_POLICY',
                discoveredUrl: 'https://example.com/privacy-policy',
                discoverySource: 'path-pattern',
                confidence: 0.8
            })
        }));
    });
    it('discovers terms from path pattern', async ()=>{
        global.fetch = jest.fn(()=>Promise.resolve({
                status: 200
            }));
        scans.findById.mockResolvedValue({
            id: 'scan',
            websiteId: 'site'
        });
        websites.findById.mockResolvedValue({
            normalizedUrl: 'https://example.com',
            domain: 'example.com'
        });
        prisma.scanEvent.findMany.mockResolvedValue([
            {
                type: 'PAGE_LOADED',
                metadata: {
                    url: 'https://example.com/terms-of-service'
                }
            }
        ]);
        prisma.$transaction.mockImplementation(async (cb)=>cb(prisma));
        prisma.legalPage.create.mockResolvedValue({});
        await service.discoverFromScan('scan');
        expect(prisma.legalPage.create).toHaveBeenCalledWith(expect.objectContaining({
            data: expect.objectContaining({
                pageType: 'TERMS_CONDITIONS',
                discoveredUrl: 'https://example.com/terms-of-service',
                discoverySource: 'path-pattern',
                confidence: 0.8
            })
        }));
    });
});

//# sourceMappingURL=legal-page-discovery.service.spec.js.map