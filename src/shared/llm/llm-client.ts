export interface LlmEvidence {
  title: string;
  h1: string;
  metaDescription: string;
  bodyExcerpt: string;
  lang: string;
  country: string;
  searchPhrases: string[];
  questions: string[];
  /** Heuristic quality of the page's CURRENT title/meta — 'excellent' means
   * already well-optimized and should be preserved, not rewritten. */
  titleQuality?: 'excellent' | 'good' | 'poor' | 'missing';
  metaQuality?: 'excellent' | 'good' | 'poor' | 'missing';
}

export interface LlmKeywordResult {
  keyword: string;
  reason: string;
  basedOn: string[];
  suggestedTitle: string;
  suggestedMetaDescription: string;
}

export interface LlmClient {
  chooseKeyword(evidence: LlmEvidence): Promise<LlmKeywordResult>;
}

export const LLM_CLIENT = Symbol('LLM_CLIENT');