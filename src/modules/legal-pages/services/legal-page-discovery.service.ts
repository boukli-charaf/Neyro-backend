import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { LegalPageRepository } from '../repositories/legal-page.repository';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { WebsiteRepository } from 'src/modules/websites/repositories/website.repository';
import { LegalPageType } from '@prisma/client';

const PRIVACY_ANCHOR_PATTERNS = [
  /privacy\s*policy/i,
  /privacy\s*notice/i,
  /data\s*privacy/i,
  /data\s*protection/i,
  /politique\s*de\s*confidentialit/i,
  /donn[eé]es\s*personnelles/i,
];

const TERMS_ANCHOR_PATTERNS = [
  /terms\s*(of\s*service|and\s*conditions|of\s*use)/i,
  /terms\s*&\s*conditions/i,
  /terms\s*conditions/i,
  /legal\s*terms?/i,
  /conditions\s*g[eé]n[eé]rales/i,
  /cgu\b/i,
];

const COOKIE_ANCHOR_PATTERNS = [
  /cookie\s*policy/i,
  /cookie\s*notice/i,
  /politique\s*de\s*cookies/i,
];

const REFUND_ANCHOR_PATTERNS = [
  /refund\s*policy/i,
  /refunds?/i,
  /cancellation\s*policy/i,
  /returns?\s*(and|&)\s*refunds?/i,
  /subscription\s*cancellation/i,
];

const KNOWN_PATH_PATTERNS = [
  '/privacy',
  '/privacy-policy',
  '/privacy_policy',
  '/privacy-notice',
  '/data-privacy',
  '/legal/privacy',
  '/politique-de-confidentialite',
  '/terms',
  '/terms-of-service',
  '/terms-conditions',
  '/terms-of-use',
  '/legal/terms',
  '/cgu',
  '/cookie-policy',
  '/cookie-notice',
  '/refund',
  '/refund-policy',
  '/cancellation',
  '/returns',
];

@Injectable()
export class LegalPageDiscoveryService {
  private readonly logger = new Logger(LegalPageDiscoveryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly scanRepository: ScanRepository,
    private readonly websiteRepository: WebsiteRepository,
  ) {}

  async discoverFromScan(scanId: string): Promise<void> {
    const scan = await this.scanRepository.findById(scanId);
    if (!scan) return;

    const website = await this.websiteRepository.findById(scan.websiteId);
    if (!website) return;

    const origin = website.normalizedUrl;
    const hostname = website.domain;

    const events = await this.prisma.scanEvent.findMany({
      where: { scanId },
    });

    const typedEvents = events.map((e) => ({
      ...e,
      metadata: (e.metadata ?? null) as Record<string, unknown> | null,
    })) as Array<{ type: string; metadata: Record<string, unknown> | null }>;

    const pageUrls = this.extractPageUrls(typedEvents, origin);
    const candidates = this.collectCandidates(
      typedEvents,
      pageUrls,
      origin,
      hostname,
    );

    await this.prisma.$transaction(async (tx) => {
      await tx.legalPage.deleteMany({ where: { scanId } });

      for (const candidate of candidates) {
        const httpStatus = await this.fetchPageStatus(candidate.url);
        if (httpStatus && httpStatus >= 200 && httpStatus < 400) {
          const pageType = this.determinePageType(candidate);
          if (pageType) {
            await tx.legalPage.create({
              data: {
                scanId,
                pageType,
                discoveredUrl: candidate.url,
                discoverySource: candidate.source,
                confidence: candidate.confidence,
                pageTitle: candidate.title,
                httpStatus,
                finalUrl: candidate.url,
                metadata: {
                  anchorText: candidate.anchorText,
                  pathPattern: candidate.pathPattern,
                } as any,
              },
            });
          }
        }
      }
    });
  }

  async findByScanId(scanId: string) {
    return this.prisma.legalPage.findMany({
      where: { scanId },
      orderBy: { discoveredAt: 'desc' },
    });
  }

