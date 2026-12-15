import { Injectable, Logger } from '@nestjs/common';
import { BrowserContext, Page } from 'playwright';
import { gunzipSync } from 'zlib';
import { assertPublicUrl } from 'src/shared/utils/ssrf-guard';
import { BrowserManagerService } from 'src/modules/browser-scanner/infrastructure/playwright/services/browser-manager.service';

export type SitemapStatus =
  | 'FOUND'
  | 'MISSING'
  | 'INVALID'
  | 'NOT_IN_ROBOTS'
  | 'BLOCKED';

export interface DiscoveredPage {
  url: string;
  source: 'SITEMAP' | 'CRAWL' | 'BOTH';
  lastmod?: string | null;
}

export interface CrawlCoverage {
  pagesDiscovered: number;
  pagesCrawled: number;
  pagesSkipped: number;
  skipReasons: Record<string, number>;
  limitHit: boolean;
  sitemapUrls: number;
  crawlUrls: number;
  urlsInSitemapNotReachable: number;
  urlsFoundByCrawlNotInSitemap: number;
  sitemapErrors: number;
}

export interface DiscoveryResult {
  sitemapUrl: string | null;
  sitemapStatus: SitemapStatus;
  robotsFound: boolean;
  pages: DiscoveredPage[];
  coverage: CrawlCoverage;
}

const FETCH_TIMEOUT_MS = 8000;
const CRAWL_CONCURRENCY = 6;
const CRAWL_DEPTH = 3;
const DEFAULT_SITEMAP_PATHS = [
  '/sitemap.xml',
  '/sitemap_index.xml',
  '/sitemap-index.xml',
  '/wp-sitemap.xml',
  '/sitemap/sitemap.xml',
];

const SKIP_EXT = /\.(pdf|zip|gz|tar|rar|7z|png|jpe?g|gif|svg|webp|ico|mp4|mp3|wav|avi|mov|docx?|xlsx?|pptx?|csv)$/i;
const JUNK = /(\/wp-admin|\/wp-login|\/login|\/signin|\/cart|\/checkout|\/replytocom|\/feed|\?replytocom|[\?&](replytocom|utm_|fbclid|gclid|ref|share)=)/i;

// Skip deep category/listing pages that are just pagination or category filters
const DEEP_CATEGORY = /\/annonces\/location-(villa|bungalow|studio|local)\/[a-z-]+$/i;

type FetchResult = { status: 'ok' | 'notfound' | 'blocked'; text: string };

@Injectable()
export class PageDiscoveryService {
  private readonly logger = new Logger(PageDiscoveryService.name);

  constructor(private readonly browserManager: BrowserManagerService) {}

