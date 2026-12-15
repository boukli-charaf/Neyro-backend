"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _targetvalidatorservice = require("./target-validator.service");
const _domainexceptions = require("../../../../../shared/exceptions/domain.exceptions");
const _promises = require("node:dns/promises");
jest.mock('dns/promises', ()=>({
        lookup: jest.fn()
    }));
const mockedLookup = jest.mocked(_promises.lookup);
describe('TargetValidatorService', ()=>{
    let service;
    beforeEach(()=>{
        service = new _targetvalidatorservice.TargetValidatorService();
        mockedLookup.mockReset();
    });
    describe('localhost hostname', ()=>{
        it('rejects http://localhost', async ()=>{
            await expect(service.assertSafeTarget('http://localhost/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects https://localhost:3000/', async ()=>{
            await expect(service.assertSafeTarget('https://localhost:3000/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
    });
    describe('IP addresses', ()=>{
        it('rejects 127.0.0.1', async ()=>{
            await expect(service.assertSafeTarget('http://127.0.0.1/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects 127.x.x.x (loopback range)', async ()=>{
            await expect(service.assertSafeTarget('http://127.1.2.3/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects 10.x.x.x (private)', async ()=>{
            await expect(service.assertSafeTarget('http://10.0.0.1/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects 192.168.x.x (private)', async ()=>{
            await expect(service.assertSafeTarget('http://192.168.1.1/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects 172.16-31.x.x (private)', async ()=>{
            await expect(service.assertSafeTarget('http://172.16.0.1/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
            await expect(service.assertSafeTarget('http://172.31.255.255/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects 172.15.x.x (below private range — should NOT throw, it is public)', async ()=>{
            mockedLookup.mockResolvedValue([
                {
                    address: '172.15.0.1',
                    family: 4
                }
            ]);
            await expect(service.assertSafeTarget('http://internal-test-172-15.example/')).resolves.toBeUndefined();
        });
        it('rejects ::1 (IPv6 loopback)', async ()=>{
            await expect(service.assertSafeTarget('http://[::1]/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects fc00::/7 (IPv6 unique local)', async ()=>{
            await expect(service.assertSafeTarget('http://[fc00::1]/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects fe80::/10 (IPv6 link-local)', async ()=>{
            await expect(service.assertSafeTarget('http://[fe80::1]/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects 169.254.169.254 (cloud metadata)', async ()=>{
            await expect(service.assertSafeTarget('http://169.254.169.254/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects 0.x.x.x (reserved "this" network)', async ()=>{
            await expect(service.assertSafeTarget('http://0.0.0.0/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects 100.64.x.x (carrier-grade NAT)', async ()=>{
            await expect(service.assertSafeTarget('http://100.64.0.1/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
    });
    describe('protocols', ()=>{
        it('rejects file:// protocol', async ()=>{
            await expect(service.assertSafeTarget('file:///etc/passwd')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects ftp:// protocol', async ()=>{
            await expect(service.assertSafeTarget('ftp://example.com/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects gopher:// protocol', async ()=>{
            await expect(service.assertSafeTarget('gopher://127.0.0.1:6379/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects data: protocol', async ()=>{
            await expect(service.assertSafeTarget('data:text/html,<script>x</script>')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
    });
    describe('DNS rebinding', ()=>{
        it('rejects hostname that resolves to private IP', async ()=>{
            mockedLookup.mockResolvedValue([
                {
                    address: '10.0.0.5',
                    family: 4
                }
            ]);
            await expect(service.assertSafeTarget('http://example.com/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects hostname that resolves to 127.0.0.1', async ()=>{
            mockedLookup.mockResolvedValue([
                {
                    address: '127.0.0.1',
                    family: 4
                }
            ]);
            await expect(service.assertSafeTarget('http://evil.example.com/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects hostname that resolves to cloud metadata', async ()=>{
            mockedLookup.mockResolvedValue([
                {
                    address: '169.254.169.254',
                    family: 4
                }
            ]);
            await expect(service.assertSafeTarget('http://metadata.example.com/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('rejects hostname where one of multiple A records is private', async ()=>{
            mockedLookup.mockResolvedValue([
                {
                    address: '93.184.216.34',
                    family: 4
                },
                {
                    address: '127.0.0.1',
                    family: 4
                }
            ]);
            await expect(service.assertSafeTarget('http://rebind.example.com/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
        it('allows hostname that resolves to public IP only', async ()=>{
            mockedLookup.mockResolvedValue([
                {
                    address: '93.184.216.34',
                    family: 4
                }
            ]);
            await expect(service.assertSafeTarget('http://example.com/')).resolves.toBeUndefined();
        });
        it('allows hostname with both IPv4 and IPv6 public addresses', async ()=>{
            mockedLookup.mockResolvedValue([
                {
                    address: '93.184.216.34',
                    family: 4
                },
                {
                    address: '2606:2803:200:63f:100::',
                    family: 6
                }
            ]);
            await expect(service.assertSafeTarget('http://example.com/')).resolves.toBeUndefined();
        });
        it('rejects hostname with IPv6 link-local address', async ()=>{
            mockedLookup.mockResolvedValue([
                {
                    address: '2606:2803:200:63f:100::',
                    family: 6
                },
                {
                    address: 'fe80::1',
                    family: 6
                }
            ]);
            await expect(service.assertSafeTarget('http://rebind-v6.example.com/')).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
    });
    describe('assertSafeRedirectChain', ()=>{
        it('passes when all URLs are safe', async ()=>{
            mockedLookup.mockResolvedValue([
                {
                    address: '93.184.216.34',
                    family: 4
                }
            ]);
            await expect(service.assertSafeRedirectChain([
                'https://example.com/',
                'https://cdn.example.com/'
            ])).resolves.toBeUndefined();
        });
        it('rejects chain containing a private target', async ()=>{
            mockedLookup.mockResolvedValue([
                {
                    address: '93.184.216.34',
                    family: 4
                }
            ]);
            await expect(service.assertSafeRedirectChain([
                'https://example.com/',
                'http://192.168.1.1/'
            ])).rejects.toThrow(_domainexceptions.UnsafeTargetException);
        });
    });
});

//# sourceMappingURL=target-validator.service.spec.js.map