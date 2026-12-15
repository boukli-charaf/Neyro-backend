"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ConsentObserver", {
    enumerable: true,
    get: function() {
        return ConsentObserver;
    }
});
/**
 * Detects and, when safe, interacts with common consent-management UI.
 * Only ever clicks controls matched against an explicit allow-list of
 * known accept/reject text patterns — never arbitrary buttons.
 */ const ACCEPT_TEXT_PATTERNS = [
    // English
    /accept all/i,
    /^accept$/i,
    /allow all/i,
    /agree/i,
    /i accept/i,
    /accept cookies/i,
    // French
    /tout accepter/i,
    /^accepter$/i,
    /j'accepte/i,
    // Spanish
    /aceptar todo/i,
    /^aceptar$/i,
    /acepto/i,
    // Arabic
    /قبول الكل/,
    /^قبول$/,
    /أوافق/
];
const REJECT_TEXT_PATTERNS = [
    // English
    /reject all/i,
    /^reject$/i,
    /decline all/i,
    /deny all/i,
    /refuse all/i,
    /disagree/i,
    /continue without/i,
    // French
    /tout refuser/i,
    /^refuser$/i,
    /je refuse/i,
    // Spanish
    /rechazar todo/i,
    /^rechazar$/i,
    /rechazo/i,
    // Arabic
    /رفض الكل/,
    /^رفض$/,
    /أرفض/
];
/**
 * Text that indicates an actionable consent control (not a footer link to a
 * policy page). Deliberately excludes bare "cookie"/"policy" so links like
 * "Cookie policy" never qualify a page element as a banner.
 */ const CONSENT_ACTION_RE = /accept|reject|decline|deny|agree|refuse|accepter|refuser|rejeter|aceptar|rechazar|acepto|confirm|manage|preference|param[eè]tre|customize|got it|قبول|أوافق|رفض|أرفض/i;
