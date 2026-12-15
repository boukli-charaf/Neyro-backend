"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "NetworkObserver", {
    enumerable: true,
    get: function() {
        return NetworkObserver;
    }
});
const _urlnormalizer = require("../../../../../shared/utils/url-normalizer");
const SENSITIVE_HEADER_PREFIXES = [
    'authorization',
    'cookie',
    'x-api-key'
];
let NetworkObserver = class NetworkObserver {
    install() {
        this.page.on('request', (req)=>this.onRequest(req));
        this.page.on('response', (res)=>this.onResponse(res));
    }
    onRequest(request) {
        // Never persist bodies/headers with credentials — evidence only.
        let hostname;
        try {
            hostname = new URL(request.url()).hostname.toLowerCase();
        } catch  {
            return;
        }
        const now = Date.now();
        const isThirdParty = !_urlnormalizer.UrlNormalizer.isSameSite(hostname, this.siteHostname);
        const observation = {
            url: this.stripSensitiveQueryParams(request.url()),
            hostname,
            method: request.method(),
            resourceType: this.mapResourceType(request.resourceType()),
            initiator: request.frame()?.url(),
            timestamp: new Date(now).toISOString(),
            relativeTimeMs: now - this.scanStartedAt,
            frameUrl: request.frame()?.url(),
            isThirdParty
        };
        this.requests.push(observation);
    }
    onResponse(response) {
        const now = Date.now();
        this.responses.push({
            url: this.stripSensitiveQueryParams(response.url()),
            status: response.status(),
            resourceType: this.mapResourceType(response.request().resourceType()),
            timestamp: new Date(now).toISOString(),
            relativeTimeMs: now - this.scanStartedAt
        });
    }
    mapResourceType(type) {
        const known = [
            'document',
            'script',
            'stylesheet',
            'image',
            'font',
            'xhr',
            'fetch',
            'media',
            'websocket',
            'other'
        ];
        return known.includes(type) ? type : 'other';
    }
    /** Do not persist auth tokens or session identifiers embedded in query strings. */ stripSensitiveQueryParams(rawUrl) {
        try {
            const url = new URL(rawUrl);
            const sensitiveKeys = [
                'token',
                'auth',
                'session',
                'apikey',
                'api_key',
                'password'
            ];
            for (const key of Array.from(url.searchParams.keys())){
                if (sensitiveKeys.some((s)=>key.toLowerCase().includes(s))) {
                    url.searchParams.set(key, 'REDACTED');
                }
            }
            return url.toString();
        } catch  {
            return rawUrl;
        }
    }
    getRequests() {
        return this.requests;
    }
    getResponses() {
        return this.responses;
    }
    constructor(page, scanStartedAt, siteHostname){
        this.page = page;
        this.scanStartedAt = scanStartedAt;
        this.siteHostname = siteHostname;
        this.requests = [];
        this.responses = [];
        this.seen = new Set();
        this.install();
    }
};

//# sourceMappingURL=network-observer.js.map