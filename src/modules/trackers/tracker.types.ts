export enum TrackerCategory {
  ANALYTICS = 'ANALYTICS',
  ADVERTISING = 'ADVERTISING',
  SOCIAL = 'SOCIAL',
  FUNCTIONAL = 'FUNCTIONAL',
  OTHER = 'OTHER',
  UNKNOWN = 'UNKNOWN',
  // Essential categories for services that don't require consent
  SECURITY = 'SECURITY',
  AUTH_SESSION = 'AUTH_SESSION',
  PAYMENT = 'PAYMENT',
  FRAUD_PROTECTION = 'FRAUD_PROTECTION',
  CDN = 'CDN',
  FONTS = 'FONTS',
  MAPS = 'MAPS',
  CHAT_WIDGET = 'CHAT_WIDGET',
  LOAD_BALANCING = 'LOAD_BALANCING',
  CRM = 'CRM',
  CDP = 'CDP',
  VIDEO = 'VIDEO',
  // Infrastructure: third-party services that are not tracking (CDN, security, fonts)
  // These are listed for transparency but don't produce HIGH severity findings
  INFRASTRUCTURE = 'INFRASTRUCTURE',
  // First-party: requests to the scanned site's own domain (including subdomains)
  // These are never tracking and never require consent
  FIRST_PARTY = 'FIRST_PARTY',
}

export enum Necessity {
  ESSENTIAL = 'ESSENTIAL',
  NON_ESSENTIAL = 'NON_ESSENTIAL',
  UNKNOWN = 'UNKNOWN',
}

export enum Confidence {
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
}

export enum ClassificationBasis {
  CATALOG_MATCH = 'CATALOG_MATCH',
  NAME_PATTERN = 'NAME_PATTERN',
  HEURISTIC = 'HEURISTIC',
}

export type TrackerDetectionMethod =
  | 'NETWORK_REQUEST'
  | 'SCRIPT'
  | 'BEACON'
  | 'FETCH'
  | 'XHR'
  | 'IMAGE'
  | 'OTHER';

export interface TrackerClassification {
  provider: string;
  product: string;
  category: TrackerCategory;
  confidence: number;
  necessity: Necessity;
  purposeCategory: string;
  classificationBasis: ClassificationBasis;
  confidenceLevel: Confidence;
}
