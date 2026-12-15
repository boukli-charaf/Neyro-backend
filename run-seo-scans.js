// Run SEO scans directly via backend services
require('dotenv').config({ path: '.env' });

const { PrismaClient } = require('@prisma/client');
const { BrowserManagerService } = require('./dist/modules/browser-scanner/infrastructure/playwright/services/browser-manager.service');
const { PageDiscoveryService } = require('./dist/modules/seo/services/page-discovery.service');
const { SeoService } = require('./dist/modules/seo/seo.service');

const prisma = new PrismaClient();

async function runScan(hostname) {
  console.log(`\n=== Starting SEO scan for ${hostname} ===`);
  
  const browserManager = new BrowserManagerService();
  const pageDiscovery = new PageDiscoveryService(browserManager);
  const seoService = new SeoService(browserManager, prisma, undefined, pageDiscovery);
  
  try {
    const result = await seoService.analyze(hostname, { maxPages: 30 });
    console.log(`\n✅ ${hostname} - Score: ${result.score}, Grade: ${result.grade}`);
    console.log(`   Pages crawled: ${result.pageCount}`);
    console.log(`   Sitemap: ${result.sitemapUrl || 'Not found'}`);
    console.log(`   FAQ detected: ${result.faq.detected ? 'Yes (' + result.faq.questionCount + ' questions)' : 'No'}`);
    console.log(`   Issues: ${result.issues.length}`);
    
    // Save to file
    const fs = require('fs');
    const dir = 'docs/chapter5/seo_results';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    
    const filename = `${dir}/${hostname.replace(/[^a-z0-9]/gi, '_')}.json`;
    fs.writeFileSync(filename, JSON.stringify(result, null, 2));
    console.log(`   Saved to ${filename}`);
    
    return result;
  } catch (err) {
    console.error(`❌ ${hostname} failed:`, err.message);
    return null;
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  const sites = [
    'youchoz.com',
    'buyini.com',
    'aditel-dz.net',
    'pyxisagency.com',
    '369business-solution.com'
  ];
  
  for (const site of sites) {
    await runScan(site);
    console.log('\n--- Waiting 10s before next scan ---\n');
    await new Promise(r => setTimeout(r, 10000));
  }
  
  console.log('\n✅ All scans complete!');
  process.exit(0);
}

main().catch(console.error);