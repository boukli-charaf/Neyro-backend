import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SearchConsoleProvider } from '../../interfaces/search-console.provider';
import {
  SearchConsoleProperty,
  SearchAnalyticsParams,
  SearchAnalyticsResult,
  GscOAuthTokenResponse,
} from '../../../types/search-console.types';
import { SearchConsoleConnectionInfo } from '../../../types/search-console.types';

@Injectable()
export class GoogleSearchConsoleProvider implements SearchConsoleProvider {
  readonly name = 'Google Search Console';
  readonly status = 'configured';

  private readonly logger = new Logger(GoogleSearchConsoleProvider.name);
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;

  constructor(private readonly configService: ConfigService) {
    this.clientId = this.configService.get<string>(
      'GOOGLE_OAUTH_CLIENT_ID',
      '',
    );
    this.clientSecret = this.configService.get<string>(
      'GOOGLE_OAUTH_CLIENT_SECRET',
      '',
    );
    this.redirectUri = this.configService.get<string>(
      'GOOGLE_OAUTH_REDIRECT_URI',
      '',
    );
  }

  async getProperties(accessToken: string): Promise<SearchConsoleProperty[]> {
    const response = await this.get(
      'https://searchconsole.googleapis.com/webmasters/v3/sites',
      accessToken,
    );
    const sites = response.siteEntry ?? response.sites ?? [];
    return sites.map((entry: any) => ({
      property: entry.siteUrl,
      propertyType: entry.siteUrl.startsWith('sc-domain:')
        ? 'DOMAIN'
        : 'URL_PREFIX',
      permission: entry.permissionLevel ?? 'siteOwner',
    }));
  }

  async getSearchAnalytics(
    params: SearchAnalyticsParams,
    accessToken: string,
  ): Promise<SearchAnalyticsResult> {
    const {
      property,
      startDate,
      endDate,
      dimensions,
      dimensionFilters,
      rowLimit = 1000,
    } = params;

    const body: any = { startDate, endDate, rowLimit };
    if (dimensions && dimensions.length > 0) {
      body.dimensions = dimensions;
    }
    if (dimensionFilters && Object.keys(dimensionFilters).length > 0) {
      body.dimensionFilterGroups = [
        {
          filters: Object.entries(dimensionFilters).map(
            ([dimension, expression]) => ({
              dimension,
              expression,
            }),
          ),
        },
      ];
    }

    try {
      const response = await this.post(
        `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/searchAnalytics/query`,
        body,
        accessToken,
      );

      const rows = response.rows ?? [];
      const totalClicks = rows.reduce(
        (sum: number, r: any) => sum + (r.clicks ?? 0),
        0,
      );
      const totalImpressions = rows.reduce(
        (sum: number, r: any) => sum + (r.impressions ?? 0),
        0,
      );
      const averageCtr =
        totalImpressions > 0 ? totalClicks / totalImpressions : 0;
      const averagePosition =
        rows.length > 0
          ? rows.reduce((sum: number, r: any) => sum + (r.position ?? 0), 0) /
            rows.length
          : 0;

      return {
        success: true,
        status: 'SUCCESS',
        rows: rows.map((r: any) => ({
          keys: r.keys ?? [],
          clicks: r.clicks ?? 0,
          impressions: r.impressions ?? 0,
          ctr: r.ctr ?? 0,
          position: r.position ?? 0,
        })),
        totalClicks,
        totalImpressions,
        averageCtr,
        averagePosition,
        hasData: rows.length > 0,
      };
    } catch (err) {
      this.logger.error(
        `GSC Search Analytics failed: ${(err as Error).message}`,
      );
      return {
        success: false,
        status: 'PROVIDER_UNAVAILABLE',
        errorMessage: (err as Error).message,
        hasData: false,
      };
    }
  }

  async checkDataAvailability(
    params: { property: string; startDate: string; endDate: string },
    accessToken: string,
  ): Promise<boolean> {
    try {
      const result = await this.getSearchAnalytics(
        {
          ...params,
          dimensions: ['date'],
          rowLimit: 1,
        },
        accessToken,
      );
      return result.hasData;
    } catch {
      return false;
    }
  }

  async checkConfiguration(): Promise<boolean> {
    return Boolean(this.clientId && this.clientSecret && this.redirectUri);
  }

  buildOAuthUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/webmasters.readonly',
      access_type: 'offline',
      state,
      prompt: 'consent',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async exchangeCodeForToken(code: string): Promise<GscOAuthTokenResponse> {
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: this.redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `OAuth token exchange failed: ${response.status} ${text}`,
      );
    }

    return response.json();
  }

  async refreshAccessToken(
    refreshToken: string,
  ): Promise<GscOAuthTokenResponse> {
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        refresh_token: refreshToken,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        grant_type: 'refresh_token',
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Token refresh failed: ${response.status} ${text}`);
    }

    return response.json();
  }

  private async get(url: string, accessToken: string): Promise<any> {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`GSC GET ${response.status}: ${text}`);
    }
    return response.json();
  }

  private async post(
    url: string,
    body: any,
    accessToken: string,
  ): Promise<any> {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`GSC POST ${response.status}: ${text}`);
    }
    return response.json();
  }
}
