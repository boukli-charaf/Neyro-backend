"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "NavigationObserver", {
    enumerable: true,
    get: function() {
        return NavigationObserver;
    }
});
let NavigationObserver = class NavigationObserver {
    install() {
        this.page.on('domcontentloaded', ()=>this.record('DOM_CONTENT_LOADED'));
        this.page.on('load', ()=>this.record('LOAD'));
    }
    recordStart(url) {
        this.record('STARTED', url);
    }
    recordCompleted(url) {
        this.record('COMPLETED', url);
    }
    record(phase, urlOverride) {
        const now = Date.now();
        this.events.push({
            phase,
            url: urlOverride ?? this.page.url(),
            timestamp: new Date(now).toISOString(),
            relativeTimeMs: now - this.scanStartedAt
        });
    }
    getEvents() {
        return this.events;
    }
    constructor(page, scanStartedAt){
        this.page = page;
        this.scanStartedAt = scanStartedAt;
        this.events = [];
        this.install();
    }
};

//# sourceMappingURL=navigation-observer.js.map