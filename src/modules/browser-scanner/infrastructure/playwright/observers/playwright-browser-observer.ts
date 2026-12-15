import { Injectable, Logger, Optional } from '@nestjs/common';
import { BrowserContext, Page } from 'playwright';
import { BrowserScanner } from 'src/modules/browser-scanner/interfaces/browser-scanner.interface';
import {
  ScanInput,
  BrowserScanResult,
  ConsentEventObservation,
  RuntimeErrorObservation,
} from 'src/modules/browser-scanner/types/scan-observation.types';
import { BrowserManagerService } from '../services/browser-manager.service';
import { TargetValidatorService } from '../services/target-validator.service';
import { ScanProgressService } from 'src/modules/progress/services/scan-progress.service';
import { ConsentObserver } from './consent-observer';
import { CookieObserver } from './cookie-observer';
import { NavigationObserver } from './navigation-observer';
import { NetworkObserver } from './network-observer';
import { StorageObserver } from './storage-observer';
const POST_CONSENT_OBSERVATION_MS = 1500;
const BANNER_SETTLE_MS = 500;
const BANNER_WAIT_MS = 8000;
const REJECT_BANNER_WAIT_MS = 8000;
const TRACKER_OBSERVATION_MS = 12000;
const TYPE = 'consent' as const;

@Injectable()
export class PlaywrightBrowserScanner implements BrowserScanner {
  private readonly logger = new Logger(PlaywrightBrowserScanner.name);

  constructor(
    private readonly browserManager: BrowserManagerService,
    private readonly targetValidator: TargetValidatorService,
    @Optional() private readonly progress?: ScanProgressService,
  ) {}