  private extractPageUrls(
    events: Array<{ type: string; metadata: Record<string, unknown> | null }>,
    origin: string,
  ): string[] {
    const urls: string[] = [];
    const seen = new Set<string>();

    for (const ev of events) {
      if (ev.type !== 'PAGE_LOADED') continue;
      const meta = ev.metadata;
      const url = typeof meta?.url === 'string' ? meta.url : '';
      if (!url || !url.startsWith(origin)) continue;
      const normalized = url.replace(/\/+$/, '') || '/';
      if (!seen.has(normalized)) {
        seen.add(normalized);
        urls.push(normalized);
      }
    }

    if (urls.length === 0) {
      urls.push(origin);
    }

    return urls;
  }

  private collectCandidates(
    events: Array<{ type: string; metadata: Record<string, unknown> | null }>,
    pageUrls: string[],
    origin: string,
    hostname: string,
  ): Array<{
    url: string;
    source: string;
    confidence: number;
    title?: string;
    anchorText?: string;
    pathPattern?: string;
  }> {
    const candidates: Array<{
      url: string;
      source: string;
      confidence: number;
      title?: string;
      anchorText?: string;
      pathPattern?: string;
    }> = [];

    const seenUrls = new Set<string>();

    for (const url of pageUrls) {
      const path = new URL(url).pathname;
      const lowerPath = path.toLowerCase();

      for (const pattern of KNOWN_PATH_PATTERNS) {
        if (lowerPath.includes(pattern)) {
          const pageType = this.pathToPageType(pattern);
          if (pageType && !seenUrls.has(url)) {
            seenUrls.add(url);
            candidates.push({
              url,
              source: 'path-pattern',
              confidence: 0.8,
              pathPattern: pattern,
            });
          }
          break;
        }
      }
    }

    for (const ev of events) {
      if (ev.type !== 'NETWORK_REQUEST') continue;
      const meta = ev.metadata;
      const url = typeof meta?.url === 'string' ? meta.url : '';
      if (!url) continue;

      const lowerUrl = url.toLowerCase();
      for (const pattern of KNOWN_PATH_PATTERNS) {
        if (lowerUrl.includes(pattern)) {
          const pageType = this.pathToPageType(pattern);
          if (pageType && !seenUrls.has(url)) {
            seenUrls.add(url);
            candidates.push({
              url,
              source: 'network-request',
              confidence: 0.7,
              pathPattern: pattern,
            });
          }
          break;
        }
      }
    }

    return candidates;
  }

  private pathToPageType(pattern: string): LegalPageType | null {
    if (pattern.includes('privacy')) return LegalPageType.PRIVACY_POLICY;
    if (pattern.includes('terms') || pattern.includes('cgu'))
      return LegalPageType.TERMS_CONDITIONS;
    if (pattern.includes('cookie')) return LegalPageType.COOKIE_POLICY;
    if (
      pattern.includes('refund') ||
      pattern.includes('cancellation') ||
      pattern.includes('return')
    )
      return LegalPageType.REFUND_POLICY;
    return null;
  }

  private determinePageType(candidate: {
    url: string;
    anchorText?: string;
    pathPattern?: string;
  }): LegalPageType | null {
    const url = candidate.url.toLowerCase();
    const anchor = (candidate.anchorText ?? '').toLowerCase();
    const combined = `${url} ${anchor}`;

    if (PRIVACY_ANCHOR_PATTERNS.some((p) => p.test(combined)))
      return LegalPageType.PRIVACY_POLICY;
    if (TERMS_ANCHOR_PATTERNS.some((p) => p.test(combined)))
      return LegalPageType.TERMS_CONDITIONS;
    if (COOKIE_ANCHOR_PATTERNS.some((p) => p.test(combined)))
      return LegalPageType.COOKIE_POLICY;
    if (REFUND_ANCHOR_PATTERNS.some((p) => p.test(combined)))
      return LegalPageType.REFUND_POLICY;

    if (candidate.pathPattern)
      return this.pathToPageType(candidate.pathPattern);
    return null;
  }

  private async fetchPageStatus(url: string): Promise<number | null> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const response = await fetch(url, {
        method: 'HEAD',
        signal: controller.signal as any,
        redirect: 'manual',
      });
      clearTimeout(timeout);
      return response.status;
    } catch {
      return null;
    }
  }
}
