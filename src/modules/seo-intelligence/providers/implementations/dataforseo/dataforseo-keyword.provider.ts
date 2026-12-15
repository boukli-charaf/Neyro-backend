import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { KeywordProvider } from '../../interfaces/keyword.provider';
import {
  KeywordIdeasParams,
  KeywordProviderResponse,
} from '../../../types/keyword.types';
import { KeywordIdea } from '../../../types/keyword.types';

@Injectable()
export class DataForSeoKeywordProvider implements KeywordProvider {
  readonly name = 'DataForSEO';
  readonly status = 'configured';

  private readonly logger = new Logger(DataForSeoKeywordProvider.name);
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

  async generateIdeas(
    params: KeywordIdeasParams,
  ): Promise<KeywordProviderResponse> {
    if (!this.login || !this.password) {
      return {
        success: false,
        status: 'NOT_CONFIGURED',
        errorMessage: 'DataForSEO credentials are not configured.',
      };
    }

    const {
      seedKeywords,
      seedUrl,
      keywordUrlSeed,
      location = 'United States',
      language = 'en',
      limit = 100,
    } = params;

    try {
      const tasks: any[] = [];

      if (seedKeywords && seedKeywords.length > 0) {
        for (const seed of seedKeywords.slice(0, 5)) {
          tasks.push(this.buildKeywordTask(seed, location, language, limit));
        }
      }

      if (seedUrl) {
        tasks.push(this.buildUrlTask(seedUrl, location, language, limit));
      }

      if (keywordUrlSeed) {
        tasks.push(
          this.buildKeywordUrlTask(
            keywordUrlSeed.keyword,
            keywordUrlSeed.url,
            location,
            language,
            limit,
          ),
        );
      }

      if (tasks.length === 0) {
        return {
          success: false,
          status: 'INVALID_REQUEST',
          errorMessage: 'No seed keywords or URLs provided.',
        };
      }

      const response = await this.post(
        '/keywords_data/google/keyword_ideas/live',
        { tasks },
      );
      const results = this.normalize(response, location, language);

      return {
        success: true,
        status: 'SUCCESS',
        ideas: results,
      };
    } catch (err) {
      this.logger.error(
        `DataForSEO keyword ideas failed: ${(err as Error).message}`,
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

  private buildKeywordTask(
    keyword: string,
    location: string,
    language: string,
    limit: number,
  ) {
    return {
      keyword,
      location_name: location,
      language_name: language,
      limit,
      filters: [],
    };
  }

  private buildUrlTask(
    url: string,
    location: string,
    language: string,
    limit: number,
  ) {
    return {
      url,
      location_name: location,
      language_name: language,
      limit,
      filters: [],
    };
  }

  private buildKeywordUrlTask(
    keyword: string,
    url: string,
    location: string,
    language: string,
    limit: number,
  ) {
    return {
      keyword,
      url,
      location_name: location,
      language_name: language,
      limit,
      filters: [],
    };
  }

  private normalize(
    response: any,
    location: string,
    language: string,
  ): KeywordIdea[] {
    const tasks = response.tasks ?? [];
    const ideas: KeywordIdea[] = [];
    const seen = new Set<string>();

    for (const task of tasks) {
      for (const result of task.result ?? []) {
        for (const item of result.items ?? []) {
          const keywordText = item.keyword;
          if (!keywordText || seen.has(keywordText.toLowerCase())) continue;
          seen.add(keywordText.toLowerCase());

          ideas.push({
            keyword: keywordText,
            avgMonthlySearches:
              item.keyword_info?.search_volume ?? item.search_volume,
            competition: item.keyword_info?.competition,
            competitionIndex: item.keyword_info?.competition_index,
            location,
            language,
            provider: 'DataForSEO',
            retrievedAt: new Date(),
          });
        }
      }
    }

    return ideas;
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
