export type DigitalPrSourceType =
  | 'NEWS'
  | 'EDITORIAL'
  | 'BLOG'
  | 'INDUSTRY_PUBLICATION'
  | 'LOCAL_PUBLICATION'
  | 'SOCIAL'
  | 'CREATOR'
  | 'VIDEO'
  | 'PODCAST'
  | 'FORUM'
  | 'PARTNER'
  | 'DIRECTORY'
  | 'OTHER';

export type DigitalPrSignalType =
  | 'BACKLINK'
  | 'LINKED_MENTION'
  | 'UNLINKED_MENTION'
  | 'SOCIAL_MENTION'
  | 'CREATOR_MENTION'
  | 'COLLABORATION'
  | 'PARTNERSHIP'
  | 'SPONSORSHIP'
  | 'REVIEW'
  | 'INTERVIEW'
  | 'NEWS_COVERAGE'
  | 'CREATOR_COVERAGE'
  | 'EVENT_MENTION';

export interface DigitalPrSignal {
  brandId: string;
  sourceUrl: string;
  sourceDomain: string;
  sourceType: DigitalPrSourceType;
  signalType: DigitalPrSignalType;
  targetUrl?: string;
  anchorText?: string;
  verified: boolean;
  confidence?: number;
  discoveredAt: Date;
  lastVerifiedAt?: Date;
  evidence?: Record<string, unknown>;
}

export interface DigitalPrDiscoveryResult {
  signals: DigitalPrSignal[];
  status: string;
  discoveredAt: Date;
}
