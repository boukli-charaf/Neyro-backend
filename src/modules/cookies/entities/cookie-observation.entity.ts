export class CookieObservation {
  id: string;
  scanId: string;
  cookieId: string;
  name: string;
  domain: string;
  path?: string;
  type: CookieType;
  secure: boolean;
  httpOnly: boolean;
  sameSite?: CookieSameSite;
  expiration?: Date;
  firstParty: boolean;
  detectedAt: Date;
  firstObservedRelativeMs?: number;
  consentRelation?: CookieConsentRelation;
  metadata?: Record<string, unknown>;
}

export enum CookieType {
  NECESSARY = 'NECESSARY',
  ANALYTICS = 'ANALYTICS',
  ADVERTISING = 'ADVERTISING',
  FUNCTIONAL = 'FUNCTIONAL',
  UNKNOWN = 'UNKNOWN',
}

export enum CookieSameSite {
  STRICT = 'STRICT',
  LAX = 'LAX',
  NONE = 'NONE',
  UNKNOWN = 'UNKNOWN',
}

export enum CookieConsentRelation {
  BEFORE_CONSENT = 'BEFORE_CONSENT',
  AFTER_CONSENT = 'AFTER_CONSENT',
  CONSENT_UNKNOWN = 'CONSENT_UNKNOWN',
}