  async scan(input: ScanInput): Promise<BrowserScanResult> {
    const startedAt = Date.now();
    const errors: RuntimeErrorObservation[] = [];
    let context: BrowserContext | null = null;
    let outcome: BrowserScanResult['outcome'] = 'COMPLETED';
    const pid = this.progress;

    try {
      await this.targetValidator.assertSafeTarget(input.targetUrl);

      await pid?.start(input.scanId, 'browser_start', TYPE);
      context = await this.browserManager.createIsolatedContext();
      await pid?.complete(input.scanId, 'browser_start', TYPE, { detail: 'Browser ready', severity: 'ok' });

      const page = await context.newPage();
      await pid?.start(input.scanId, 'page_load', TYPE);

      const hostname = new URL(input.targetUrl).hostname;
      const navigationObserver = new NavigationObserver(page, startedAt);
      const networkObserver = new NetworkObserver(page, startedAt, hostname);
      const cookieObserver = new CookieObserver(context, startedAt);
      const consentObserver = new ConsentObserver(page, startedAt);
      const storageObserver = new StorageObserver(page, startedAt);

      navigationObserver.recordStart(input.targetUrl);

      const response = await page.goto(input.targetUrl, {
        timeout: input.timeoutMs,
        waitUntil: 'domcontentloaded',
      });

      if (response) {
        const chain = response.request().redirectedFrom();
        if (chain) {
          await this.targetValidator.assertSafeRedirectChain([response.url()]);
        }
      }

      // Wait for the load event (bounded) so late resources finish, then give
      // the CMP script a moment before polling for the banner.
      await page
        .waitForLoadState('load', { timeout: 5000 })
        .catch(() => undefined);
      await page.waitForTimeout(500);
      await pid?.complete(input.scanId, 'page_load', TYPE, { detail: 'Website loaded', severity: 'ok' });

      await pid?.start(input.scanId, 'consent_banner', TYPE);
      const bannerDetected = await consentObserver.waitForBanner(BANNER_WAIT_MS);
      await pid?.complete(
        input.scanId,
        'consent_banner',
        TYPE,
        bannerDetected
          ? { detail: 'Cookie banner found', severity: 'ok' }
          : { detail: 'No cookie banner found', severity: 'warn' },
      );

      await pid?.start(input.scanId, 'consent_before', TYPE);
      const preConsentCookies = await cookieObserver.snapshot();
      const preConsentStorage = await storageObserver.snapshot();
      await pid?.complete(input.scanId, 'consent_before', TYPE, {
        detail: `${preConsentCookies.length} cookies before a choice`,
        severity: preConsentCookies.length > 0 ? 'warn' : 'ok',
      });

      let postConsentCookies = preConsentCookies;
      let postConsentStorage = preConsentStorage;
      let postRejectCookies: BrowserScanResult['cookies'] = [];
      let postRejectStorage: BrowserScanResult['storage'] = [];
      let rejectConsentEvents: ConsentEventObservation[] = [];
      let rejectRequests: BrowserScanResult['requests'] = [];
      let rejectResponses: BrowserScanResult['responses'] = [];
      let rejectNavigation: BrowserScanResult['navigation'] = [];

      if (!bannerDetected) {
        await pid?.skip(input.scanId, 'consent_accept', TYPE, 'No banner to accept');
        await pid?.skip(input.scanId, 'consent_reject', TYPE, 'No banner to reject');
      } else if (input.attemptConsentInteraction) {
        // Let the CMP finish animating/translating in before clicking —
        // clicking while it is still moving makes the click flaky.
        await page.waitForTimeout(BANNER_SETTLE_MS);

        await pid?.start(input.scanId, 'consent_accept', TYPE);
        const clicked = await consentObserver.attemptAccept();
        if (clicked) {
          await this.settleAfterConsent(page);
          postConsentCookies = await cookieObserver.snapshot();
          postConsentStorage = await storageObserver.snapshot();
          await pid?.complete(input.scanId, 'consent_accept', TYPE, { detail: 'Accepted', severity: 'ok' });

          // Phase C: reject leg in a FRESH isolated context. Reloading the same
          // context was unreliable — CMPs that persist consent never re-show
          // the banner, so the reject leg silently produced no data.
          await pid?.start(input.scanId, 'consent_reject', TYPE);
          const rejectRun = await this.runRejectPhase(input, startedAt, hostname);
          postRejectCookies = rejectRun.cookies;
          postRejectStorage = rejectRun.storage;
          rejectConsentEvents = rejectRun.consentEvents;
          rejectRequests = rejectRun.requests;
          rejectResponses = rejectRun.responses;
          rejectNavigation = rejectRun.navigation;
          await pid?.complete(input.scanId, 'consent_reject', TYPE, {
            detail: rejectRun.rejected ? 'Rejected' : rejectRun.skipped ? 'Reject test skipped' : 'No reject option',
            severity: rejectRun.rejected ? 'ok' : rejectRun.skipped ? null : 'warn',
          });
        } else {
          await pid?.complete(input.scanId, 'consent_accept', TYPE, { detail: 'No accept option', severity: 'warn' });
          await pid?.skip(input.scanId, 'consent_reject', TYPE, 'Accept not available');
        }
      } else {
        await pid?.skip(input.scanId, 'consent_accept', TYPE, 'Interaction disabled');
        await pid?.skip(input.scanId, 'consent_reject', TYPE, 'Interaction disabled');
      }

      // Many sites deliberately defer third-party tags until the first user
      // interaction or a post-load timer (LCP optimization). Nudge the page
      // with benign input events and observe until the network settles, so
      // deferred trackers (GTM, pixels, etc.) are captured like a real visit.
      await pid?.start(input.scanId, 'tracker_observation', TYPE);
      await this.simulateUserInteraction(page);
      await page
        .waitForLoadState('networkidle', { timeout: TRACKER_OBSERVATION_MS })
        .catch(() => undefined);
      await page.waitForTimeout(1000);
      const trackerCookies = await cookieObserver.snapshot();
      const trackerStorage = await storageObserver.snapshot();
      await pid?.complete(input.scanId, 'tracker_observation', TYPE, {
        detail: 'Deferred trackers checked',
        severity: 'ok',
      });

      navigationObserver.recordCompleted(page.url());

      return {
        scanId: input.scanId,
        startedAt: new Date(startedAt).toISOString(),
        finishedAt: new Date().toISOString(),
        navigation: [
          ...navigationObserver.getEvents(),
          ...rejectNavigation,
        ],
        requests: [...networkObserver.getRequests(), ...rejectRequests],
        responses: [...networkObserver.getResponses(), ...rejectResponses],
        cookies: this.mergeCookies(
          preConsentCookies,
          postConsentCookies,
          trackerCookies,
          postRejectCookies,
        ),
        storage: [
          ...postConsentStorage,
          ...postRejectStorage,
          ...trackerStorage,
        ],
        consentEvents: [
          ...consentObserver.getEvents(),
          ...rejectConsentEvents,
        ],
        errors,
        outcome,
      };
    } catch (err) {
      const error = err as Error;
      this.logger.warn(`Scan ${input.scanId} failed: ${error.message}`);
      const msg = this.sanitizeErrorMessage(error.message);
      errors.push({
        code: 'SCAN_EXECUTION_ERROR',
        message: msg,
        timestamp: new Date().toISOString(),
      });
      outcome = 'FAILED';
      await pid?.fail(input.scanId, 'page_load', TYPE, msg);

      return {
        scanId: input.scanId,
        startedAt: new Date(startedAt).toISOString(),
        finishedAt: new Date().toISOString(),
        navigation: [],
        requests: [],
        responses: [],
        cookies: [],
        storage: [],
        consentEvents: [],
        errors,
        outcome,
      };
    } finally {
      if (context) {
        await this.browserManager.closeContext(context);
      }
    }
  }

