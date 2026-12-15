import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { PrivacyClaimRepository } from '../repositories/privacy-claim.repository';
import { PrivacyConsistencyFindingRepository } from '../repositories/privacy-consistency-finding.repository';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { WebsiteRepository } from 'src/modules/websites/repositories/website.repository';

interface PrivacyClaimExtracted {
  topic: string;
  textExcerpt: string;
  confidence: number;
  extractionMethod: string;
}

interface ConsistencyCheck {
  claimTopic: string;
  runtimeProviders: string[];
  status: 'MATCH' | 'MISMATCH' | 'NO_DATA';
  severity: string;
  title: string;
  description: string;
  recommendation?: string;
  evidence?: Record<string, unknown>;
}

const PRIVACY_TOPIC_KEYWORDS: Record<string, string[]> = {
  analytics: [
    'analytics',
    'google analytics',
    'statistics',
    'usage data',
    'behavior',
  ],
  advertising: [
    'advertising',
    'ads',
    'ad network',
    'advertising partner',
    'targeted',
  ],
  marketing: ['marketing', 'promotional', 'newsletter', 'email marketing'],
  social: ['social media', 'social network', 'facebook', 'twitter', 'linkedin'],
  sharing: [
    'share',
    'disclosure',
    'third party',
    'processor',
    'service provider',
  ],
  retention: ['retention', 'retain', 'storage period', 'keep', 'delete'],
  contact: ['contact', 'email', 'phone', 'address', 'contact form'],
  account: ['account', 'login', 'profile', 'username'],
  ip_address: ['ip address', 'ip-address', 'internet protocol'],
  device: ['device', 'browser', 'operating system', 'device identifier'],
  identifiers: ['cookie', 'identifier', 'unique id', 'tracking'],
  cookies: ['cookie', 'cookies', 'local storage'],
};

@Injectable()
export class PrivacyConsistencyService {
  private readonly logger = new Logger(PrivacyConsistencyService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly claimRepo: PrivacyClaimRepository,
    private readonly findingRepo: PrivacyConsistencyFindingRepository,
    private readonly scans: ScanRepository,
    private readonly websites: WebsiteRepository,
  ) {}

  async analyzeScan(scanId: string): Promise<void> {
    const scan = await this.scans.findById(scanId);
    if (!scan) return;

    const website = await this.websites.findById(scan.websiteId);
    if (!website) return;

    const legalPages = await this.prisma.legalPage.findMany({
      where: { scanId, pageType: 'PRIVACY_POLICY' },
    });

    if (legalPages.length === 0) {
      return;
    }

    const privacyPolicyUrl = legalPages[0].discoveredUrl;
    const claims = await this.extractPrivacyClaims(scanId, privacyPolicyUrl);

    await this.claimRepo.deleteByScanId(scanId);
    for (const claim of claims) {
      await this.claimRepo.create({
        scanId,
        sourceUrl: privacyPolicyUrl,
        textExcerpt: claim.textExcerpt,
        topic: claim.topic,
        confidence: claim.confidence,
        extractionMethod: claim.extractionMethod,
      });
    }

    const runtimeProviders = await this.collectRuntimeProviders(scanId);
    const findings = this.compareClaimsToRuntime(claims, runtimeProviders);

    await this.findingRepo.deleteByScanId(scanId);
    for (const finding of findings) {
      await this.findingRepo.create({
        scanId,
        claimTopic: finding.claimTopic,
        runtimeProviders: finding.runtimeProviders,
        status: finding.status,
        severity: finding.severity,
        title: finding.title,
        description: finding.description,
        recommendation: finding.recommendation,
        evidence: finding.evidence,
      });
    }
  }

  async getPrivacyConsistency(scanId: string) {
    const claims = await this.claimRepo.findByScanId(scanId);
    const findings = await this.findingRepo.findByScanId(scanId);

    return {
      claims,
      findings,
    };
  }

