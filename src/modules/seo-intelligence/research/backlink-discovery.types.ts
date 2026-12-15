export type DiscoveryMethod =
  | 'SEARCH_RESULT'
  | 'CRAWLED_PAGE'
  | 'BRAND_MENTION'
  | 'KNOWN_SOURCE';
export type BacklinkStatus =
  | 'DISCOVERED'
  | 'VERIFIED'
  | 'NOT_VERIFIED'
  | 'LOST'
  | 'CRAWL_FAILED'
  | 'BLOCKED';
export type FollowStatus =
  | 'FOLLOW'
  | 'NOFOLLOW'
  | 'SPONSORED'
  | 'UGC'
  | 'UNKNOWN';

export interface DiscoveredBacklink {
  sourceUrl: string;
  sourceDomain: string;
  targetUrl: string;
  targetDomain: string;
  anchorText?: string;
  rel?: string[];
  followStatus?: FollowStatus;
  sourceType?: string;
  discoveryMethod: DiscoveryMethod;
  verified: boolean;
  firstSeen?: Date;
  lastSeen?: Date;
  retrievedAt: Date;
}

export interface BacklinkDiscoveryResult {
  backlinks: DiscoveredBacklink[];
  status: string;
  discoveredAt: Date;
}
