import { Page, Request, Response } from 'playwright';

import { UrlNormalizer } from '../../../../../shared/utils/url-normalizer';
import {
  NetworkRequestObservation,
  NetworkResponseObservation,
  ResourceType,
} from 'src/modules/browser-scanner/types/scan-observation.types';

const SENSITIVE_HEADER_PREFIXES = ['authorization', 'cookie', 'x-api-key'];

export class NetworkObserver {
  private readonly requests: NetworkRequestObservation[] = [];
  private readonly responses: NetworkResponseObservation[] = [];
  private readonly seen = new Set<string>();

  constructor(
    private readonly page: Page,
    private readonly scanStartedAt: number,
    private readonly siteHostname: string,
  ) {
    this.install();
  }

  private install(): void {
    this.page.on('request', (req) => this.onRequest(req));
    this.page.on('response', (res) => this.onResponse(res));
  }

  private onRequest(request: Request): void {
    // Never persist bodies/headers with credentials — evidence only.
    let hostname: string;
    try {
      hostname = new URL(request.url()).hostname.toLowerCase();
    } catch {
      return;
    }

    const now = Date.now();
    const isThirdParty = !UrlNormalizer.isSameSite(hostname, this.siteHostname);

    const observation: NetworkRequestObservation = {
      url: this.stripSensitiveQueryParams(request.url()),
      hostname,
      method: request.method(),
      resourceType: this.mapResourceType(request.resourceType()),
      initiator: request.frame()?.url(),
      timestamp: new Date(now).toISOString(),
      relativeTimeMs: now - this.scanStartedAt,
      frameUrl: request.frame()?.url(),
      isThirdParty,
    };

    this.requests.push(observation);
  }

  private onResponse(response: Response): void {
    const now = Date.now();
    this.responses.push({
      url: this.stripSensitiveQueryParams(response.url()),
      status: response.status(),
      resourceType: this.mapResourceType(response.request().resourceType()),
      timestamp: new Date(now).toISOString(),
      relativeTimeMs: now - this.scanStartedAt,
    });
  }

  private mapResourceType(type: string): ResourceType {
    const known: ResourceType[] = [
      'document',
      'script',
      'stylesheet',
      'image',
      'font',
      'xhr',
      'fetch',
      'media',
      'websocket',
      'other',
    ];
    return (known as string[]).includes(type)
      ? (type as ResourceType)
      : 'other';
  }

  /** Do not persist auth tokens or session identifiers embedded in query strings. */
  private stripSensitiveQueryParams(rawUrl: string): string {
    try {
      const url = new URL(rawUrl);
      const sensitiveKeys = [
        'token',
        'auth',
        'session',
        'apikey',
        'api_key',
        'password',
      ];
      for (const key of Array.from(url.searchParams.keys())) {
        if (sensitiveKeys.some((s) => key.toLowerCase().includes(s))) {
          url.searchParams.set(key, 'REDACTED');
        }
      }
      return url.toString();
    } catch {
      return rawUrl;
    }
  }

  getRequests(): NetworkRequestObservation[] {
    return this.requests;
  }

  getResponses(): NetworkResponseObservation[] {
    return this.responses;
  }
}