  private async extractPrivacyClaims(
    scanId: string,
    policyUrl: string,
  ): Promise<PrivacyClaimExtracted[]> {
    const claims: PrivacyClaimExtracted[] = [];

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(policyUrl, {
        signal: controller.signal as any,
      });
      clearTimeout(timeout);

      if (!response.ok) return claims;

      const text = await response.text();
      const lowerText = text.toLowerCase();

      for (const [topic, keywords] of Object.entries(PRIVACY_TOPIC_KEYWORDS)) {
        for (const keyword of keywords) {
          const idx = lowerText.indexOf(keyword);
          if (idx >= 0) {
            const start = Math.max(0, idx - 50);
            const end = Math.min(text.length, idx + 150);
            const excerpt = text.slice(start, end).replace(/\s+/g, ' ').trim();

            claims.push({
              topic,
              textExcerpt: excerpt,
              confidence: 0.6,
              extractionMethod: 'keyword-match',
            });
            break;
          }
        }
      }
    } catch (err) {
      this.logger.warn(
        `Privacy claim extraction failed: ${(err as Error).message}`,
      );
    }

    return claims;
  }

  private async collectRuntimeProviders(scanId: string): Promise<string[]> {
    const trackers = await this.prisma.scanTracker.findMany({
      where: { scanId },
      include: { tracker: true },
    });

    const providers = new Set<string>();
    for (const st of trackers) {
      if (st.tracker.provider) {
        providers.add(st.tracker.provider.toLowerCase());
      }
    }

    const cookies = await this.prisma.scanCookie.findMany({
      where: { scanId },
      include: { cookie: true },
    });

    for (const sc of cookies) {
      if (sc.cookie.domain) {
        providers.add(sc.cookie.domain.toLowerCase());
      }
    }

    return Array.from(providers);
  }

  private compareClaimsToRuntime(
    claims: PrivacyClaimExtracted[],
    runtimeProviders: string[],
  ): ConsistencyCheck[] {
    const findings: ConsistencyCheck[] = [];

    const topicToProviders: Record<string, string[]> = {
      analytics: [
        'google',
        'googletagmanager',
        'hotjar',
        'mixpanel',
        'segment',
        'amplitude',
        'clarity',
        'mouseflow',
        'fullstory',
      ],
      advertising: [
        'google',
        'doubleclick',
        'facebook',
        'meta',
        'criteo',
        'adroll',
        'appsFlyer',
      ],
      social: ['twitter', 'x.com', 'linkedin', 'pinterest', 'facebook'],
      cookies: ['_ga', '_gid', '_gat', '_fbp', '_fbc'],
    };

    for (const claim of claims) {
      const expectedProviders = topicToProviders[claim.topic] ?? [];
      const matchedProviders = runtimeProviders.filter((p) => {
        return expectedProviders.some((ep) => p.includes(ep.toLowerCase()));
      });

      if (matchedProviders.length > 0 && claim.confidence > 0.5) {
        findings.push({
          claimTopic: claim.topic,
          runtimeProviders: matchedProviders,
          status: 'MATCH',
          severity: 'LOW',
          title: `Privacy policy mentions ${claim.topic} - runtime matches`,
          description: `The privacy policy references ${claim.topic} and runtime observations detected related providers: ${matchedProviders.join(', ')}.`,
          recommendation: undefined,
        });
      } else if (
        expectedProviders.length > 0 &&
        matchedProviders.length === 0
      ) {
        const unexpectedProviders = runtimeProviders.filter((p) => {
          return !Object.values(topicToProviders)
            .flat()
            .some((ep) => p.includes(ep.toLowerCase()));
        });

        if (unexpectedProviders.length > 0 && claim.confidence > 0.7) {
          findings.push({
            claimTopic: claim.topic,
            runtimeProviders: unexpectedProviders,
            status: 'MISMATCH',
            severity: 'MEDIUM',
            title: `Potential privacy-policy/runtime mismatch for ${claim.topic}`,
            description: `The privacy policy mentions ${claim.topic} but the runtime detected unexpected providers that may not be covered: ${unexpectedProviders.slice(0, 5).join(', ')}.`,
            recommendation:
              'Review privacy policy to ensure all detected data processors are disclosed.',
            evidence: {
              claimExcerpt: claim.textExcerpt,
              unexpectedProviders,
            },
          });
        }
      }
    }

    return findings;
  }
}
