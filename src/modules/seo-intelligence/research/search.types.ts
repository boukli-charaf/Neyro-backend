export type SearchEngine = 'google' | 'bing' | 'duckduckgo';
export type DeviceType = 'desktop' | 'mobile';
export type SearchCollectionStatus =
  | 'SUCCESS'
  | 'NO_RESULTS'
  | 'BLOCKED'
  | 'CAPTCHA'
  | 'RATE_LIMITED'
  | 'PARSE_FAILED'
  | 'NETWORK_ERROR'
  | 'UNSUPPORTED'
  | 'PROVIDER_UNAVAILABLE';

export interface SearchRequest {
  query: string;
  engine?: SearchEngine;
  location?: string;
  language?: string;
  device?: DeviceType;
  maxResults?: number;
}

export interface SearchResultItem {
  position: number;
  rankGroup?: number;
  rankAbsolute?: number;
  title: string;
  url: string;
  domain: string;
  snippet?: string;
  resultType?: string;
  isTargetDomain?: boolean;
}

export interface SearchFeature {
  featureType: string;
  position?: number;
  title?: string;
  url?: string;
  domain?: string;
}

export interface SearchResult {
  query: string;
  engine: string;
  location?: string;
  language?: string;
  device?: string;
  retrievedAt: Date;
  results: SearchResultItem[];
  features: SearchFeature[];
  status: SearchCollectionStatus;
  errorMessage?: string;
  providerRequestId?: string;
}

export interface WebSearchCrawler {
  search(params: SearchRequest): Promise<SearchResult>;
  checkAvailability(): Promise<boolean>;
}