  async discover(
    origin: string,
    hostname: string,
    maxPages: number,
  ): Promise<DiscoveryResult> {
    const cleanHost = hostname.replace(/^www\./, '');
    const sameSite = (u: URL) => u.hostname.replace(/^www\./, '') === cleanHost;

    // (a) Sitemap — a bonus seed source. Never fails the crawl.
    const robots = await this.fetchRobots(origin);
    const candidates = new Set<string>(DEFAULT_SITEMAP_PATHS.map((p) => `${origin}${p}`));
    for (const line of robots.sitemaps) {
      try {
        candidates.add(new URL(line, origin).toString());
      } catch {
        // ignore malformed
      }
    }

    const sitemapUrls = new Map<string, string | null>();
    let sitemapUrl: string | null = null;
    let anyValid = false;
    let sawNotFound = false;
    let sawBlocked = false;
    let sitemapErrors = 0;

    for (const candidate of candidates) {
      const parsed = await this.parseSitemap(candidate, maxPages, new Set());
      if (parsed.found) {
        sitemapUrl = candidate;
        anyValid = true;
        for (const [u, lm] of parsed.urls) if (!sitemapUrls.has(u)) sitemapUrls.set(u, lm);
      } else if (parsed.status === 'notfound') sawNotFound = true;
      else if (parsed.status === 'blocked') { sawBlocked = true; sitemapErrors++; }
      if (anyValid) break;
    }

    // (b) Playwright-rendered internal link crawl - discovers JS-rendered links
    const context = await this.browserManager.createIsolatedContext();
    let crawlUrls: Set<string>;
    try {
      crawlUrls = await this.crawlInternalLinksRendered(context, origin, cleanHost, maxPages);
    } finally {
      await context.close().catch(() => {});
    }

    // Merge (dedupe + normalize, same site only), mark source.
    // Crawl-discovered pages go FIRST: they are actually linked from the site
    // (homepage, FAQ, contact, product pages...), while a sitemap can contain
    // thousands of programmatic listing URLs that would otherwise consume the
    // whole maxPages budget and crowd them out.
    const sitemapNorms = new Set<string>();
    for (const u of sitemapUrls.keys()) {
      const n = this.normalize(u);
      if (n) sitemapNorms.add(n);
    }

    const pages: DiscoveredPage[] = [];
    const seen = new Set<string>();
    let urlsInSitemapNotReachable = 0;
    let urlsFoundByCrawlNotInSitemap = 0;

    for (const url of crawlUrls) {
      if (seen.has(url)) continue;
      seen.add(url);
      const inSitemap = sitemapNorms.has(url);
      pages.push({ url, source: inSitemap ? 'BOTH' : 'CRAWL' });
      if (!inSitemap) urlsFoundByCrawlNotInSitemap++;
      if (pages.length >= maxPages) break;
    }
    for (const [url, lastmod] of sitemapUrls) {
      const norm = this.normalize(url);
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      const inCrawl = crawlUrls.has(norm);
      pages.push({ url, source: inCrawl ? 'BOTH' : 'SITEMAP', lastmod });
      if (!inCrawl) urlsInSitemapNotReachable++;
      if (pages.length >= maxPages) break;
    }

    let sitemapStatus: SitemapStatus;
    if (anyValid) {
      sitemapStatus = robots.sitemaps.length === 0 ? 'NOT_IN_ROBOTS' : 'FOUND';
    } else if (sawBlocked && !sawNotFound) {
      sitemapStatus = 'BLOCKED'; // couldn't verify — do NOT call it missing
    } else if (robots.found) {
      sitemapStatus = 'INVALID'; // robots present, sitemap referenced but unusable
    } else {
      sitemapStatus = 'MISSING'; // 404 on all common locations + no robots
    }

    const coverage: CrawlCoverage = {
      pagesDiscovered: pages.length,
      pagesCrawled: 0, // Will be updated by the scan job
      pagesSkipped: 0,
      skipReasons: {},
      limitHit: pages.length >= maxPages,
      sitemapUrls: sitemapUrls.size,
      crawlUrls: crawlUrls.size,
      urlsInSitemapNotReachable,
      urlsFoundByCrawlNotInSitemap,
      sitemapErrors,
    };

    return { sitemapUrl, sitemapStatus, robotsFound: robots.found, pages, coverage };
  }

