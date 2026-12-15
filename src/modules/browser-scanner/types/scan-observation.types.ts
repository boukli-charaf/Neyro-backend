export type ResourceType =
  | 'document'
  | 'script'
  | 'stylesheet'
  | 'image'
  | 'font'
  | 'xhr'
  | 'fetch'
  | 'media'
  | 'websocket'
  | 'other';

export interface NetworkRequestObservation {
  url: string;
  hostname: string;
  method: string;
  resourceType: ResourceType;
  initiator?: string;
  timestamp: string;
  relativeTimeMs: number;
  frameUrl?: string;
  isThirdParty: boolean;
}

export interface NetworkResponseObservation {
  url: string;
  status: number;
  resourceType: ResourceType;
  timestamp: string;
  relativeTimeMs: number;
}

export interface CookieObservationRaw {
  name: string;
  domain: string;
  path: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite: 'Strict' | 'Lax' | 'None' | 'Unspecified';
  expires: number | null;
  observedAt: string;
  observedRelativeMs: number;
  /** OBSERVED = seen at inspection time, not proven creation time. */
  timingConfidence: 'OBSERVED';
}

export type ConsentEventKind =
  | 'BANNER_DETECTED'
  | 'ACCEPT_CLICKED'
  | 'REJECT_CLICKED'
  | 'STATE_UNKNOWN';

export interface ConsentEventObservation {
  kind: ConsentEventKind;
  timestamp: string;
  relativeTimeMs: number;
  cmpHint?: string;
}

export interface NavigationEventObservation {
  phase: 'STARTED' | 'DOM_CONTENT_LOADED' | 'LOAD' | 'COMPLETED';
  url: string;
  timestamp: string;
  relativeTimeMs: number;
}

export interface RuntimeErrorObservation {
  code: string;
  message: string;
  timestamp: string;
}

export interface StorageObservation {
  type: 'localStorage' | 'sessionStorage';
  key: string;
  valueLength: number;
  observedAt: string;
  relativeTimeMs: number;
}

export interface BrowserScanResult {
  scanId: string;
  startedAt: string;
  finishedAt: string;
  navigation: NavigationEventObservation[];
  requests: NetworkRequestObservation[];
  responses: NetworkResponseObservation[];
  cookies: CookieObservationRaw[];
  storage: StorageObservation[];
  consentEvents: ConsentEventObservation[];
  errors: RuntimeErrorObservation[];
  outcome: 'COMPLETED' | 'FAILED';
}

export interface ScanInput {
  scanId: string;
  targetUrl: string;
  timeoutMs: number;
  /** Whether to run the post-consent observation phase (phase B). */
  attemptConsentInteraction: boolean;
}
