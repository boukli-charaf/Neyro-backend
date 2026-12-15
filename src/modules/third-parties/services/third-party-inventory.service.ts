import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { ThirdPartyObservationRepository } from '../repositories/third-party-observation.repository';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';

export interface ThirdPartyInput {
  scanId: string;
  provider: string;
  category: string;
  sourceUrl: string;
  pageUrl: string;
  requestDomain?: string;
  embedType?: string;
  observedBeforeConsent?: boolean;
  observedAfterConsent?: boolean;
  consentRelation?: string;
}

@Injectable()
export class ThirdPartyInventoryService {
  private readonly logger = new Logger(ThirdPartyInventoryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: ThirdPartyObservationRepository,
    private readonly scans: ScanRepository,
  ) {}

  async buildFromScan(scanId: string): Promise<void> {
    const scan = await this.scans.findById(scanId);
    if (!scan) return;

    const events = await this.prisma.scanEvent.findMany({
      where: { scanId, type: { in: ['NETWORK_REQUEST', 'SCRIPT_DETECTED'] } },
    });

    const consentEvents = events.filter(
      (e) => e.type === 'CONSENT_DETECTED' || e.type === 'CONSENT_CHANGED',
    );
    const grantedAt = consentEvents.length
      ? consentEvents.find(
          (e) =>
            (e.metadata as Record<string, unknown> | null)?.state === 'GRANTED',
        )?.occurredAt
      : undefined;

    const seen = new Map<string, ThirdPartyInput>();

    for (const ev of events) {
      if (ev.type !== 'NETWORK_REQUEST' && ev.type !== 'SCRIPT_DETECTED')
        continue;
      const meta = ev.metadata as Record<string, unknown> | null;
      const url = typeof meta?.url === 'string' ? meta.url : '';
      const hostname = typeof meta?.hostname === 'string' ? meta.hostname : '';
      const resourceType =
        typeof meta?.resourceType === 'string' ? meta.resourceType : '';
      const frameUrl = typeof meta?.frameUrl === 'string' ? meta.frameUrl : '';

      if (!hostname) continue;

      const classification = this.classifyThirdParty(
        hostname,
        url,
        resourceType,
      );
      const observedBeforeConsent = grantedAt
        ? ev.occurredAt.getTime() < grantedAt.getTime()
        : false;

      const key = `${hostname}|${classification.category}`;
      const existing = seen.get(key);

      if (!existing) {
        seen.set(key, {
          scanId,
          provider: classification.provider,
          category: classification.category,
          sourceUrl: url,
          pageUrl: frameUrl || url,
          requestDomain: hostname,
          embedType: resourceType,
          observedBeforeConsent,
          observedAfterConsent: !observedBeforeConsent,
          consentRelation: observedBeforeConsent
            ? 'BEFORE_CONSENT'
            : 'AFTER_CONSENT',
        });
      }
    }

    await this.repo.deleteByScanId(scanId);
    for (const input of seen.values()) {
      await this.repo.create(input);
    }
  }

  async getInventory(scanId: string) {
    return this.repo.findByScanId(scanId);
  }

  async getByCategory(scanId: string, category: string) {
    return this.repo.findByScanIdAndCategory(scanId, category);
  }

  private classifyThirdParty(
    hostname: string,
    url: string,
    resourceType: string,
  ): { provider: string; category: string } {
    const lower = hostname.toLowerCase();

    if (/google-analytics|googletagmanager|analytics\.google/.test(lower)) {
      return { provider: 'Google', category: 'analytics' };
    }
    if (/googleadservices|doubleclick|ads\.google|adservice/.test(lower)) {
      return { provider: 'Google', category: 'advertising' };
    }
    if (/facebook\.com|fbcdn\.net|connect\.facebook|fbevents/.test(lower)) {
      return { provider: 'Meta', category: 'advertising' };
    }
    if (
      /hotjar|mouseflow|fullstory|clarity\.ms|segment\.io|amplitude|mixpanel/.test(
        lower,
      )
    ) {
      return { provider: hostname, category: 'analytics' };
    }
    if (/twitter\.com|x\.com|t\.co|linkedin\.com|pinterest\.com/.test(lower)) {
      return { provider: hostname, category: 'social' };
    }
    if (/youtube|vimeo/.test(lower)) {
      return { provider: hostname, category: 'video' };
    }
    if (/maps\.google|googleapis\.com\/maps/.test(lower)) {
      return { provider: 'Google', category: 'maps' };
    }
    if (/chat\.|intercom|zendesk|crisp|tawk/.test(lower)) {
      return { provider: hostname, category: 'chat' };
    }
    if (/stripe|paypal|adyen|braintree/.test(lower)) {
      return { provider: hostname, category: 'payment' };
    }
    if (/fonts\.googleapis|fonts\.gstatic|typekit|fonts\.net/.test(lower)) {
      return { provider: hostname, category: 'fonts' };
    }
    if (/cloudflare|fastly|akamai|cdn/.test(lower)) {
      return { provider: hostname, category: 'cdn' };
    }
    if (resourceType === 'font') {
      return { provider: hostname, category: 'fonts' };
    }
    if (
      resourceType === 'image' &&
      !/\.(jpg|jpeg|png|gif|svg|webp)$/i.test(url)
    ) {
      return { provider: hostname, category: 'other' };
    }

    return { provider: hostname, category: 'other' };
  }
}
