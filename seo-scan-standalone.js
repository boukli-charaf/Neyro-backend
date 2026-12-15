// Standalone SEO scanner using Playwright directly
// Run with: node seo-scan-standalone.js

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SITES = [
  'https://youchoz.com',
  'https://buyini.com',
  'https://aditel-dz.net',
  'https://pyxisagency.com',
  'https://369business-solution.com'
];

const MAX_PAGES = 30;
const CRAWL_DEPTH = 3;

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function normalizeUrl(url) {
  try {
    const u = new URL(url);
    u.hash = '';
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, '');
    u.protocol = 'https:';
    if (u.pathname.length > 1 && u.pathname.endsWith('/')) {
      u.pathname = u.pathname.slice(0, -1);
    }
    u.pathname = u.pathname.replace(/(^|\/)index\.(html?|htm|php|asp|aspx)$/i, '/');
    if ((u.protocol === 'https:' && u.port === '443') || (u.protocol === 'http:' && u.port === '80')) {
      u.port = '';
    }
    if (u.search) {
      const params = new URLSearchParams(u.search);
      const trackingParams = [
        'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
        'fbclid', 'gclid', 'msclkid', 'dclid', 'yclid',
        'ref', 'source', 'medium', 'campaign',
        '_ga', '_gl', 'mc_cid', 'mc_eid'
      ];
      for (const tp of trackingParams) {
        params.delete(tp);
      }
      const sorted = Array.from(params.entries()).sort((a, b) => a[0].localeCompare(b[0]));
      u.search = sorted.length ? '?' + new URLSearchParams(sorted).toString() : '';
    }
    return u.toString();
  } catch {
    return null;
  }
}

function isSameHost(url, host) {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '') === host.replace(/^www\./, '');
  } catch {
    return false;
  }
}

async function discoverPages(browser, origin, hostname, maxPages) {
  const cleanHost = hostname.replace(/^www\./, '');
  const context = await browser.newContext();
  const discovered = new Set();
  const visited = new Set();
  const queue = [{ url: origin, depth: 0 }];
  
  discovered.add(normalizeUrl(origin));
  visited.add(normalizeUrl(origin));

  try {
    while (queue.length > 0 && discovered.size < maxPages) {
      const batch = queue.splice(0, 6);
      await Promise.all(
        batch.map(async ({ url, depth }) => {
          if (depth >= CRAWL_DEPTH) return;
          const page = await context.newPage();
          try {
            await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
            await sleep(500);
          } catch {
            await page.close();
            return;
          }
          
          // Extract links from nav/header/footer first
          const regions = await page.$$eval('nav, header, footer', (els) => 
            els.map(el => el.outerHTML)
          );
          
          const scanHtml = async (html, raw) => {
            const linkMatches = html.matchAll(/<a[^>]+href=["']([^"']+)["']/gi);
            for (const m of linkMatches) {
              try {
                const u = new URL(m[1], origin);
                if (!isSameHost(u.toString(), cleanHost)) continue;
                u.hash = '';
                const norm = normalizeUrl(u.toString());
                if (!norm || visited.has(norm)) continue;
                if (/\.(pdf|zip|gz|tar|rar|7z|png|jpe?g|gif|svg|webp|ico|mp4|mp3|wav|avi|mov|docx?|xlsx?|pptx?|csv)$/i.test(norm)) continue;
                if (/(\/wp-admin|\/wp-login|\/login|\/signin|\/cart|\/checkout|\/replytocom|\/feed|\?replytocom|[\?&](replytocom|utm_|fbclid|gclid|ref|share)=)/i.test(norm)) continue;
                visited.add(norm);
                discovered.add(norm);
                queue.push({ url: u.toString(), depth: depth + 1 });
              } catch {
                // ignore
              }
            }
          };
          
          for (const r of regions) await scanHtml(r, 'nav');
          const bodyHtml = await page.content();
          await scanHtml(bodyHtml, 'body');
          
          await page.close();
        })
      );
    }
  } finally {
    await context.close();
  }
  
  return Array.from(discovered);
}

