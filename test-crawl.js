const { chromium } = require('playwright');

async function test() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ 
    viewport: { width: 1366, height: 900 }, 
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) NeyroScanner/1.0' 
  });
  
  // Block resources
  await context.route('**/*.{png,jpg,jpeg,gif,svg,webp,ico,woff,woff2,ttf,eot,otf,css,js,map}', route => route.abort());
  
  const page = await context.newPage();
  try {
    const response = await page.goto('https://youchoz.com', { waitUntil: 'domcontentloaded', timeout: 20000 });
    console.log('Status:', response?.status());
    console.log('Title:', await page.title());
    await page.waitForTimeout(500);
    
    // Extract links like the service does
    const regions = await page.$$eval('nav, header, footer', (els) => els.map(el => el.outerHTML));
    console.log('Regions found:', regions.length);
    
    const bodyHtml = await page.content();
    console.log('Body HTML length:', bodyHtml.length);
    
    // Find links
    const linkRegex = /<a[^>]+href=["']([^"']+)["']/gi;
    const matches = bodyHtml.matchAll(linkRegex);
    const links = [];
    for (const m of matches) {
      try {
        const u = new URL(m[1], 'https://youchoz.com');
        if (u.hostname.replace(/^www\./, '') === 'youchoz.com') {
          u.hash = '';
          links.push(u.toString());
        }
      } catch {}
    }
    const uniqueLinks = [...new Set(links)];
    console.log('Found', uniqueLinks.length, 'internal links');
    console.log(uniqueLinks.slice(0, 20));
  } catch (e) {
    console.error('Error:', e.message);
  }
  await browser.close();
}

test();