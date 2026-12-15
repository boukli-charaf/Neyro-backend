export interface SeoCheck {
  id: string;
  label: string;
  status: 'pass' | 'warning' | 'fail' | 'info';
  value: string;
  recommendation?: string;
}

export interface SeoIssue {
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  type: string;
  title: string;
  description: string;
  recommendation?: string;
}

export interface BacklinkInfo {
  hasBacklinks: boolean;
  estimatedCount: number;
  topBacklinks: Array<{ url: string; anchorText: string }>;
  lastChecked: string;
}

export interface FaqInfo {
  detected: boolean;
  questionCount: number;
  questions: string[];
  source: string;
}

/**
 * On-page SEO extracted from a single crawled page. This is what powers the
 * slug / title / description comparison across the whole site.
 */
export interface PageSeo {
  url: string;
  slug: string;
  status: number;
  checkStatus: 'ok' | 'couldnt_check' | 'error';
  checkError?: string;
  title: string;
  titleLength: number;
  titleMatch: boolean;
  description: string;
  descriptionLength: number;
  descriptionMatch: boolean;
  h1: string | null;
  canonical: string | null;
  canonicalMatch: boolean;
  metaRobots: string | null;
  hasNoindex: boolean;
  ogTags: Record<string, string>;
  hasOpenGraph: boolean;
  hasSchema: boolean;
  schemaType: string | null;
  wordCount: number;
  h2Count: number;
  faqQuestions: string[];
  internalLinks: string[];
  internalLinkCount: number;
  score: number;
  checks: SeoCheck[];
  issues: SeoIssue[];
}

export interface InternalLinkingInfo {
  totalInternalLinks: number;
  pagesWithOutboundLinks: number;
  averageOutboundLinks: number;
  orphanPages: string[];
  mostLinkedPages: Array<{ slug: string; url: string; inboundLinks: number }>;
  linkGraph: Record<string, string[]>;
}

export interface RobotsInfo {
  fetched: boolean;
  allowed: boolean;
  content: string | null;
  hasSitemap: boolean;
  sitemapUrl: string | null;
}

export interface SeoAnalysisOptions {
  maxPages?: number;
}

export interface SeoAnalysisResult {
  url: string;
  hostname: string;
  analyzedAt: string;

  pageCount: number;
  pages: PageSeo[];
  sitemapUrl: string | null;
  robotsTxt: RobotsInfo | null;

  title: string;
  titleLength: number;
  titleMatch: boolean;

  description: string;
  descriptionLength: number;
  descriptionMatch: boolean;

  h1: string | null;
  h1Match: boolean;

  canonical: string | null;
  canonicalMatch: boolean;

  metaRobots: string | null;
  hasNoindex: boolean;

  ogTags: Record<string, string>;
  hasOpenGraph: boolean;

  hasSchema: boolean;
  schemaType: string | null;

  wordCount: number;
  h2Count: number;

  backlinks: BacklinkInfo;
  faq: FaqInfo;
  internalLinking: InternalLinkingInfo;
  checks: SeoCheck[];
  issues: SeoIssue[];
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
}