async function analyzePage(page, url, hostname) {
  try {
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
    const status = response?.status() ?? 0;
    const html = await page.content();
    const title = await page.title() || '';
    
    // Extract metadata
    const description = await page.$eval('meta[name="description"]', el => el.getAttribute('content') || '').catch(() => '');
    const h1 = await page.$eval('h1', el => el.textContent?.trim() || null).catch(() => null);
    const canonical = await page.$eval('link[rel="canonical"]', el => el.getAttribute('href') || null).catch(() => null);
    const metaRobots = await page.$eval('meta[name="robots"]', el => el.getAttribute('content') || null).catch(() => null);
    
    // Open Graph
    const ogTags = {};
    const ogElements = await page.$$('meta[property^="og:"], meta[name^="og:"]').catch(() => []);
    for (const el of ogElements) {
      const property = await el.getAttribute('property') || await el.getAttribute('name');
      const content = await el.getAttribute('content');
      if (property && content) ogTags[property] = content;
    }
    
    // Schema.org
    const hasSchema = html.includes('application/ld+json');
    
    // FAQ questions
    const faqQuestions = [];
    const jsonLdMatches = html.match(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
    for (const raw of jsonLdMatches) {
      const inner = raw.replace(/<\/?script[^>]*>/gi, '').trim();
      if (!inner) continue;
      try {
        const parsed = JSON.parse(inner);
        collectFaqFromJsonLd(parsed, faqQuestions);
      } catch {}
    }
    
    // H2/H3 FAQ headings
    const headingMatches = html.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi) || [];
    const faqRegex = /faq|frequently asked|q&a|questions|help|support/i;
    for (const match of headingMatches) {
      const innerText = match.replace(/<[^>]+>/g, '').trim();
      if (faqRegex.test(innerText) && innerText.length < 160 && innerText.length >= 3) {
        faqQuestions.push(innerText);
      }
    }
    
    // FAQ sections
    const faqSectionMatches = html.match(/<(details|section|div)[^>]*(faq|questions|q&a)[^>]*>([\s\S]*?)<\/\1>/gi) || [];
    for (const match of faqSectionMatches) {
      const innerQuestions = match.match(/<(summary|dt|h[34]|strong|b)[^>]*>([\s\S]*?)<\/\1>/gi) || [];
      for (const qMatch of innerQuestions) {
        const qText = qMatch.replace(/<[^>]+>/g, '').trim();
        if (qText.length < 200 && qText.length >= 5) faqQuestions.push(qText);
      }
    }
    
    // Dedupe
    const uniqueFaq = [...new Set(faqQuestions.map(q => q.toLowerCase().trim()))].map(q => faqQuestions.find(f => f.toLowerCase().trim() === q));
    
    // Word count
    const text = await page.evaluate(() => document.body.innerText || '').catch(() => '');
    const wordCount = text ? text.trim().split(/\s+/).filter(Boolean).length : 0;
    
    // H2 count
    const h2Count = await page.$$eval('h2', els => els.length).catch(() => 0);
    
    // Score calculation (simplified)
    let score = 100;
    if (!title) score -= 15;
    else if (title.length < 30 || title.length > 60) score -= 8;
    if (!description) score -= 8;
    else if (description.length < 120 || description.length > 160) score -= 5;
    if (!h1) score -= 10;
    if (!canonical) score -= 5;
    if (metaRobots?.toLowerCase().includes('noindex')) score -= 20;
    if (!ogTags['og:title']) score -= 5;
    if (!hasSchema) score -= 3;
    
    return {
      url,
      slug: new URL(url).pathname.replace(/\/+$/, '') || '/',
      status,
      checkStatus: 'ok',
      title,
      titleLength: title.length,
      titleMatch: false, // Would need brand detection
      description,
      descriptionLength: description.length,
      descriptionMatch: false,
      h1,
      canonical,
      canonicalMatch: canonical?.includes(hostname) || false,
      metaRobots,
      hasNoindex: metaRobots?.toLowerCase().includes('noindex') || false,
      ogTags,
      hasOpenGraph: Boolean(ogTags['og:title']),
      hasSchema,
      wordCount,
      h2Count,
      faqQuestions: uniqueFaq,
      internalLinks: [],
      internalLinkCount: 0,
      score: Math.max(0, Math.min(100, score)),
    };
  } catch (err) {
    console.error(`  Failed to analyze ${url}:`, err.message);
    return null;
  }
}

