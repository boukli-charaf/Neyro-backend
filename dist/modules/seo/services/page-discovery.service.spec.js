"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _testing = require("@nestjs/testing");
const _pagediscoveryservice = require("./page-discovery.service");
const _browsermanagerservice = require("../../browser-scanner/infrastructure/playwright/services/browser-manager.service");
describe('PageDiscoveryService', ()=>{
    let service;
    let mockBrowserManager;
    let mockContext;
    let mockPage;
    beforeEach(async ()=>{
        mockPage = {
            goto: jest.fn().mockResolvedValue({
                ok: ()=>true,
                status: ()=>200
            }),
            waitForTimeout: jest.fn().mockResolvedValue(undefined),
            $$eval: jest.fn().mockResolvedValue([]),
            content: jest.fn().mockResolvedValue('<html><body><a href="/page1">Page 1</a><a href="/page2">Page 2</a></body></html>'),
            close: jest.fn().mockResolvedValue(undefined)
        };
        mockContext = {
            newPage: jest.fn().mockResolvedValue(mockPage),
            close: jest.fn().mockResolvedValue(undefined)
        };
        mockBrowserManager = {
            createIsolatedContext: jest.fn().mockResolvedValue(mockContext)
        };
        const module = await _testing.Test.createTestingModule({
            providers: [
                _pagediscoveryservice.PageDiscoveryService,
                {
                    provide: _browsermanagerservice.BrowserManagerService,
                    useValue: mockBrowserManager
                }
            ]
        }).compile();
        service = module.get(_pagediscoveryservice.PageDiscoveryService);
    });
    describe('normalize', ()=>{
        it('should normalize URLs by removing www', ()=>{
            const result = service['normalize']('https://www.example.com/page');
            expect(result).toBe('https://example.com/page');
        });
        it('should remove trailing slash', ()=>{
            const result = service['normalize']('https://example.com/page/');
            expect(result).toBe('https://example.com/page');
        });
        it('should keep trailing slash for root', ()=>{
            const result = service['normalize']('https://example.com/');
            expect(result).toBe('https://example.com/');
        });
        it('should remove index.html', ()=>{
            const result = service['normalize']('https://example.com/index.html');
            expect(result).toBe('https://example.com/');
        });
        it('should remove tracking parameters', ()=>{
            const result = service['normalize']('https://example.com/page?utm_source=google&fbclid=123&valid=param');
            expect(result).toBe('https://example.com/page?valid=param');
        });
        it('should sort query parameters', ()=>{
            const result = service['normalize']('https://example.com/page?z=1&a=2');
            expect(result).toBe('https://example.com/page?a=2&z=1');
        });
        it('should remove fragment', ()=>{
            const result = service['normalize']('https://example.com/page#section');
            expect(result).toBe('https://example.com/page');
        });
        it('should force HTTPS', ()=>{
            const result = service['normalize']('http://example.com/page');
            expect(result).toBe('https://example.com/page');
        });
    });
    describe('crawlInternalLinksRendered', ()=>{
        it('should discover links from rendered DOM', async ()=>{
            // Mock page content with nav links
            mockPage.content.mockResolvedValue(`
        <html>
          <body>
            <nav><a href="/home">Home</a><a href="/about">About</a></nav>
            <main><a href="/products">Products</a></main>
            <footer><a href="/contact">Contact</a></footer>
          </body>
        </html>
      `);
            // Mock $$eval to return different results for nav vs body
            let callCount = 0;
            mockPage.$$eval.mockImplementation((selector, fn)=>{
                callCount++;
                if (selector === 'nav, header, footer') {
                    return [
                        '<a href="/home">Home</a>',
                        '<a href="/about">About</a>',
                        '<a href="/contact">Contact</a>'
                    ];
                }
                return [
                    '<a href="/products">Products</a>'
                ];
            });
            const origin = 'https://example.com';
            const result = await service['crawlInternalLinksRendered'](mockContext, origin, 'example.com', 10);
            expect(result.has('https://example.com/home')).toBe(true);
            expect(result.has('https://example.com/about')).toBe(true);
            expect(result.has('https://example.com/contact')).toBe(true);
            expect(result.has('https://example.com/products')).toBe(true);
        });
        it('should deduplicate URLs', async ()=>{
            mockPage.content.mockResolvedValue(`
        <html><body>
          <a href="/page1">Page 1</a>
          <a href="/page1">Page 1 duplicate</a>
          <a href="/page1?utm_source=test">Page 1 with tracking</a>
        </body></html>
      `);
            const origin = 'https://example.com';
            const result = await service['crawlInternalLinksRendered'](mockContext, origin, 'example.com', 10);
            // Origin + page1 = 2 unique URLs
            expect(result.size).toBe(2);
            expect(result.has('https://example.com/')).toBe(true);
            expect(result.has('https://example.com/page1')).toBe(true);
        });
        it('should skip junk URLs (wp-admin, login, etc.)', async ()=>{
            mockPage.content.mockResolvedValue(`
        <html><body>
          <a href="/page1">Page 1</a>
          <a href="/wp-admin">Admin</a>
          <a href="/login">Login</a>
          <a href="/cart">Cart</a>
          <a href="/page?fbclid=123">Tracking</a>
        </body></html>
      `);
            const origin = 'https://example.com';
            const result = await service['crawlInternalLinksRendered'](mockContext, origin, 'example.com', 10);
            expect(result.has('https://example.com/page1')).toBe(true);
            expect(result.has('https://example.com/wp-admin')).toBe(false);
            expect(result.has('https://example.com/login')).toBe(false);
            expect(result.has('https://example.com/cart')).toBe(false);
        });
        it('should skip file extensions (pdf, jpg, etc.)', async ()=>{
            mockPage.content.mockResolvedValue(`
        <html><body>
          <a href="/page1">Page 1</a>
          <a href="/document.pdf">PDF</a>
          <a href="/image.jpg">Image</a>
          <a href="/script.js">Script</a>
        </body></html>
      `);
            const origin = 'https://example.com';
            const result = await service['crawlInternalLinksRendered'](mockContext, origin, 'example.com', 10);
            expect(result.has('https://example.com/page1')).toBe(true);
            expect(result.has('https://example.com/document.pdf')).toBe(false);
            expect(result.has('https://example.com/image.jpg')).toBe(false);
        });
        it('should respect maxPages limit', async ()=>{
            // Create many links
            const links = Array.from({
                length: 20
            }, (_, i)=>`<a href="/page${i}">Page ${i}</a>`).join('');
            mockPage.content.mockResolvedValue(`<html><body>${links}</body></html>`);
            const origin = 'https://example.com';
            const result = await service['crawlInternalLinksRendered'](mockContext, origin, 'example.com', 5);
            expect(result.size).toBe(5);
        });
        it('should respect crawl depth', async ()=>{
            // First page has link to second page
            let pageNum = 0;
            mockPage.content.mockImplementation(()=>{
                pageNum++;
                if (pageNum === 1) {
                    return Promise.resolve('<html><body><a href="/page2">Page 2</a></body></html>');
                }
                return Promise.resolve('<html><body><a href="/page3">Page 3</a></body></html>');
            });
            const origin = 'https://example.com';
            const result = await service['crawlInternalLinksRendered'](mockContext, origin, 'example.com', 10);
            // With depth=3, should crawl page1 -> page2 -> page3
            expect(result.has('https://example.com/')).toBe(true);
            expect(result.has('https://example.com/page2')).toBe(true);
            expect(result.has('https://example.com/page3')).toBe(true);
        });
    });
    describe('discover', ()=>{
        it('should merge sitemap and crawl URLs with source tracking', async ()=>{
            // Mock fetchRobots
            jest.spyOn(service, 'fetchRobots').mockResolvedValue({
                found: true,
                sitemaps: []
            });
            // Mock parseSitemap to return some URLs
            jest.spyOn(service, 'parseSitemap').mockResolvedValue({
                found: true,
                status: 'ok',
                urls: new Map([
                    [
                        'https://example.com/sitemap-page1',
                        '2024-01-01'
                    ],
                    [
                        'https://example.com/sitemap-page2',
                        '2024-01-02'
                    ]
                ])
            });
            // Mock crawl to return overlapping and unique URLs
            mockPage.content.mockResolvedValue(`
        <html><body>
          <nav><a href="/sitemap-page1">Page 1</a><a href="/crawl-only">Crawl Only</a></nav>
        </body></html>
      `);
            const origin = 'https://example.com';
            const result = await service.discover(origin, 'example.com', 100);
            // Should have BOTH for sitemap-page1, CRAWL for crawl-only
            const sitemapPage1 = result.pages.find((p)=>p.url === 'https://example.com/sitemap-page1');
            const crawlOnly = result.pages.find((p)=>p.url === 'https://example.com/crawl-only');
            expect(sitemapPage1?.source).toBe('BOTH');
            expect(crawlOnly?.source).toBe('CRAWL');
        });
        it('should report coverage metrics', async ()=>{
            jest.spyOn(service, 'fetchRobots').mockResolvedValue({
                found: true,
                sitemaps: []
            });
            jest.spyOn(service, 'parseSitemap').mockResolvedValue({
                found: true,
                status: 'ok',
                urls: new Map([
                    [
                        'https://example.com/sitemap-only',
                        null
                    ]
                ])
            });
            mockPage.content.mockResolvedValue(`
        <html><body>
          <nav><a href="/crawl-only">Crawl Only</a></nav>
        </body></html>
      `);
            const origin = 'https://example.com';
            const result = await service.discover(origin, 'example.com', 100);
            expect(result.coverage).toBeDefined();
            expect(result.coverage.sitemapUrls).toBe(1);
            // crawlUrls includes origin + crawl-only = 2
            expect(result.coverage.crawlUrls).toBe(2);
            expect(result.coverage.urlsInSitemapNotReachable).toBe(1); // sitemap-only not in crawl
            // urlsFoundByCrawlNotInSitemap includes origin + crawl-only = 2 (neither in sitemap)
            expect(result.coverage.urlsFoundByCrawlNotInSitemap).toBe(2);
            expect(result.coverage.limitHit).toBe(false);
        });
    });
});

//# sourceMappingURL=page-discovery.service.spec.js.map