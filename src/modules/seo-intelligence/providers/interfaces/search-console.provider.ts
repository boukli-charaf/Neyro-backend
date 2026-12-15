import type {
  SearchConsoleProperty,
  SearchAnalyticsParams,
  SearchAnalyticsResult,
  GscOAuthTokenResponse,
} from '../../types/search-console.types';
export type {
  SearchConsoleProperty,
  SearchAnalyticsParams,
  SearchAnalyticsResult,
  GscOAuthTokenResponse,
} from '../../types/search-console.types';

export interface SearchConsoleProvider {
  readonly name: string;
  readonly status: string;

  getProperties(accessToken: string): Promise<SearchConsoleProperty[]>;
  getSearchAnalytics(
    params: SearchAnalyticsParams,
    accessToken: string,
  ): Promise<SearchAnalyticsResult>;
  checkDataAvailability(
    params: { property: string; startDate: string; endDate: string },
    accessToken: string,
  ): Promise<boolean>;
  checkConfiguration(): Promise<boolean>;
}