  /** BFS internal link crawl using Playwright-rendered DOM. Nav/header/footer links are queued first. */
  private async crawlInternalLinksRendered(
    context: BrowserContext,
    origin: string,
    cleanHost: string,
    maxPages: number,
  ): Promise<Set<string>> {
    const out = new Set<string>();
    const visited = new Set<string>();
    const queue: Array<{ url: string; depth: number }> = [{ url: origin, depth: 0 }];
    const normalizedOrigin = this.normalize(origin) ?? origin;
    visited.add(normalizedOrigin);
    out.add(normalizedOrigin); // Include the starting page

    const page = await context.newPage();
    
    // Block only heavy media resources to speed up crawling, keep CSS/JS for rendering
    await page.route('**/*.{png,jpg,jpeg,gif,svg,webp,ico,woff,woff2,ttf,eot,otf}', route => route.abort());
    
    try {
      while (queue.length > 0 && out.size < maxPages) {
        const batch = queue.splice(0, CRAWL_CONCURRENCY);
        this.logger.log(`Crawl queue: ${queue.length}, out: ${out.size}, processing batch of ${batch.length}`);
        await Promise.all(
          batch.map(async ({ url, depth }) => {
            if (depth >= CRAWL_DEPTH) {
              this.logger.log(`Skipping ${url} - depth ${depth} >= ${CRAWL_DEPTH}`);
              return;
            }
            try {
              this.logger.log(`Navigating to ${url} (depth ${depth})`);
              await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
              await page.waitForTimeout(500); // Wait for JS to render links
              this.logger.log(`Loaded ${url}`);
            } catch (err) {
              this.logger.warn(`Failed to load ${url}: ${(err as Error).message}`);
              return; // Skip failed pages
            }
            const same = (u: URL) => u.hostname.replace(/^www\./, '') === cleanHost;
            const links = await this.extractLinksRendered(page, origin, same);
            this.logger.log(`Found ${links.length} links on ${url}`);
            // Nav/header/footer first.
            const priority = links.filter((l) => /nav|header|footer|menu/i.test(l.raw));
            const rest = links.filter((l) => !/nav|header|footer|menu/i.test(l.raw));
            for (const l of [...priority, ...rest]) {
              if (out.size >= maxPages) break;
              const norm = this.normalize(l.url);
              this.logger.log(`  Checking link: ${l.url} -> normalized: ${norm}`);
              if (!norm || visited.has(norm)) {
                this.logger.log(`    Skipping: ${!norm ? 'no norm' : 'already visited'}`);
                continue;
              }
              const path = new URL(norm).pathname;
              if (SKIP_EXT.test(norm) || JUNK.test(norm) || DEEP_CATEGORY.test(path)) {
                this.logger.log(`    Skipping: SKIP_EXT=${SKIP_EXT.test(norm)}, JUNK=${JUNK.test(norm)}, DEEP_CATEGORY=${DEEP_CATEGORY.test(path)}`);
                continue;
              }
              visited.add(norm);
              out.add(norm);
              queue.push({ url: l.url, depth: depth + 1 });
              this.logger.log(`    Added to queue: ${norm}`);
            }
          }),
        );
        if (batch.length === 0) break;
      }
    } finally {
      await page.close().catch(() => {});
    }
    return out;
  }

  private async extractLinksRendered(
    page: Page,
    origin: string,
    same: (u: URL) => boolean,
  ): Promise<Array<{ url: string; raw: string }>> {
    const out: Array<{ url: string; raw: string }> = [];
    
    // Get links from nav/header/footer regions first
    const regions = await page.$$eval('nav, header, footer', (els) => 
      els.map(el => el.outerHTML)
    );
    
    const scan = async (chunk: string, raw: string) => {
      // Simple regex extraction from HTML chunk
      const linkMatches = chunk.matchAll(/<a[^>]+href=["']([^"']+)["']/gi);
      for (const m of linkMatches) {
        try {
          const u = new URL(m[1], origin);
          if (!same(u)) continue;
          u.hash = '';
          out.push({ url: u.toString(), raw });
        } catch {
          // ignore
        }
      }
    };
    
    for (const r of regions) await scan(r, 'nav');
    
    // Then scan the full body
    const bodyHtml = await page.content();
    await scan(bodyHtml, 'body');
    
    return out;
  }

  private async fetchRobots(
    origin: string,
  ): Promise<{ found: boolean; sitemaps: string[] }> {
    const res = await this.fetchText(`${origin}/robots.txt`);
    if (res.status !== 'ok') return { found: false, sitemaps: [] };
    const sitemaps: string[] = [];
    for (const line of res.text.split(/\r?\n/)) {
      const m = line.match(/^\s*sitemap:\s*(.+)$/i);
      if (m) sitemaps.push(m[1].trim());
    }
    return { found: true, sitemaps };
  }

