export interface SearchQuestion {
  id?: string;
  question: string;
  topic?: string;
  source: string;
  sourceType: string;
  location?: string;
  language?: string;
  frequency?: number;
  searchVolume?: number;
  confidence?: number;
  coverageStatus: string;
  retrievedAt: Date;
}

export interface QuestionCoverageResult {
  question: SearchQuestion;
  coveredPages: Array<{
    url: string;
    coverageStatus: string;
    matchReason: string;
  }>;
  overallStatus: string;
  confidence: number;
}

export interface QuestionResearchParams {
  topic: string;
  location?: string;
  language?: string;
  limit?: number;
}
