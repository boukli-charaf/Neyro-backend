import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BacklinkProvider } from '../../interfaces/backlink.provider';
import {
  BacklinkResearchParams,
  BacklinkProviderResponse,
} from '../../../types/backlink.types';
import { Backlink, ReferringDomain } from '../../../types/backlink.types';

@Injectable()
export class DataForSeoBacklinkProvider implements BacklinkProvider {
  readonly name = 'DataForSEO';
  readonly status = 'configured';

  private readonly logger = new Logger(DataForSeoBacklinkProvider.name);
  private readonly baseUrl: string;
  private readonly login: string;
  private readonly password: string;

  constructor(private readonly configService: ConfigService) {
    this.baseUrl = this.configService.get<string>(
      'DATAFORSEO_BASE_URL',
      'https://api.dataforseo.com/v3',
    );
    this.login = this.configService.get<string>('DATAFORSEO_LOGIN', '');
    this.password = this.configService.get<string>('DATAFORSEO_PASSWORD', '');
  }

  async getBacklinks(
    params: BacklinkResearchParams,
  ): Promise<BacklinkProviderResponse> {
    if (!this.login || !this.password) {
      return {
        success: false,
        status: 'PROVIDER_NOT_CONFIGURED',
        errorMessage: 'DataForSEO credentials are not configured.',
      };
    }

    const { domain, limit = 100 } = params;

    try {
      const response = await this.post('/backlinks/backlinks/live', {
        target: domain,
        limit,
      });

      const tasks = response.tasks ?? [];
      const backlinks: Backlink[] = [];
      const referringDomainMap = new Map<string, ReferringDomain>();

      for (const task of tasks) {
        if (task.status_code !== 20000) {
          continue;
        }
        for (const result of task.result ?? []) {
          for (const item of result.items ?? []) {
            const sourceUrl = item.source_url ?? item.url;
            const sourceDomain = this.extractDomain(sourceUrl);
            const targetUrl = item.target_url ?? `https://${domain}`;
            const targetDomain = domain;

            const backlink: Backlink = {
              sourceUrl,
              sourceDomain,
              targetUrl,
              targetDomain,
              anchorText: item.anchor_text ?? item.anchor,
              followStatus: item.nofollow ? 'nofollow' : 'follow',
              firstSeenAt: item.first_seen
                ? new Date(item.first_seen)
                : undefined,
              lastSeenAt: item.last_seen ? new Date(item.last_seen) : undefined,
              status: 'AVAILABLE',
              domainType: this.classifyDomainType(sourceDomain, item),
              provider: this.name,
              providerRecordId: item.backlink_id ?? item.id,
              retrievedAt: new Date(),
            };
            backlinks.push(backlink);

            const existing = referringDomainMap.get(sourceDomain);
            if (existing) {
              existing.backlinkCount++;
              if (
                item.last_seen &&
                new Date(item.last_seen) > new Date(existing.lastSeenAt ?? 0)
              ) {
                existing.lastSeenAt = new Date(item.last_seen);
              }
            } else {
              referringDomainMap.set(sourceDomain, {
                domain: sourceDomain,
                domainType: backlink.domainType,
                authorityMetric: item.domain_rank ?? item.domain_authority,
                backlinkCount: 1,
                firstSeenAt: item.first_seen
                  ? new Date(item.first_seen)
                  : undefined,
                lastSeenAt: item.last_seen
                  ? new Date(item.last_seen)
                  : undefined,
                provider: this.name,
                retrievedAt: new Date(),
              });
            }
          }
        }
      }

      return {
        success: true,
        status: 'SUCCESS',
        backlinks,
        referringDomains: Array.from(referringDomainMap.values()),
        totalBacklinks: backlinks.length,
        totalReferringDomains: referringDomainMap.size,
      };
    } catch (err) {
      this.logger.error(
        `DataForSEO backlinks failed for "${domain}": ${(err as Error).message}`,
      );
      return {
        success: false,
        status: 'PROVIDER_UNAVAILABLE',
        errorMessage: (err as Error).message,
      };
    }
  }

  async checkConfiguration(): Promise<boolean> {
    return Boolean(this.login && this.password);
  }

  private extractDomain(url: string): string {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }

  private classifyDomainType(domain: string, item: any): string {
    const domainLower = domain.toLowerCase();
    if (domainLower.endsWith('.gov') || domainLower.endsWith('.gov.uk'))
      return 'GOVERNMENT';
    if (domainLower.endsWith('.edu') || domainLower.endsWith('.edu.uk'))
      return 'EDUCATIONAL';
    if (domainLower.includes('news') || domainLower.includes('press'))
      return 'NEWS';
    if (item.category === 'news') return 'NEWS';
    if (item.category === 'blog') return 'BLOG';
    if (item.category === 'forum') return 'FORUM';
    if (item.category === 'directory') return 'DIRECTORY';
    if (item.category === 'social') return 'SOCIAL';
    return 'UNKNOWN';
  }

  private async post(path: string, body: any): Promise<any> {
    const url = `${this.baseUrl}${path}`;
    const auth = Buffer.from(`${this.login}:${this.password}`).toString(
      'base64',
    );

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`DataForSEO API error ${response.status}: ${text}`);
    }

    return response.json();
  }
}
