export type PageType =
  | 'homepage'
  | 'product'
  | 'service'
  | 'category'
  | 'landing'
  | 'pricing'
  | 'about'
  | 'contact'
  | 'docs'
  | 'article'
  | 'other';

export interface PageTypeDetectionInput {
  url: string;
  title: string;
  h1: string | null;
  metaDescription: string | null;
  bodyExcerpt: string;
  schemaType: string | null;
  ogType: string | null;
}

export interface DetectedPageType {
  type: PageType;
  confidence: number;
  signals: string[];
}

export interface KeywordCandidate {
  keyword: string;
  position: number;
  source: 'autocomplete' | 'serp' | 'question' | 'related';
  volume?: number;
  intent?: 'informational' | 'commercial' | 'transactional' | 'navigational';
}

export interface VerifiedKeyword {
  keyword: string;
  appearsInAutocomplete: boolean;
  appearsInSerp: boolean;
  searchVolume?: number;
  intent: 'informational' | 'commercial' | 'transactional' | 'navigational';
  isGeoSpecific: boolean;
  pageTypeRelevance: number;
}

export interface PageEntities {
  brand: string | null;
  productOrService: string | null;
  industry: string | null;
  location: string | null;
  features: string[];
  audience: string | null;
  priceSignal: string | null;
}

export interface EnhancedSeoInput {
  pageUrl: string;
  title: string;
  h1: string | null;
  metaDescription: string | null;
  bodyExcerpt: string;
  schemaType: string | null;
  ogType: string | null;
  lang: string | null;
  country: string | null;
  userOverridePageType?: PageType;
  userOverrideBrand?: string;
  userOverrideLang?: string;
  userOverrideCountry?: string;
}

export interface SeoSuggestion {
  title: string;
  metaDescription: string;
  keywordsUsed: string[];
  intent: 'informational' | 'commercial' | 'transactional' | 'navigational';
  why: string;
  charCount: number;
  truncationPoint?: number;
  variant: 'long-tail' | 'short-punchy' | 'benefit-led' | 'intent-led' | 'alt-language';
}

export interface EnhancedSeoOutput {
  pageType: PageType;
  primaryKeyword: string;
  secondaryKeywords: string[];
  suggestions: SeoSuggestion[];
  entities: PageEntities;
  verifiedKeywords: VerifiedKeyword[];
  language: string;
  country: string;
  brand: string | null;
  generatedAt: string;
}

export interface KeywordSource {
  suggest(seed: string, locale: { hl: string; gl: string }): Promise<KeywordCandidate[]>;
  suggestSerp?(seed: string, locale: { hl: string; gl: string }): Promise<KeywordCandidate[]>;
}

export interface SerpProviderConfig {
  apiKey: string;
  provider: 'dataforseo' | 'serpapi';
}