  /**
   * Reject leg in a fresh isolated context: a brand-new visitor who clicks
   * Reject. Deterministic — the banner always appears because no consent
   * state carries over from the accept leg.
   */
  private async runRejectPhase(
    input: ScanInput,
    startedAt: number,
    hostname: string,
  ): Promise<{
    rejected: boolean;
    skipped: boolean;
    cookies: BrowserScanResult['cookies'];
    storage: BrowserScanResult['storage'];
    consentEvents: ConsentEventObservation[];
    requests: BrowserScanResult['requests'];
    responses: BrowserScanResult['responses'];
    navigation: BrowserScanResult['navigation'];
  }> {
    const empty = {
      rejected: false,
      skipped: false,
      cookies: [] as BrowserScanResult['cookies'],
      storage: [] as BrowserScanResult['storage'],
      consentEvents: [] as ConsentEventObservation[],
      requests: [] as BrowserScanResult['requests'],
      responses: [] as BrowserScanResult['responses'],
      navigation: [] as BrowserScanResult['navigation'],
    };
    let context: BrowserContext | null = null;
    try {
      context = await this.browserManager.createIsolatedContext();
      const page = await context.newPage();
      const navigationObserver = new NavigationObserver(page, startedAt);
      const networkObserver = new NetworkObserver(page, startedAt, hostname);
      const cookieObserver = new CookieObserver(context, startedAt);
      const consentObserver = new ConsentObserver(page, startedAt);
      const storageObserver = new StorageObserver(page, startedAt);

      navigationObserver.recordStart(input.targetUrl);
      await page.goto(input.targetUrl, {
        timeout: input.timeoutMs,
        waitUntil: 'domcontentloaded',
      });
      await page
        .waitForLoadState('load', { timeout: 5000 })
        .catch(() => undefined);

      const bannerDetected = await consentObserver.waitForBanner(
        REJECT_BANNER_WAIT_MS,
      );
      if (!bannerDetected) {
        return { ...empty, navigation: navigationObserver.getEvents(), consentEvents: consentObserver.getEvents() };
      }

      await page.waitForTimeout(BANNER_SETTLE_MS);
      const rejected = await consentObserver.attemptReject();
      let cookies: BrowserScanResult['cookies'] = [];
      let storage: BrowserScanResult['storage'] = [];
      if (rejected) {
        await this.settleAfterConsent(page);
        cookies = await cookieObserver.snapshot();
        storage = await storageObserver.snapshot();
      }

      return {
        rejected,
        skipped: false,
        cookies,
        storage,
        consentEvents: consentObserver.getEvents(),
        requests: networkObserver.getRequests(),
        responses: networkObserver.getResponses(),
        navigation: navigationObserver.getEvents(),
      };
    } catch {
      return { ...empty, skipped: true };
    } finally {
      if (context) {
        await this.browserManager.closeContext(context);
      }
    }
  }

  /**
   * Dispatch benign input events (no clicks — those could navigate away) so
   * interaction-gated tag loaders fire, then scroll a little to trigger
   * scroll-based lazy loaders. Events bubble from the body so listeners on
   * elements, document and window all see them.
   */
  private async simulateUserInteraction(page: Page): Promise<void> {
    // `new Function` keeps the serialized page function free of transpiler
    // helpers (__name etc.) that do not exist inside the browser.
    const pageFn = new Function(`
      try {
        var target = document.body || document.documentElement;
        target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
        target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }));
        window.scrollTo({ top: 400, behavior: 'auto' });
        document.dispatchEvent(new Event('scroll'));
      } catch (e) {
        // Restricted context — ignore
      }
    `) as () => void;
    await page.evaluate(pageFn).catch(() => undefined);
  }

  /**
   * After a consent click, trackers often fire with a delay. Wait for the
   * network to go idle (bounded) plus a short settle so post-consent cookies,
   * storage and requests are captured consistently across scans.
   */
  private async settleAfterConsent(page: Page): Promise<void> {
    await page
      .waitForLoadState('networkidle', { timeout: 4000 })
      .catch(() => undefined);
    await page.waitForTimeout(POST_CONSENT_OBSERVATION_MS);
  }

  /**
   * Dedupe cookies by domain:name:path, keeping the EARLIEST observation.
   * First-sighting time is the best lower bound for when the cookie appeared —
   * keeping the latest snapshot would push occurredAt past the consent click
   * and misclassify before-consent cookies as after-consent.
   */
  private mergeCookies(
    ...groups: BrowserScanResult['cookies'][]
  ): BrowserScanResult['cookies'] {
    const byKey = new Map<string, BrowserScanResult['cookies'][number]>();
    for (const group of groups) {
      for (const c of group) {
        const key = `${c.domain}:${c.name}:${c.path}`;
        const existing = byKey.get(key);
        if (!existing || c.observedRelativeMs < existing.observedRelativeMs) {
          byKey.set(key, c);
        }
      }
    }
    return Array.from(byKey.values());
  }

  private sanitizeErrorMessage(message: string): string {
    return message.replace(/(\/[^\s]+)+/g, '[path]').slice(0, 500);
  }
}