export interface SerpOrganicResult {
  position: number;
  rankGroup?: number;
  rankAbsolute?: number;
  title?: string;
  url: string;
  domain: string;
  snippet?: string;
  resultType?: string;
  isTargetDomain: boolean;
}

export interface SerpFeature {
  featureType: string;
  position?: number;
  title?: string;
  url?: string;
  domain?: string;
}

export interface SerpResult {
  keyword: string;
  searchEngine: string;
  location: string | null;
  language: string | null;
  device: string;
  searchedAt: Date;
  results: SerpOrganicResult[];
  features: SerpFeature[];
  resultCount?: number;
}

export interface SerpSearchParams {
  keyword: string;
  searchEngine?: string;
  location?: string;
  language?: string;
  device?: string;
}

export interface SerpProviderResponse {
  success: boolean;
  status: string;
  data?: SerpResult;
  errorMessage?: string;
  providerRequestId?: string;
}
