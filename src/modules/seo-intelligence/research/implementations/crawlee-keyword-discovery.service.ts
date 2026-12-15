import { Injectable, Logger } from '@nestjs/common';
import {
  KeywordIdea,
  KeywordDiscoveryResult,
} from '../keyword-discovery.types';
import { CrawleeWebSearchCrawler } from './crawlee-web-search.provider';
import { KeywordSpecificityService } from '../../services/keyword-specificity.service';

@Injectable()
export class CrawleeKeywordDiscoveryService {
  readonly name = 'crawlee-keyword-discovery';
  private readonly logger = new Logger(CrawleeKeywordDiscoveryService.name);

  constructor(
    private readonly searchCrawler: CrawleeWebSearchCrawler,
    private readonly specificityService: KeywordSpecificityService,
  ) {}

  async discoverKeywords(params: {
    seedKeywords: string[];
    location?: string;
    language?: string;
    websiteTopics?: string[];
  }): Promise<KeywordDiscoveryResult> {
    const {
      seedKeywords,
      location,
      language = 'en',
      websiteTopics = [],
    } = params;
    const discovered: KeywordIdea[] = [];
    const seen = new Set<string>();

    const addKeyword = (
      keyword: string,
      source: KeywordIdea['source'],
      sourceQuery?: string,
      sourceUrl?: string,
    ) => {
      const normalized = keyword.toLowerCase().trim();
      if (!normalized || seen.has(normalized)) return;
      seen.add(normalized);

      discovered.push({
        keyword: keyword.trim(),
        source,
        sourceUrl,
        sourceQuery,
        location,
        language,
        intent: this.classifyIntent(keyword),
        confidence: 0.6,
        retrievedAt: new Date(),
        ...this.specificityService.compute(keyword.trim(), language),
      });
    };

    for (const seed of seedKeywords) {
      try {
        const result = await this.searchCrawler.search({
          query: seed,
          location,
          language,
          maxResults: 10,
        });

        if (result.status === 'SUCCESS') {
          for (const item of result.results) {
            addKeyword(item.title, 'SERP_RESULT', seed, item.url);
            if (item.snippet) {
              this.extractTermsFromText(item.snippet, seed).forEach((term) =>
                addKeyword(term, 'SERP_RESULT', seed, item.url),
              );
            }
          }

          for (const feature of result.features) {
            if (feature.featureType === 'PEOPLE_ALSO_ASK' && feature.title) {
              addKeyword(feature.title, 'PAA', seed, feature.url);
            }
          }
        }
      } catch (err) {
        this.logger.warn(
          `Keyword discovery failed for seed "${seed}": ${(err as Error).message}`,
        );
      }
    }

    for (const topic of websiteTopics) {
      const variations = this.generateTopicVariations(topic);
      for (const variation of variations) {
        addKeyword(variation, 'DERIVED', topic);
      }
    }

    return {
      keywords: discovered.slice(0, 100),
      status: 'SUCCESS',
      discoveredAt: new Date(),
    };
  }

  private extractTermsFromText(text: string, seed: string): string[] {
    const terms: string[] = [];
    const words = text.split(/[\s,.;:!?]+/);
    const seedWords = seed.toLowerCase().split(/\s+/);

    for (let i = 0; i < words.length - 1; i++) {
      const bigram = `${words[i]} ${words[i + 1]}`.toLowerCase();
      if (bigram.length > 5 && !seedWords.every((w) => bigram.includes(w))) {
        terms.push(bigram);
      }
    }

    return terms.slice(0, 10);
  }

  private generateTopicVariations(topic: string): string[] {
    const variations = [
      topic,
      `best ${topic}`,
      `${topic} services`,
      `${topic} near me`,
      `${topic} pricing`,
      `how to ${topic}`,
      `what is ${topic}`,
    ];
    return variations;
  }

  private classifyIntent(
    keyword: string,
  ):
    | 'INFORMATIONAL'
    | 'COMMERCIAL'
    | 'TRANSACTIONAL'
    | 'NAVIGATIONAL'
    | 'LOCAL'
    | 'UNKNOWN' {
    const lower = keyword.toLowerCase();
    if (
      lower.startsWith('what is') ||
      lower.startsWith('how to') ||
      lower.startsWith('why ')
    )
      return 'INFORMATIONAL';
    if (
      lower.includes('near me') ||
      lower.includes(' in ') ||
      lower.includes(' prix ')
    )
      return 'LOCAL';
    if (
      lower.includes('buy') ||
      lower.includes('price') ||
      lower.includes('cost') ||
      lower.includes('book')
    )
      return 'TRANSACTIONAL';
    if (
      lower.includes('best') ||
      lower.includes('top') ||
      lower.includes('review')
    )
      return 'COMMERCIAL';
    return 'UNKNOWN';
  }
}
