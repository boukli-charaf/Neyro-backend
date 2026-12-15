"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _scanrepository = require("./scan.repository");
const _scanconstants = require("../utils/scan.constants");
const mockPrisma = {
    scan: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        findUniqueOrThrow: jest.fn(),
        count: jest.fn()
    }
};
describe('ScanRepository ownership scoping', ()=>{
    let repo;
    beforeEach(()=>{
        jest.clearAllMocks();
        repo = new _scanrepository.ScanRepository(mockPrisma);
    });
    describe('findByIdAndOwner', ()=>{
        const baseScan = {
            id: 'scan-1',
            websiteId: 'website-1',
            status: _scanconstants.ScanStatus.PENDING,
            startedAt: null,
            completedAt: null,
            createdAt: new Date('2026-01-01T00:00:00Z'),
            updatedAt: new Date('2026-01-01T00:00:00Z'),
            scannerVersion: null,
            ruleVersion: null,
            metadata: {
                ownerId: 'user-A'
            }
        };
        it('returns the scan when ownerId matches', async ()=>{
            mockPrisma.scan.findUnique.mockResolvedValue({
                ...baseScan,
                website: {
                    id: 'w1',
                    domain: 'example.com',
                    ownerId: 'user-A'
                }
            });
            const result = await repo.findByIdAndOwner('scan-1', 'user-A');
            expect(result).not.toBeNull();
            expect(result.id).toBe('scan-1');
        });
        it('returns null when ownerId does not match (cross-tenant isolation)', async ()=>{
            mockPrisma.scan.findUnique.mockResolvedValue({
                ...baseScan,
                website: {
                    id: 'w1',
                    domain: 'example.com',
                    ownerId: 'user-A'
                }
            });
            const result = await repo.findByIdAndOwner('scan-1', 'user-B');
            expect(result).toBeNull();
        });
        it('returns null when scan does not exist', async ()=>{
            mockPrisma.scan.findUnique.mockResolvedValue(null);
            const result = await repo.findByIdAndOwner('nonexistent', 'user-A');
            expect(result).toBeNull();
        });
        it('a scan with null ownerId is not accessible to any authenticated user', async ()=>{
            const scanWithNullOwner = {
                ...baseScan,
                metadata: {
                    ownerId: null
                }
            };
            mockPrisma.scan.findUnique.mockResolvedValue({
                ...scanWithNullOwner,
                website: {
                    id: 'w1',
                    domain: 'example.com',
                    ownerId: null
                }
            });
            const result = await repo.findByIdAndOwner('scan-1', 'user-A');
            expect(result).toBeNull();
        });
    });
});

//# sourceMappingURL=scan.repository.spec.js.map