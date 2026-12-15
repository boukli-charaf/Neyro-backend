export interface SeoEvidence {
  sourceType:
    | 'WEBSITE_CRAWL'
    | 'SEARCH_CONSOLE'
    | 'SERP_PROVIDER'
    | 'KEYWORD_PROVIDER'
    | 'BACKLINK_PROVIDER'
    | 'QUESTION_PROVIDER';
  provider?: string;
  retrievedAt: Date;
  sourceUrl?: string;
  query?: string;
  pageUrl?: string;
  location?: string;
  language?: string;
  device?: string;
  rawReference?: string;
  normalizedData?: unknown;
}

export interface SeoFinding {
  type: string;
  severity: string;
  title: string;
  description: string;
  evidence: SeoEvidence[];
  affectedUrl?: string;
  affectedKeyword?: string;
  recommendation?: string;
  confidence: number;
  discoveredAt: Date;
}

export interface UnifiedSeoIntelligence {
  websiteId: string;
  generatedAt: Date;
  technicalSeo: {
    score: number;
    grade: string;
    checks: Array<{ id: string; status: string; value: string }>;
    issues: Array<{
      type: string;
      severity: string;
      title: string;
      description: string;
    }>;
  };
  searchPerformance: {
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
    topQueries: Array<{
      query: string;
      clicks: number;
      impressions: number;
      position: number;
    }>;
    topPages: Array<{
      page: string;
      clicks: number;
      impressions: number;
      position: number;
    }>;
    hasGscData: boolean;
    dataSource: string;
  };
  searchVisibility: {
    trackedKeywords: number;
    rankingKeywords: number;
    topRankings: Array<{
      keyword: string;
      position: number;
      url?: string;
      change?: string;
    }>;
    serpFeatures: Array<{
      keyword: string;
      feature: string;
      position?: number;
    }>;
  };
  searchDemand: {
    keywordIdeas: number;
    questions: number;
    topKeywords: Array<{ keyword: string; volume?: number; intent?: string }>;
    topQuestions: Array<{ question: string; coverageStatus: string }>;
  };
  contentIntelligence: {
    contentGaps: Array<{
      topic?: string;
      question?: string;
      keyword?: string;
      source: string;
    }>;
    opportunities: Array<{ type: string; title: string; description: string }>;
  };
  authority: {
    totalBacklinks: number;
    referringDomains: number;
    hasBacklinkData: boolean;
    dataSource: string;
    dataStatus?: string;
    newBacklinks?: number;
    lostBacklinks?: number;
  };
  evidence: SeoEvidence[];
  findings: SeoFinding[];
}
