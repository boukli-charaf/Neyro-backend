"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "UrlNormalizer", {
    enumerable: true,
    get: function() {
        return UrlNormalizer;
    }
});
const ALLOWED_PROTOCOLS = new Set([
    'http:',
    'https:'
]);
let UrlNormalizer = class UrlNormalizer {
    static normalize(rawUrl) {
        let parsed;
        try {
            parsed = new URL(rawUrl);
        } catch  {
            throw new Error('INVALID_URL');
        }
        if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
            throw new Error('UNSUPPORTED_PROTOCOL');
        }
        const hostname = parsed.hostname.toLowerCase();
        const origin = `${parsed.protocol}//${parsed.host}`;
        return {
            hostname,
            origin,
            registrableDomain: this.registrableDomain(hostname)
        };
    }
    /** Naive eTLD+1 extraction — swap for `psl`/`tldts` in production. */ static registrableDomain(hostname) {
        const parts = hostname.split('.');
        if (parts.length <= 2) return hostname;
        return parts.slice(-2).join('.');
    }
    static isSameSite(hostA, hostB) {
        return this.registrableDomain(hostA) === this.registrableDomain(hostB);
    }
};

//# sourceMappingURL=url-normalizer.js.map