  private async parseSitemap(
    url: string,
    maxPages: number,
    visited: Set<string>,
  ): Promise<{ found: boolean; status: 'ok' | 'notfound' | 'blocked'; urls: Map<string, string | null> }> {
    const urls = new Map<string, string | null>();
    if (visited.has(url) || visited.size > 20) return { found: false, status: 'blocked', urls };
    visited.add(url);

    const res = await this.fetchText(url, true);
    if (res.status === 'notfound') return { found: false, status: 'notfound', urls };
    if (res.status === 'blocked') return { found: false, status: 'blocked', urls };
    const xml = res.text;

    if (/<sitemapindex/i.test(xml)) {
      const locs = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((m) => m[1]);
      for (const loc of locs) {
        const sub = await this.parseSitemap(loc, maxPages, visited);
        for (const [u, lm] of sub.urls) if (!urls.has(u)) urls.set(u, lm);
        if (urls.size >= maxPages) break;
      }
      return { found: urls.size > 0, status: 'ok', urls };
    }

    const blocks = xml.split(/<url>/i).slice(1);
    for (const block of blocks) {
      const locM = block.match(/<loc>\s*([^<]+?)\s*<\/loc>/i);
      if (!locM) continue;
      const lmM = block.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/i);
      const u = locM[1].trim();
      if (u) urls.set(u, lmM ? lmM[1].trim() : null);
      if (urls.size >= maxPages) break;
    }
    return { found: urls.size > 0, status: 'ok', urls };
  }

  private async fetchText(url: string, gzipOk = false): Promise<FetchResult> {
    try {
      await assertPublicUrl(url);
    } catch {
      return { status: 'blocked', text: '' };
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) NeyroBot/1.0 (+https://neyro.com/bot)',
          Accept: 'text/html,application/xhtml+xml,application/xml,text/plain,*/*',
        },
      });
      if (res.status === 404) return { status: 'notfound', text: '' };
      if (!res.ok) return { status: 'blocked', text: '' }; // 403/5xx/etc → blocked, not missing
      const buf = Buffer.from(await res.arrayBuffer());
      if (gzipOk && buf[0] === 0x1f && buf[1] === 0x8b) {
        return { status: 'ok', text: gunzipSync(buf).toString('utf8') };
      }
      return { status: 'ok', text: buf.toString('utf8') };
    } catch (err) {
      this.logger.debug(`fetchText failed for ${url}: ${(err as Error).message}`);
      return { status: 'blocked', text: '' }; // timeout / network → blocked
    } finally {
      clearTimeout(timer);
    }
  }

  private normalize(url: string): string | null {
    try {
      const u = new URL(url);
      // Remove fragment
      u.hash = '';
      // Normalize hostname: lowercase, remove www
      u.hostname = u.hostname.toLowerCase().replace(/^www\./, '');
      // Normalize protocol to https
      u.protocol = 'https:';
      // Normalize path: remove trailing slash except for root
      if (u.pathname.length > 1 && u.pathname.endsWith('/')) {
        u.pathname = u.pathname.slice(0, -1);
      }
      // Remove index.html, index.htm, default.aspx, etc.
      u.pathname = u.pathname.replace(/(^|\/)index\.(html?|htm|php|asp|aspx)$/i, '/');
      // Remove default ports
      if ((u.protocol === 'https:' && u.port === '443') || (u.protocol === 'http:' && u.port === '80')) {
        u.port = '';
      }
      // Sort query parameters for consistency, remove tracking params
      if (u.search) {
        const params = new URLSearchParams(u.search);
        // Remove common tracking parameters
        const trackingParams = [
          'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
          'fbclid', 'gclid', 'msclkid', 'dclid', 'yclid',
          'ref', 'source', 'medium', 'campaign',
          '_ga', '_gl', 'mc_cid', 'mc_eid'
        ];
        for (const tp of trackingParams) {
          params.delete(tp);
        }
        // Sort remaining params
        const sorted = Array.from(params.entries()).sort((a, b) => a[0].localeCompare(b[0]));
        u.search = sorted.length ? '?' + new URLSearchParams(sorted).toString() : '';
      }
      return u.toString();
    } catch {
      return null;
    }
  }
}