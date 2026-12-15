"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "PlaywrightBrowserScanner", {
    enumerable: true,
    get: function() {
        return PlaywrightBrowserScanner;
    }
});
const _common = require("@nestjs/common");
const _browsermanagerservice = require("../services/browser-manager.service");
const _targetvalidatorservice = require("../services/target-validator.service");
const _scanprogressservice = require("../../../../progress/services/scan-progress.service");
const _consentobserver = require("./consent-observer");
const _cookieobserver = require("./cookie-observer");
const _navigationobserver = require("./navigation-observer");
const _networkobserver = require("./network-observer");
const _storageobserver = require("./storage-observer");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}
function _ts_param(paramIndex, decorator) {
    return function(target, key) {
        decorator(target, key, paramIndex);
    };
}
const POST_CONSENT_OBSERVATION_MS = 1500;
const BANNER_SETTLE_MS = 500;
const BANNER_WAIT_MS = 8000;
const REJECT_BANNER_WAIT_MS = 8000;
const TRACKER_OBSERVATION_MS = 12000;
const TYPE = 'consent';
let PlaywrightBrowserScanner = class PlaywrightBrowserScanner {
    async scan(input) {
        const startedAt = Date.now();
        const errors = [];
        let context = null;
        let outcome = 'COMPLETED';
        const pid = this.progress;
        try {
            await this.targetValidator.assertSafeTarget(input.targetUrl);
            await pid?.start(input.scanId, 'browser_start', TYPE);
            context = await this.browserManager.createIsolatedContext();
            await pid?.complete(input.scanId, 'browser_start', TYPE, {
                detail: 'Browser ready',
                severity: 'ok'
            });
            const page = await context.newPage();
            await pid?.start(input.scanId, 'page_load', TYPE);
            const hostname = new URL(input.targetUrl).hostname;
            const navigationObserver = new _navigationobserver.NavigationObserver(page, startedAt);
            const networkObserver = new _networkobserver.NetworkObserver(page, startedAt, hostname);
            const cookieObserver = new _cookieobserver.CookieObserver(context, startedAt);
            const consentObserver = new _consentobserver.ConsentObserver(page, startedAt);
            const storageObserver = new _storageobserver.StorageObserver(page, startedAt);
            navigationObserver.recordStart(input.targetUrl);
            const response = await page.goto(input.targetUrl, {
                timeout: input.timeoutMs,
                waitUntil: 'domcontentloaded'
            });
            if (response) {
                const chain = response.request().redirectedFrom();
                if (chain) {
                    await this.targetValidator.assertSafeRedirectChain([
                        response.url()
                    ]);
                }
            }
            // Wait for the load event (bounded) so late resources finish, then give
            // the CMP script a moment before polling for the banner.
            await page.waitForLoadState('load', {
                timeout: 5000
            }).catch(()=>undefined);
            await page.waitForTimeout(500);
            await pid?.complete(input.scanId, 'page_load', TYPE, {
                detail: 'Website loaded',
                severity: 'ok'
            });
            await pid?.start(input.scanId, 'consent_banner', TYPE);
            const bannerDetected = await consentObserver.waitForBanner(BANNER_WAIT_MS);
            await pid?.complete(input.scanId, 'consent_banner', TYPE, bannerDetected ? {
                detail: 'Cookie banner found',
                severity: 'ok'
            } : {
                detail: 'No cookie banner found',
                severity: 'warn'
            });
            await pid?.start(input.scanId, 'consent_before', TYPE);
            const preConsentCookies = await cookieObserver.snapshot();
            const preConsentStorage = await storageObserver.snapshot();
            await pid?.complete(input.scanId, 'consent_before', TYPE, {
                detail: `${preConsentCookies.length} cookies before a choice`,
                severity: preConsentCookies.length > 0 ? 'warn' : 'ok'
            });
            let postConsentCookies = preConsentCookies;
            let postConsentStorage = preConsentStorage;
            let postRejectCookies = [];
            let postRejectStorage = [];
            let rejectConsentEvents = [];
            let rejectRequests = [];
            let rejectResponses = [];
            let rejectNavigation = [];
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
                    await pid?.complete(input.scanId, 'consent_accept', TYPE, {
                        detail: 'Accepted',
                        severity: 'ok'
                    });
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
                        severity: rejectRun.rejected ? 'ok' : rejectRun.skipped ? null : 'warn'
                    });
                } else {
                    await pid?.complete(input.scanId, 'consent_accept', TYPE, {
                        detail: 'No accept option',
                        severity: 'warn'
                    });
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
            await page.waitForLoadState('networkidle', {
                timeout: TRACKER_OBSERVATION_MS
            }).catch(()=>undefined);
            await page.waitForTimeout(1000);
            const trackerCookies = await cookieObserver.snapshot();
            const trackerStorage = await storageObserver.snapshot();
            await pid?.complete(input.scanId, 'tracker_observation', TYPE, {
                detail: 'Deferred trackers checked',
                severity: 'ok'
            });
            navigationObserver.recordCompleted(page.url());
            return {
                scanId: input.scanId,
                startedAt: new Date(startedAt).toISOString(),
                finishedAt: new Date().toISOString(),
                navigation: [
                    ...navigationObserver.getEvents(),
                    ...rejectNavigation
                ],
                requests: [
                    ...networkObserver.getRequests(),
                    ...rejectRequests
                ],
                responses: [
                    ...networkObserver.getResponses(),
                    ...rejectResponses
                ],
                cookies: this.mergeCookies(preConsentCookies, postConsentCookies, trackerCookies, postRejectCookies),
                storage: [
                    ...postConsentStorage,
                    ...postRejectStorage,
                    ...trackerStorage
                ],
                consentEvents: [
                    ...consentObserver.getEvents(),
                    ...rejectConsentEvents
                ],
                errors,
                outcome
            };
        } catch (err) {
            const error = err;
            this.logger.warn(`Scan ${input.scanId} failed: ${error.message}`);
            const msg = this.sanitizeErrorMessage(error.message);
            errors.push({
                code: 'SCAN_EXECUTION_ERROR',
                message: msg,
                timestamp: new Date().toISOString()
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
                outcome
            };
        } finally{
            if (context) {
                await this.browserManager.closeContext(context);
            }
        }
    }
    /**
   * Reject leg in a fresh isolated context: a brand-new visitor who clicks
   * Reject. Deterministic — the banner always appears because no consent
   * state carries over from the accept leg.
   */ async runRejectPhase(input, startedAt, hostname) {
        const empty = {
            rejected: false,
            skipped: false,
            cookies: [],
            storage: [],
            consentEvents: [],
            requests: [],
            responses: [],
            navigation: []
        };
        let context = null;
        try {
            context = await this.browserManager.createIsolatedContext();
            const page = await context.newPage();
            const navigationObserver = new _navigationobserver.NavigationObserver(page, startedAt);
            const networkObserver = new _networkobserver.NetworkObserver(page, startedAt, hostname);
            const cookieObserver = new _cookieobserver.CookieObserver(context, startedAt);
            const consentObserver = new _consentobserver.ConsentObserver(page, startedAt);
            const storageObserver = new _storageobserver.StorageObserver(page, startedAt);
            navigationObserver.recordStart(input.targetUrl);
            await page.goto(input.targetUrl, {
                timeout: input.timeoutMs,
                waitUntil: 'domcontentloaded'
            });
            await page.waitForLoadState('load', {
                timeout: 5000
            }).catch(()=>undefined);
            const bannerDetected = await consentObserver.waitForBanner(REJECT_BANNER_WAIT_MS);
            if (!bannerDetected) {
                return {
                    ...empty,
                    navigation: navigationObserver.getEvents(),
                    consentEvents: consentObserver.getEvents()
                };
            }
            await page.waitForTimeout(BANNER_SETTLE_MS);
            const rejected = await consentObserver.attemptReject();
            let cookies = [];
            let storage = [];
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
                navigation: navigationObserver.getEvents()
            };
        } catch  {
            return {
                ...empty,
                skipped: true
            };
        } finally{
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
   */ async simulateUserInteraction(page) {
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
    `);
        await page.evaluate(pageFn).catch(()=>undefined);
    }
    /**
   * After a consent click, trackers often fire with a delay. Wait for the
   * network to go idle (bounded) plus a short settle so post-consent cookies,
   * storage and requests are captured consistently across scans.
   */ async settleAfterConsent(page) {
        await page.waitForLoadState('networkidle', {
            timeout: 4000
        }).catch(()=>undefined);
        await page.waitForTimeout(POST_CONSENT_OBSERVATION_MS);
    }
    /**
   * Dedupe cookies by domain:name:path, keeping the EARLIEST observation.
   * First-sighting time is the best lower bound for when the cookie appeared —
   * keeping the latest snapshot would push occurredAt past the consent click
   * and misclassify before-consent cookies as after-consent.
   */ mergeCookies(...groups) {
        const byKey = new Map();
        for (const group of groups){
            for (const c of group){
                const key = `${c.domain}:${c.name}:${c.path}`;
                const existing = byKey.get(key);
                if (!existing || c.observedRelativeMs < existing.observedRelativeMs) {
                    byKey.set(key, c);
                }
            }
        }
        return Array.from(byKey.values());
    }
    sanitizeErrorMessage(message) {
        return message.replace(/(\/[^\s]+)+/g, '[path]').slice(0, 500);
    }
    constructor(browserManager, targetValidator, progress){
        this.browserManager = browserManager;
        this.targetValidator = targetValidator;
        this.progress = progress;
        this.logger = new _common.Logger(PlaywrightBrowserScanner.name);
    }
};
PlaywrightBrowserScanner = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_param(2, (0, _common.Optional)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _browsermanagerservice.BrowserManagerService === "undefined" ? Object : _browsermanagerservice.BrowserManagerService,
        typeof _targetvalidatorservice.TargetValidatorService === "undefined" ? Object : _targetvalidatorservice.TargetValidatorService,
        typeof _scanprogressservice.ScanProgressService === "undefined" ? Object : _scanprogressservice.ScanProgressService
    ])
], PlaywrightBrowserScanner);

//# sourceMappingURL=playwright-browser-observer.js.map