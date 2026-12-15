export interface Backlink {
  id?: string;
  sourceUrl: string;
  sourceDomain: string;
  targetUrl: string;
  targetDomain: string;
  anchorText?: string;
  followStatus?: string;
  firstSeenAt?: Date;
  lastSeenAt?: Date;
  status: string;
  domainType: string;
  provider: string;
  providerRecordId?: string;
  retrievedAt: Date;
}

export interface ReferringDomain {
  id?: string;
  domain: string;
  domainType: string;
  authorityMetric?: number;
  backlinkCount: number;
  firstSeenAt?: Date;
  lastSeenAt?: Date;
  provider: string;
  retrievedAt: Date;
}

export interface BacklinkResearchParams {
  domain: string;
  limit?: number;
}

export interface BacklinkProviderResponse {
  success: boolean;
  status: string;
  backlinks?: Backlink[];
  referringDomains?: ReferringDomain[];
  totalBacklinks?: number;
  totalReferringDomains?: number;
  errorMessage?: string;
}
