import { Injectable, Logger } from '@nestjs/common';
import { GotScrapingHttpClient } from 'crawlee';
import * as cheerio from 'cheerio';
import {
  SearchRequest,
  SearchResult,
  SearchCollectionStatus,
} from '../search.types';

@Injectable()
export class CrawleeWebSearchCrawler {
  readonly name = 'crawlee-web-search';
  readonly status = 'configured';

  private readonly logger = new Logger(CrawleeWebSearchCrawler.name);
  private readonly httpClient: GotScrapingHttpClient;
  private readonly maxResults: number;
  private lastRequestAt = 0;
  private readonly minIntervalMs = 1500;

  constructor() {
    this.httpClient = new GotScrapingHttpClient();
    this.maxResults = 20;
  }

  async search(params: SearchRequest): Promise<SearchResult> {
    const {
      query,
      location,
      language = 'en',
      device = 'desktop',
      maxResults,
    } = params;
    const retrievedAt = new Date();
    const limit = Math.min(maxResults ?? this.maxResults, this.maxResults);

    try {
      await this.throttle();
      const response = await this.httpClient.sendRequest({
        url: this.buildUrl(query, location),
        method: 'GET',
        headers: { 'user-agent': this.userAgent(device) },
      });

      const body = (response.body ?? '').toString();

      if (response.statusCode === 202 || body.includes('anomaly')) {
        await this.throttle();
        const retry = await this.httpClient.sendRequest({
          url: this.buildUrl(query, location),
          method: 'GET',
          headers: { 'user-agent': this.userAgent(device) },
        });
        const retryBody = (retry.body ?? '').toString();
        if (retry.statusCode === 202 || retryBody.includes('anomaly')) {
          return this.buildResult(
            query,
            location,
            language,
            device,
            retrievedAt,
            [],
            [],
            'BLOCKED',
            'Search engine returned an anomaly challenge.',
          );
        }
        return this.parseAndBuild(
          query,
          location,
          language,
          device,
          retrievedAt,
          retryBody,
          limit,
        );
      }

      return this.parseAndBuild(
        query,
        location,
        language,
        device,
        retrievedAt,
        body,
        limit,
      );
    } catch (err) {
      this.logger.error(
        `Web search failed for "${query}": ${(err as Error).message}`,
      );
      return this.buildResult(
        query,
        location,
        language,
        device,
        retrievedAt,
        [],
        [],
        'NETWORK_ERROR',
        (err as Error).message,
      );
    }
  }

  async checkAvailability(): Promise<boolean> {
    return true;
  }

  private async parseAndBuild(
    query: string,
    location: string | undefined,
    language: string,
    device: string,
    retrievedAt: Date,
    body: string,
    limit: number,
  ): Promise<SearchResult> {
    const { results, features } = this.parse(body, limit);
    return this.buildResult(
      query,
      location,
      language,
      device,
      retrievedAt,
      results,
      features,
      results.length ? 'SUCCESS' : 'NO_RESULTS',
    );
  }

  private parse(
    body: string,
    limit: number,
  ): { results: SearchResult['results']; features: SearchResult['features'] } {
    const $ = cheerio.load(body);
    const results: SearchResult['results'] = [];
    const features: SearchResult['features'] = [];

    $('.result').each((_, el) => {
      if (results.length >= limit) return false;
      const anchor = $(el).find('.result__a');
      const title = anchor.text().trim();
      const href = anchor.attr('href') ?? '';
      const snippet = $(el).find('.result__snippet').text().trim();
      const url = this.extractUrl(href);
      if (!title || !url) return;

      let domain = '';
      try {
        domain = new URL(url).hostname.replace(/^www\./, '');
      } catch {
        return;
      }

      results.push({
        position: results.length + 1,
        title,
        url,
        domain,
        snippet,
        resultType: 'organic',
        isTargetDomain: false,
      });
    });

    return { results, features };
  }

  private extractUrl(href: string): string | null {
    try {
      if (href.includes('uddg=')) {
        const uddg = new URL(href, 'https://duckduckgo.com').searchParams.get(
          'uddg',
        );
        return uddg ?? null;
      }
      if (href.startsWith('//')) return `https:${href}`;
      if (href.startsWith('http')) return href;
      return null;
    } catch {
      return null;
    }
  }

  private buildUrl(query: string, location?: string): string {
    const params = new URLSearchParams({ q: query });
    const region = this.mapRegion(location);
    if (region) params.set('kl', region);
    return `https://html.duckduckgo.com/html/?${params.toString()}`;
  }

  private mapRegion(location?: string): string | undefined {
    if (!location) return undefined;
    const normalized = location.toLowerCase();
    if (normalized.includes('alger')) return 'dz-dz';
    if (normalized.includes('france') || normalized.includes('french'))
      return 'fr-fr';
    if (normalized.includes('canada')) return 'ca-en';
    if (normalized.includes('united kingdom') || normalized.includes('uk'))
      return 'uk-en';
    if (normalized.includes('germany')) return 'de-de';
    if (normalized.includes('spain')) return 'es-es';
    return undefined;
  }

  private userAgent(device: string): string {
    if (device === 'mobile') {
      return 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
    }
    return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
  }

  private async throttle(): Promise<void> {
    const now = Date.now();
    const elapsed = now - this.lastRequestAt;
    if (elapsed < this.minIntervalMs) {
      await new Promise((resolve) =>
        setTimeout(resolve, this.minIntervalMs - elapsed),
      );
    }
    this.lastRequestAt = Date.now();
  }

  private buildResult(
    query: string,
    location: string | undefined,
    language: string,
    device: string,
    retrievedAt: Date,
    results: SearchResult['results'],
    features: SearchResult['features'],
    status: SearchCollectionStatus,
    errorMessage?: string,
  ): SearchResult {
    return {
      query,
      engine: 'duckduckgo',
      location,
      language,
      device,
      retrievedAt,
      results,
      features,
      status,
      errorMessage,
    };
  }
}
