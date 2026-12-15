export interface SearchConsoleProperty {
  property: string;
  propertyType: string;
  permission: string;
}

export interface SearchAnalyticsParams {
  property: string;
  startDate: string;
  endDate: string;
  dimensions?: Array<
    'date' | 'query' | 'page' | 'country' | 'device' | 'searchAppearance'
  >;
  dimensionFilters?: Record<string, string>;
  rowLimit?: number;
}

export interface SearchAnalyticsRow {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface SearchAnalyticsResult {
  success: boolean;
  status: string;
  rows?: SearchAnalyticsRow[];
  totalClicks?: number;
  totalImpressions?: number;
  averageCtr?: number;
  averagePosition?: number;
  errorMessage?: string;
  hasData: boolean;
}

export interface GscOAuthTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
}

export interface SearchConsoleConnectionInfo {
  id: string;
  websiteId: string;
  property: string;
  propertyType: string;
  status: string;
  connectedAt?: Date;
  lastSyncAt?: Date;
}
