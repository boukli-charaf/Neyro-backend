import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SerpProvider } from '../../interfaces/serp.provider';
import {
  SerpSearchParams,
  SerpProviderResponse,
} from '../../../types/serp.types';
import {
  SerpResult,
  SerpOrganicResult,
  SerpFeature,
} from '../../../types/serp.types';

@Injectable()
export class DataForSeoSerpProvider implements SerpProvider {
  readonly name = 'DataForSEO';
  readonly status = 'configured';

  private readonly logger = new Logger(DataForSeoSerpProvider.name);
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

  async search(params: SerpSearchParams): Promise<SerpProviderResponse> {
    if (!this.login || !this.password) {
      return {
        success: false,
        status: 'NOT_CONFIGURED',
        errorMessage: 'DataForSEO credentials are not configured.',
      };
    }

    const {
      keyword,
      searchEngine = 'google',
      location,
      language = 'en',
      device = 'desktop',
    } = params;

    try {
      const task = this.buildTask(
        keyword,
        searchEngine,
        location,
        language,
        device,
      );
      const response = await this.post('/serp/google/organic/live/advanced', {
        tasks: [task],
      });

      if (!response.tasks?.[0]?.result?.[0]?.items) {
        return {
          success: false,
          status: 'NO_RESULTS',
          errorMessage: 'No SERP results returned.',
          providerRequestId: response.tasks?.[0]?.id,
        };
      }

      const serpResult = this.normalize(
        response.tasks[0].result[0],
        keyword,
        searchEngine,
        location,
        language,
        device,
      );
      return {
        success: true,
        status: 'SUCCESS',
        data: serpResult,
        providerRequestId: response.tasks[0].id,
      };
    } catch (err) {
      this.logger.error(
        `DataForSEO SERP failed for "${keyword}": ${(err as Error).message}`,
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

  private buildTask(
    keyword: string,
    searchEngine: string,
    location: string | undefined,
    language: string,
    device: string,
  ) {
    const depth = 100;
    const os = device === 'mobile' ? 'android' : 'windows';
    return {
      keyword,
      depth,
      location_name: location || 'United States',
      language_name: language,
      device,
      os,
      se_type: searchEngine === 'google' ? 'google' : searchEngine,
    };
  }

  private normalize(
    raw: any,
    keyword: string,
    searchEngine: string,
    location: string | undefined,
    language: string,
    device: string,
  ): SerpResult {
    const items = raw.items ?? [];
    const organicResults: SerpOrganicResult[] = [];
    const features: SerpFeature[] = [];

    for (const item of items) {
      if (item.type === 'organic') {
        organicResults.push({
          position:
            item.rank_absolute ?? item.rank_group ?? organicResults.length + 1,
          rankGroup: item.rank_group,
          rankAbsolute: item.rank_absolute,
          title: item.title,
          url: item.url,
          domain: this.extractDomain(item.url),
          snippet: item.description,
          resultType: item.type,
          isTargetDomain: false,
        });
      } else {
        features.push({
          featureType: this.normalizeFeatureType(item.type),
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

  private extractDomain(url: string): string {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }

  private normalizeFeatureType(type: string): string {
    const mapping: Record<string, string> = {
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
      twitter: 'TWITTER',
      faq: 'FAQ',
      related_searches: 'RELATED_SEARCHES',
      answer_box: 'ANSWER_BOX',
    };
    return mapping[type] || type.toUpperCase();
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
