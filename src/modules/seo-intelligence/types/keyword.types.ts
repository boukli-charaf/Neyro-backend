export interface KeywordIdea {
  id?: string;
  keyword: string;
  avgMonthlySearches?: number;
  competition?: string;
  competitionIndex?: number;
  location?: string;
  language?: string;
  provider: string;
  retrievedAt: Date;
  specificityScore?: number;
  specificityLevel?:
    | 'TOO_GENERAL'
    | 'GENERAL'
    | 'MODERATE'
    | 'SPECIFIC'
    | 'VERY_SPECIFIC';
}

export interface KeywordIdeasParams {
  seedKeywords?: string[];
  seedUrl?: string;
  keywordUrlSeed?: { keyword: string; url: string };
  location?: string;
  language?: string;
  limit?: number;
}

export interface KeywordProviderResponse {
  success: boolean;
  status: string;
  ideas?: KeywordIdea[];
  errorMessage?: string;
  nextPageToken?: string;
}

export interface KeywordRankParams {
  keyword: string;
  domain: string;
  targetUrl?: string;
  searchEngine?: string;
  location?: string;
  language?: string;
  device?: string;
}

export interface RankingSnapshot {
  id?: string;
  trackedKeywordId: string;
  checkedAt: Date;
  position?: number;
  rankingUrl?: string;
  domain: string;
  found: boolean;
  serpResultCount?: number;
  provider?: string;
  providerRequestId?: string;
}

export interface RankingHistoryEntry {
  checkedAt: Date;
  position?: number;
  rankingUrl?: string;
  found: boolean;
}

export interface RankingChange {
  type: string;
  previousPosition?: number;
  currentPosition?: number;
  change: number;
  previousUrl?: string;
  currentUrl?: string;
}
