import { Injectable, Logger } from '@nestjs/common';
import {
  DigitalPrSignal,
  DigitalPrDiscoveryResult,
  DigitalPrSourceType,
  DigitalPrSignalType,
} from '../digital-pr.types';
import { CrawleeWebSearchCrawler } from './crawlee-web-search.provider';

@Injectable()
export class CrawleeDigitalPrDiscoveryService {
  readonly name = 'crawlee-digital-pr-discovery';
  private readonly logger = new Logger(CrawleeDigitalPrDiscoveryService.name);

  constructor(private readonly searchCrawler: CrawleeWebSearchCrawler) {}

  async discoverSignals(params: {
    brandName: string;
    domain: string;
    location?: string;
    language?: string;
    maxQueries?: number;
  }): Promise<DigitalPrDiscoveryResult> {
    const {
      brandName,
      domain,
      location,
      language = 'en',
      maxQueries = 10,
    } = params;
    const signals: DigitalPrSignal[] = [];
    const seen = new Set<string>();

    const queries = this.generateDiscoveryQueries(
      brandName,
      domain,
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
          if (item.domain === domain) continue;

          const key = item.url;
          if (seen.has(key)) continue;
          seen.add(key);

          const sourceType = this.classifySourceType(
            item.domain,
            item.resultType,
          );
          const signalType = this.classifySignalType(item, domain, brandName);

          signals.push({
            brandId: domain,
            sourceUrl: item.url,
            sourceDomain: item.domain,
            sourceType,
            signalType,
            targetUrl: item.snippet
              ?.toLowerCase()
              .includes(domain.toLowerCase())
              ? `https://${domain}`
              : undefined,
            anchorText: item.title,
            verified: false,
            confidence: 0.5,
            discoveredAt: new Date(),
            evidence: {
              query,
              snippet: item.snippet,
              title: item.title,
            },
          });
        }
      } catch (err) {
        this.logger.warn(
          `Digital PR discovery failed for query "${query}": ${(err as Error).message}`,
        );
      }
    }

    return {
      signals,
      status: 'SUCCESS',
      discoveredAt: new Date(),
    };
  }

  private generateDiscoveryQueries(
    brand: string,
    domain: string,
    max: number,
  ): string[] {
    const queries = [
      `"${brand}"`,
      `"${brand}" Algeria`,
      `"${brand}" article`,
      `"${brand}" interview`,
      `"${brand}" partnership`,
      `"${brand}" collaboration`,
      `site:linkedin.com "${brand}"`,
      `site:youtube.com "${brand}"`,
    ];

    return queries.slice(0, max);
  }

  private classifySourceType(
    domain: string,
    resultType?: string,
  ): DigitalPrSourceType {
    if (domain.includes('news') || domain.includes('press')) return 'NEWS';
    if (domain.includes('blog')) return 'BLOG';
    if (domain.includes('forum')) return 'FORUM';
    if (
      domain.includes('linkedin') ||
      domain.includes('youtube') ||
      domain.includes('instagram')
    )
      return 'SOCIAL';
    return 'EDITORIAL';
  }

  private classifySignalType(
    item: { title?: string; snippet?: string },
    domain: string,
    brand: string,
  ): DigitalPrSignalType {
    const text = `${item.title || ''} ${item.snippet || ''}`.toLowerCase();
    const hasLink = text.includes(domain.toLowerCase());
    const hasMention = text.includes(brand.toLowerCase());

    if (!hasMention) return 'UNLINKED_MENTION';
    if (hasLink) return 'LINKED_MENTION';
    return 'UNLINKED_MENTION';
  }
}
