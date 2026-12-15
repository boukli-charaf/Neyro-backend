export type DigitalPrJson =
  | Record<string, unknown>
  | unknown[]
  | string
  | number
  | boolean
  | null;

export interface DigitalPrMention {
  id?: string;
  websiteId: string;
  sourceUrl: string;
  sourceDomain: string;
  sourceType: string;
  signalType: string;
  targetUrl: string | null;
  targetDomain: string | null;
  anchorText: string | null;
  title: string | null;
  author: string | null;
  publishedAt: Date | null;
  discoveredAt: Date;
  lastConfirmedAt: Date | null;
  brandMentioned: boolean;
  backlinkDetected: boolean;
  confidence: string;
  provider: string;
  providerRecordId?: string | null;
  evidence?: DigitalPrJson;
  metadata?: DigitalPrJson;
}

export interface DigitalPrSummary {
  mentions: number;
  linkedMentions: number;
  unlinkedMentions: number;
  editorialMentions: number;
  socialMentions: number;
  creatorMentions: number;
  partnershipSignals: number;
}

export interface BacklinkStatusResult {
  status:
    | 'AVAILABLE'
    | 'NOT_CONNECTED'
    | 'NO_DATA'
    | 'PROVIDER_UNAVAILABLE'
    | 'INSUFFICIENT_DATA'
    | 'STALE';
  provider?: string;
  target?: string;
  summary?: {
    backlinks: number;
    referringDomains: number;
    referringPages?: number;
    dofollow?: number;
    nofollow?: number;
    new?: number;
    lost?: number;
  };
  items?: Array<Record<string, unknown>>;
  evidence?: Array<{
    sourceUrl: string;
    sourceDomain: string;
    targetUrl: string;
    anchorText?: string;
    provider?: string;
    retrievedAt: Date;
  }>;
  fetchedAt?: Date;
  errorMessage?: string;
}