const CONTROL_SELECTOR = 'button, a, [role="button"], [role="link"], input[type="button"], input[type="submit"]';
const BANNER_SELECTORS = [
    '[id*="cookie" i]',
    '[class*="cookie" i]',
    '[id*="consent" i]',
    '[class*="consent" i]',
    // Common CMP containers
    '#onetrust-banner-sdk',
    '#onetrust-consent-sdk',
    '.cmpbox',
    '#CybotCookiebotDialog',
    '#didomi-host',
    '[data-testid="qc-cmp2-container"]',
    '#truste-consent-track',
    '.cc-window',
    '[class*="cmp-container" i]',
    '[id*="usercentrics-root" i]'
];
let ConsentObserver = class ConsentObserver {
    async detectBanner() {
        for (const selector of BANNER_SELECTORS){
            const els = this.page.locator(selector);
            const count = Math.min(await els.count().catch(()=>0), 8);
            for(let i = 0; i < count; i++){
                const el = els.nth(i);
                // NOTE: no isVisible() gate here — CMP containers often have zero
                // size because the visible banner is a fixed-position child. The
                // visibility check happens per-control inside looksLikeConsentUi.
                if (await this.looksLikeConsentUi(el)) {
                    this.banner = el;
                    this.record('BANNER_DETECTED', selector);
                    this.bannerDetected = true;
                    return true;
                }
            }
        }
        return false;
    }
    /**
   * A real consent banner is a visible overlay containing actionable consent
   * controls (Accept / Reject / Manage…). Footer elements that merely mention
   * "cookie" (policy links, settings nav items) fail this check, which keeps
   * bannerDetected stable across scans instead of flipping on DOM timing.
   */ async looksLikeConsentUi(el) {
        try {
            // NOTE: built via `new Function` so the serialized page function never
            // references transpiler helpers (__name etc.) that don't exist in the
            // browser context.
            const pageFn = new Function('node', 'arg', `
        var actionRe = new RegExp(arg.actionSource, 'i');
        var controlSel = arg.controlSel;
        function isVisible(e) {
          return e.getClientRects().length > 0 || e.offsetWidth > 0 || e.offsetHeight > 0;
        }
        function textOf(c) {
          return ((c.value || c.innerText || c.textContent || '') + '').trim();
        }
        var controls = Array.prototype.filter.call(
          node.querySelectorAll(controlSel), isVisible);
        var texts = controls.map(textOf);
        var self = node;
        if (self.matches && self.matches(controlSel) && isVisible(self)) {
          texts.push(textOf(self));
        }
        var matches = texts.filter(function (t) { return t && actionRe.test(t); });
        if (matches.length === 0) return false;

        // Overlays (fixed/sticky) are banners; inline elements need at least
        // two distinct consent actions to qualify. The positioned element may
        // be an ancestor OR a descendant of the matched node (CMP SDK
        // containers are often zero-size wrappers around a fixed child).
        var cur = node;
        var overlay = false;
        while (cur && cur !== document.body) {
          var pos = getComputedStyle(cur).position;
          if (pos === 'fixed' || pos === 'sticky') { overlay = true; break; }
          cur = cur.parentElement;
        }
        if (!overlay) {
          var candidates = Array.prototype.slice.call(
            node.querySelectorAll('div, section, aside, dialog'), 0, 60);
          for (var i = 0; i < candidates.length; i++) {
            var p = getComputedStyle(candidates[i]).position;
            if (p === 'fixed' || p === 'sticky') { overlay = true; break; }
          }
        }
        return overlay || matches.length >= 2;
        `);
            return await el.evaluate(pageFn, {
                actionSource: CONSENT_ACTION_RE.source,
                controlSel: CONTROL_SELECTOR
            });
        } catch  {
            return false;
        }
    }
    /**
   * Polls for a consent banner until it appears or the timeout elapses.
   * CMP banners are injected asynchronously (often 2-5s after DOMContentLoaded),
   * so a single check produces flaky scan-to-scan results.
   */ async waitForBanner(timeoutMs = 8000, intervalMs = 300) {
        const deadline = Date.now() + timeoutMs;
        while(Date.now() < deadline){
            if (await this.detectBanner()) return true;
            await this.page.waitForTimeout(intervalMs);
        }
        return this.detectBanner();
    }
    /** Phase B: attempt a constrained accept interaction, recording the exact click time. */ async attemptAccept() {
        return this.attemptClick(ACCEPT_TEXT_PATTERNS, 'ACCEPT_CLICKED');
    }
    /** Attempt a constrained reject interaction. */ async attemptReject() {
        return this.attemptClick(REJECT_TEXT_PATTERNS, 'REJECT_CLICKED');
    }
    /**
   * Try each allow-listed pattern against buttons AND links (CMPs use both),
   * scoped to the detected banner first so a same-named control elsewhere on
   * the page is never clicked by mistake.
   */ async attemptClick(patterns, kind) {
        const scopes = this.banner ? [
            this.banner,
            this.page
        ] : [
            this.page
        ];
        for (const pattern of patterns){
            for (const role of [
                'button',
                'link'
            ]){
                for (const scope of scopes){
                    const control = scope.getByRole(role, {
                        name: pattern
                    }).first();
                    if (await control.count().catch(()=>0)) {
                        try {
                            await control.click({
                                timeout: 4000
                            });
                            this.record(kind);
                            return true;
                        } catch  {
                        // Element found but not clickable yet — try next candidate
                        }
                    }
                }
            }
        }
        // Only emit STATE_UNKNOWN when a banner was actually present but no
        // recognizable accept control could be clicked. Emitting it on pages with
        // no consent mechanism causes consent detection to report a banner as
        // present, which suppresses every finding and forces a score of 100.
        if (kind === 'ACCEPT_CLICKED' && this.bannerDetected) {
            this.record('STATE_UNKNOWN');
        }
        return false;
    }
    record(kind, cmpHint) {
        const now = Date.now();
        this.events.push({
            kind,
            timestamp: new Date(now).toISOString(),
            relativeTimeMs: now - this.scanStartedAt,
            cmpHint
        });
    }
    getEvents() {
        return this.events;
    }
    constructor(page, scanStartedAt){
        this.page = page;
        this.scanStartedAt = scanStartedAt;
        this.events = [];
        this.bannerDetected = false;
        this.banner = null;
    }
};

//# sourceMappingURL=consent-observer.js.map