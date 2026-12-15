import { Injectable, Logger, Optional } from '@nestjs/common';
import { Scan } from '@prisma/client';
import { ScanEventRepository } from 'src/modules/scans/events/repositories/scan-events.repository';
import { ScanAnalysisService } from 'src/modules/analysis/services/scan-analysis.service';
import { BusinessLegitimacyService } from 'src/modules/trust/services/business-legitimacy.service';
import { MonitoringService } from 'src/modules/monitoring/services/monitoring.service';
import { ScanProgressService } from 'src/modules/progress/services/scan-progress.service';
import { AnalysisPipelineService } from './scan-queue.service';
import {
  BrowserScanResult,
  ConsentEventKind,
} from 'src/modules/browser-scanner/types/scan-observation.types';
import { ExtensionEventType } from 'src/modules/scans/utils/scan.constants';
import { ExtensionScanEventDto } from 'src/modules/scans/events/dto/event-batch.dto';

/** Domain-boundary match: `notyouchoz.com` must not count as first-party for `youchoz.com`. */
function isFirstPartyDomain(cookieDomain: string, hostname: string): boolean {
  const d = cookieDomain.replace(/^\.+/, '').toLowerCase();
  const h = hostname.toLowerCase();
  return d === h || d.endsWith(`.${h}`);
}

/**
 * Bridges a server-side Playwright observation (BrowserScanResult) into the
 * exact same event tables the extension path uses, then runs the shared
 * analysis pipeline. This is the missing half of the "iceberg": the scanner
 * collects, this persists + scores.
 */
@Injectable()
export class BrowserScanPipelineService extends AnalysisPipelineService {
  private readonly logger = new Logger(BrowserScanPipelineService.name);

  constructor(
    private readonly scanEvents: ScanEventRepository,
    private readonly analysis: ScanAnalysisService,
    @Optional()
    private readonly legitimacy?: BusinessLegitimacyService,
    @Optional()
    private readonly monitoring?: MonitoringService,
    @Optional()
    private readonly progress?: ScanProgressService,
  ) {
    super();
  }

  async processObservations(
    scan: Scan,
    result: BrowserScanResult,
  ): Promise<void> {
    const hostname = this.hostnameOf(scan);
    const events: ExtensionScanEventDto[] = [];

    const push = (
      type: string,
      occurredAt: Date,
      relativeTimeMs: number,
      data: Record<string, unknown>,
    ) => {
      events.push({
        clientEventId: crypto.randomUUID(),
        type: type as ExtensionEventType,
        timestamp: occurredAt.toISOString(),
        relativeTimeMs,
        data,
      });
    };

    for (const cookie of result.cookies) {
      push(
        'COOKIE_DETECTED',
        new Date(cookie.observedAt),
        cookie.observedRelativeMs,
        {
          name: cookie.name,
          domain: cookie.domain,
          path: cookie.path,
          secure: cookie.secure,
          httpOnly: cookie.httpOnly,
          sameSite:
            cookie.sameSite === 'Unspecified' ? undefined : cookie.sameSite,
          expiration: cookie.expires
            ? new Date(cookie.expires * 1000).toISOString()
            : undefined,
          firstParty: hostname ? isFirstPartyDomain(cookie.domain, hostname) : false,
          observedAt: cookie.observedAt,
        },
      );
    }

    for (const req of result.requests) {
      push('NETWORK_REQUEST', new Date(req.timestamp), req.relativeTimeMs, {
        url: req.url,
        hostname: req.hostname,
        resourceType: req.resourceType,
        initiator: req.initiator,
        isThirdParty: req.isThirdParty,
        frameUrl: req.frameUrl,
      });
      if (req.resourceType === 'script') {
        push('SCRIPT_DETECTED', new Date(req.timestamp), req.relativeTimeMs, {
          src: req.url,
          hostname: req.hostname,
        });
      }
    }

    for (const ce of result.consentEvents) {
      const mapped = this.mapConsent(ce);
      if (mapped) {
        push(mapped.type, new Date(ce.timestamp), ce.relativeTimeMs, {
          state: mapped.state,
          provider: ce.cmpHint,
          source: 'browser-scanner',
        });
      }
    }

    for (const s of result.storage) {
      push('STORAGE_OBSERVED', new Date(s.observedAt), s.relativeTimeMs, {
        type: s.type,
        key: s.key,
        valueLength: s.valueLength,
      });
    }

    for (const nav of result.navigation) {
      if (nav.phase === 'LOAD' || nav.phase === 'COMPLETED') {
        push('PAGE_LOADED', new Date(nav.timestamp), nav.relativeTimeMs, {
          url: nav.url,
          phase: nav.phase,
        });
      }
    }

    if (events.length) {
      await this.scanEvents.insertBatchIdempotent(scan.id, events);
    }

    await this.progress?.start(scan.id, 'trackers_cookies', 'consent');
    await this.analysis.analyze(scan.id, false);
    await this.progress?.complete(scan.id, 'trackers_cookies', 'consent', {
      detail: `${result.cookies.length} cookies · ${result.requests.length} requests`,
      severity: result.requests.length > 0 ? 'warn' : 'ok',
    });
    await this.progress?.complete(scan.id, 'score', 'consent', { detail: 'Score ready', severity: 'ok' });

    // Trust signals (policies, phone, address, business email, HTTPS) for the
    // "does it look like a real business?" pillar. Best-effort, never blocks.
    if (this.legitimacy && hostname) {
      await this.progress?.start(scan.id, 'trust_signals', 'consent');
      try {
        await this.legitimacy.analyze(scan.websiteId, scan.id, hostname);
        await this.progress?.complete(scan.id, 'trust_signals', 'consent', { detail: 'Trust signals checked', severity: 'ok' });
      } catch (err) {
        this.logger.warn(
          `Legitimacy check failed for scan ${scan.id}: ${(err as Error).message}`,
        );
        await this.progress?.fail(scan.id, 'trust_signals', 'consent', 'Trust check failed');
      }
    } else {
      await this.progress?.skip(scan.id, 'trust_signals', 'consent', 'Trust check not available');
    }

    // Monitoring: reconcile finding identity, snapshot + diff, notify.
    await this.progress?.start(scan.id, 'compare', 'consent');
    if (this.monitoring) {
      try {
        await this.monitoring.afterScan(scan.id);
      } catch (err) {
        this.logger.warn(
          `Monitoring failed for scan ${scan.id}: ${(err as Error).message}`,
        );
      }
    }
    await this.progress?.complete(scan.id, 'compare', 'consent', { detail: 'Compared', severity: 'ok' });
    await this.progress?.finish(scan.id, 'consent');
  }

  private mapConsent(ce: {
    kind: ConsentEventKind;
  }): { type: string; state: string } | null {
    switch (ce.kind) {
      case 'BANNER_DETECTED':
        return { type: 'CONSENT_DETECTED', state: 'NOT_GIVEN' };
      case 'ACCEPT_CLICKED':
        return { type: 'CONSENT_CHANGED', state: 'GRANTED' };
      case 'REJECT_CLICKED':
        return { type: 'CONSENT_CHANGED', state: 'REJECTED' };
      case 'STATE_UNKNOWN':
        return { type: 'CONSENT_DETECTED', state: 'UNKNOWN' };
      default:
        return null;
    }
  }

  private hostnameOf(scan: Scan): string | null {
    const meta = scan.metadata as { targetUrl?: string } | null;
    if (!meta?.targetUrl) return null;
    try {
      return new URL(meta.targetUrl).hostname;
    } catch {
      return null;
    }
  }
}
