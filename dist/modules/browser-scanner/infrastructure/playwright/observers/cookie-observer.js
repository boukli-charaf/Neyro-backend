"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CookieObserver", {
    enumerable: true,
    get: function() {
        return CookieObserver;
    }
});
let CookieObserver = class CookieObserver {
    /** Cookie *existence* at inspection time — never claim exact creation timing. */ async snapshot() {
        const cookies = await this.context.cookies();
        const now = Date.now();
        return cookies.map((c)=>({
                name: c.name,
                domain: c.domain,
                path: c.path,
                secure: c.secure,
                httpOnly: c.httpOnly,
                sameSite: c.sameSite ?? 'Unspecified',
                expires: c.expires && c.expires > 0 ? c.expires : null,
                observedAt: new Date(now).toISOString(),
                observedRelativeMs: now - this.scanStartedAt,
                timingConfidence: 'OBSERVED'
            }));
    }
    constructor(context, scanStartedAt){
        this.context = context;
        this.scanStartedAt = scanStartedAt;
    }
};

//# sourceMappingURL=cookie-observer.js.map