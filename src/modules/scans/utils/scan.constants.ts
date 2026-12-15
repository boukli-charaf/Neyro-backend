// src/modules/scans/scan.constants.ts
export enum ScanStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  PARTIAL = 'PARTIAL',
  FAILED = 'FAILED',
}

export const TERMINAL_SCAN_STATUSES: ScanStatus[] = [
  ScanStatus.COMPLETED,
  ScanStatus.PARTIAL,
  ScanStatus.FAILED,
];

export enum ExtensionEventType {
  PAGE_LOADED = 'PAGE_LOADED',
  DOM_READY = 'DOM_READY',
  NETWORK_REQUEST = 'NETWORK_REQUEST',
  SCRIPT_DETECTED = 'SCRIPT_DETECTED',
  COOKIE_DETECTED = 'COOKIE_DETECTED',
  CONSENT_DETECTED = 'CONSENT_DETECTED',
  CONSENT_CHANGED = 'CONSENT_CHANGED',
  STORAGE_OBSERVED = 'STORAGE_OBSERVED',
}

export type ConsentState =
  | 'UNKNOWN'
  | 'NOT_GIVEN'
  | 'GRANTED'
  | 'REJECTED'
  | 'PARTIAL';

/** One trustworthy verdict per site (clean-room 3-phase test). Never a legal
 *  conclusion — an automated indicator only. */
export type ConsentVerdict =
  | 'RESPECTS_CONSENT'
  | 'PARTIAL'
  | 'IGNORES_CONSENT'
  | 'NO_BANNER'
  | 'UNDETERMINED';

export type TrackerConsentRelation =
  | 'BEFORE_CONSENT'
  | 'AFTER_CONSENT'
  | 'CONSENT_UNKNOWN';

export const MAX_EVENT_BATCH_SIZE = 100;

/** Free scans allowed per website before the user must upgrade / use the dashboard. */
export const FREE_SCANS_PER_WEBSITE = 999999;

/** Extra scans granted to new free users on signup (bonus for dashboard users). */
export const SIGNUP_BONUS_SCANS = 0;

/** Total free scans available to a new user per website (base + bonus). */
export const FREE_SCANS_FOR_NEW_USERS =
  FREE_SCANS_PER_WEBSITE + SIGNUP_BONUS_SCANS;

/** Shape stored in Scan.metadata (Json) — schema has no dedicated columns for these. */
export interface ScanMetadata {
  targetUrl: string;
  origin: string;
  extensionVersion: string;
  ownerId: string | null;
  browser?: { name?: string; version?: string };
  eventsReceived: number;
  eventsProcessed: number;
  eventsFailed: number;
  lastEventAt: string | null;
  clientCompletedAt: string | null;
  errors: Array<{ code: string; message: string; timestamp: string }>;
}

export function defaultScanMetadata(
  partial: Pick<
    ScanMetadata,
    'targetUrl' | 'origin' | 'extensionVersion' | 'ownerId' | 'browser'
  >,
): ScanMetadata {
  return {
    ...partial,
    eventsReceived: 0,
    eventsProcessed: 0,
    eventsFailed: 0,
    lastEventAt: null,
    clientCompletedAt: null,
    errors: [],
  };
}