function collectFaqFromJsonLd(node, questions) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectFaqFromJsonLd(item, questions);
    return;
  }
  const obj = node;
  const type = obj['@type'];
  const typeStr = Array.isArray(type) ? type.join(',') : (typeof type === 'string' ? type : '');
  if (typeStr.toLowerCase().includes('question')) {
    const q = obj['name'] ?? obj['question'];
    if (typeof q === 'string' && q.trim()) questions.push(q.trim());
  }
  if (typeStr.toLowerCase().includes('faqpage')) {
    collectFaqFromJsonLd(obj['mainEntity'], questions);
  }
  for (const value of Object.values(obj)) {
    if (value && typeof value === 'object') collectFaqFromJsonLd(value, questions);
  }
}

async function runScan(hostname) {
  console.log(`\n=== Scanning ${hostname} ===`);
  const origin = `https://${hostname}`;
  const browser = await chromium.launch({ headless: true });
  
  try {
    // Discover pages
    console.log('  Discovering pages...');
    const pages = await discoverPages(browser, origin, hostname, MAX_PAGES);
    console.log(`  Found ${pages.length} pages`);
    
    // Analyze pages
    const context = await browser.newContext();
    const results = [];
    
    for (let i = 0; i < pages.length; i++) {
      const url = pages[i];
      console.log(`  Analyzing (${i+1}/${pages.length}): ${url}`);
      const page = await context.newPage();
      const result = await analyzePage(page, url, hostname);
      await page.close();
      if (result) results.push(result);
    }
    
    await context.close();
    
    // Aggregate
    const totalScore = results.length > 0 
      ? Math.round(results.reduce((sum, r) => sum + r.score, 0) / results.length) 
      : 0;
    const grade = totalScore >= 90 ? 'A' : totalScore >= 80 ? 'B' : totalScore >= 70 ? 'C' : totalScore >= 60 ? 'D' : totalScore >= 40 ? 'E' : 'F';
    const allFaq = [...new Set(results.flatMap(r => r.faqQuestions))];
    
    const result = {
      hostname,
      url: origin,
      analyzedAt: new Date().toISOString(),
      pageCount: results.length,
      pages: results,
      sitemapUrl: null, // Would need separate sitemap check
      faq: {
        detected: allFaq.length > 0,
        questionCount: allFaq.length,
        questions: allFaq,
        source: allFaq.length > 0 ? 'Content analysis + JSON-LD' : 'Not detected'
      },
      checks: [], // Simplified
      issues: [],
      score: totalScore,
      grade,
    };
    
    // Save
    const dir = path.join(__dirname, 'docs/chapter5/seo_results');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const filename = path.join(dir, `${hostname.replace(/[^a-z0-9]/gi, '_')}.json`);
    fs.writeFileSync(filename, JSON.stringify(result, null, 2));
    console.log(`  ✅ Score: ${totalScore}, Grade: ${grade}, FAQ: ${allFaq.length}, Saved to ${filename}`);
    
    return result;
  } finally {
    await browser.close();
  }
}

async function main() {
  for (const site of SITES) {
    await runScan(site.replace('https://', ''));
    console.log('\n--- Waiting 10s ---\n');
    await sleep(10000);
  }
  console.log('\n✅ All scans complete!');
  process.exit(0);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});