import { Injectable, Logger } from '@nestjs/common';
import {
  DiscoveredBacklink,
  BacklinkDiscoveryResult,
  DiscoveryMethod,
  FollowStatus,
} from '../backlink-discovery.types';
import { CrawleeWebSearchCrawler } from './crawlee-web-search.provider';

@Injectable()
export class CrawleeBacklinkDiscoveryService {
  readonly name = 'crawlee-backlink-discovery';
  private readonly logger = new Logger(CrawleeBacklinkDiscoveryService.name);

  constructor(private readonly searchCrawler: CrawleeWebSearchCrawler) {}

  async discoverBacklinks(params: {
    targetDomain: string;
    brandName: string;
    location?: string;
    language?: string;
    maxQueries?: number;
  }): Promise<BacklinkDiscoveryResult> {
    const {
      targetDomain,
      brandName,
      location,
      language = 'en',
      maxQueries = 10,
    } = params;
    const discovered: DiscoveredBacklink[] = [];
    const seen = new Set<string>();

    const queries = this.generateDiscoveryQueries(
      targetDomain,
      brandName,
      maxQueries,
    );

    for (const query of queries) {
      try {
        const result = await this.searchCrawler.search({
          query,
          location,
          language,
          maxResults: 10,
        });

        if (result.status !== 'SUCCESS') {
          continue;
        }

        for (const item of result.results) {
          if (item.domain === targetDomain) continue;

          const key = `${item.url}-${targetDomain}`;
          if (seen.has(key)) continue;
          seen.add(key);

          const hasLink =
            item.snippet?.toLowerCase().includes(targetDomain.toLowerCase()) ||
            item.title?.toLowerCase().includes(targetDomain.toLowerCase());

          discovered.push({
            sourceUrl: item.url,
            sourceDomain: item.domain,
            targetUrl: `https://${targetDomain}`,
            targetDomain,
            anchorText: item.title,
            followStatus: 'UNKNOWN',
            discoveryMethod: 'SEARCH_RESULT',
            verified: false,
            retrievedAt: new Date(),
          });
        }
      } catch (err) {
        this.logger.warn(
          `Backlink discovery failed for query "${query}": ${(err as Error).message}`,
        );
      }
    }

    return {
      backlinks: discovered,
      status: 'SUCCESS',
      discoveredAt: new Date(),
    };
  }

  private generateDiscoveryQueries(
    domain: string,
    brand: string,
    max: number,
  ): string[] {
    const queries: string[] = [
      `"${domain}"`,
      `"${brand}"`,
      `"${domain}" -site:${domain}`,
      `"${brand}" -site:${domain}`,
    ];

    if (queries.length < max) {
      queries.push(
        `"${brand}" article`,
        `"${brand}" interview`,
        `"${brand}" news`,
      );
    }

    return queries.slice(0, max);
  }
}
