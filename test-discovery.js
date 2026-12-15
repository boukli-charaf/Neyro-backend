const { Test, TestingModule } = require('@nestjs/testing');
const { BrowserManagerService } = require('./dist/modules/browser-scanner/infrastructure/playwright/services/browser-manager.service');
const { PageDiscoveryService } = require('./dist/modules/seo/services/page-discovery.service');
const { SeoService } = require('./dist/modules/seo/seo.service');
const { PrismaService } = require('./dist/shared/prisma/prisma.service');

async function testCrawl() {
  console.log('Testing PageDiscoveryService directly...');
  
  const browserManager = new BrowserManagerService();
  await browserManager.onModuleInit();
  
  const pageDiscovery = new PageDiscoveryService(browserManager);
  
  console.log('Discovering pages for youchoz.com...');
  const discovery = await pageDiscovery.discover('https://youchoz.com', 'youchoz.com', 50);
  
  console.log('Discovery result:');
  console.log('  sitemapUrl:', discovery.sitemapUrl);
  console.log('  sitemapStatus:', discovery.sitemapStatus);
  console.log('  robotsFound:', discovery.robotsFound);
  console.log('  pages found:', discovery.pages.length);
  console.log('  coverage:', discovery.coverage);
  
  console.log('\nPage URLs:');
  discovery.pages.forEach((p, i) => console.log(`  ${i+1}. ${p.url} (${p.source})`));
  
  await browserManager.onModuleDestroy();
  console.log('\nDone!');
}

testCrawl().catch(console.error);