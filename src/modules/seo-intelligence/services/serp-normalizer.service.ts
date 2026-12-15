import { Injectable, Logger } from '@nestjs/common';
import {
  SerpResult,
  SerpOrganicResult,
  SerpFeature,
} from '../types/serp.types';
import { DomainType } from '../types/common';

@Injectable()
export class SerpNormalizerService {
  private readonly logger = new Logger(SerpNormalizerService.name);

  normalize(
    rawProviderData: any,
    params: {
      keyword: string;
      searchEngine: string;
      location?: string;
      language: string;
      device: string;
    },
  ): SerpResult {
    const { keyword, searchEngine, location, language, device } = params;

    const items =
      rawProviderData?.items ?? rawProviderData?.result?.[0]?.items ?? [];
    const organicResults: SerpOrganicResult[] = [];
    const features: SerpFeature[] = [];

    for (const item of items) {
      const type = (item.type ?? '').toLowerCase();
      if (type === 'organic' || type === '') {
        const url = item.url || item.link;
        organicResults.push({
          position:
            item.rank_absolute ?? item.rank_group ?? organicResults.length + 1,
          rankGroup: item.rank_group,
          rankAbsolute: item.rank_absolute,
          title: item.title,
          url,
          domain: this.extractDomain(url),
          snippet: item.description ?? item.snippet,
          resultType: item.type,
          isTargetDomain: false,
        });
      } else {
        features.push({
          featureType: this.mapFeatureType(type),
          position: item.rank_group,
          title: item.title,
          url: item.url,
          domain: item.domain || this.extractDomain(item.url),
        });
      }
    }

    return {
      keyword,
      searchEngine,
      location: location ?? null,
      language,
      device,
      searchedAt: new Date(),
      results: organicResults,
      features,
      resultCount: items.length,
    };
  }

  markTargetDomain(serp: SerpResult, targetDomain: string): SerpResult {
    const cleanTarget = targetDomain.replace(/^www\./, '').toLowerCase();
    const updatedResults = serp.results.map((r) => ({
      ...r,
      isTargetDomain: this.isSameDomain(r.domain, cleanTarget),
    }));

    return {
      ...serp,
      results: updatedResults,
    };
  }

  findTargetRanking(
    serp: SerpResult,
    targetDomain: string,
  ): { position: number; url?: string; found: boolean } | null {
    const cleanTarget = targetDomain.replace(/^www\./, '').toLowerCase();
    for (const result of serp.results) {
      if (this.isSameDomain(result.domain, cleanTarget)) {
        return {
          position: result.position,
          url: result.url,
          found: true,
        };
      }
    }
    return { position: 0, found: false };
  }

  private extractDomain(url: string): string {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }

  private isSameDomain(observed: string, target: string): boolean {
    const cleanObserved = observed.replace(/^www\./, '').toLowerCase();
    return cleanObserved === target || cleanObserved.endsWith(`.${target}`);
  }

  private mapFeatureType(type: string): string {
    const map: Record<string, string> = {
      featured_snippet: 'FEATURED_SNIPPET',
      people_also_ask: 'PEOPLE_ALSO_ASK',
      local_pack: 'LOCAL_PACK',
      knowledge_panel: 'KNOWLEDGE_PANEL',
      image_pack: 'IMAGE_PACK',
      video_pack: 'VIDEO_PACK',
      news_pack: 'NEWS_PACK',
      shopping_pack: 'SHOPPING_PACK',
      top_stories: 'TOP_STORIES',
      recipe_pack: 'RECIPE_PACK',
      sitelinks: 'SITELINKS',
      faq: 'FAQ',
      related_searches: 'RELATED_SEARCHES',
      answer_box: 'ANSWER_BOX',
    };
    return map[type] || type.toUpperCase();
  }
}
