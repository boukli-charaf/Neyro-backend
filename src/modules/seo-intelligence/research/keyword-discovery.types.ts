export type KeywordSource =
  | 'AUTOCOMPLETE'
  | 'RELATED_SEARCH'
  | 'PAA'
  | 'SERP_RESULT'
  | 'RANKING_PAGE'
  | 'WEBSITE_CONTENT'
  | 'DERIVED';

export type SearchIntent =
  | 'INFORMATIONAL'
  | 'COMMERCIAL'
  | 'TRANSACTIONAL'
  | 'NAVIGATIONAL'
  | 'LOCAL'
  | 'UNKNOWN';

export interface KeywordIdea {
  keyword: string;
  source: KeywordSource;
  sourceUrl?: string;
  sourceQuery?: string;
  location?: string;
  language?: string;
  intent?: SearchIntent;
  confidence?: number;
  retrievedAt: Date;
  specificityScore?: number;
  specificityLevel?:
    | 'TOO_GENERAL'
    | 'GENERAL'
    | 'MODERATE'
    | 'SPECIFIC'
    | 'VERY_SPECIFIC';
}

export interface KeywordDiscoveryResult {
  keywords: KeywordIdea[];
  status: string;
  discoveredAt: Date;
}
