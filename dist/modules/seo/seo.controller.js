"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "SeoController", {
    enumerable: true,
    get: function() {
        return SeoController;
    }
});
const _common = require("@nestjs/common");
const _throttler = require("@nestjs/throttler");
const _seoservice = require("./seo.service");
const _seoscanjobservice = require("./seo-scan-job.service");
const _requireauthdecorator = require("../../shared/decorators/require-auth.decorator");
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
let SeoController = class SeoController {
    async analyze(hostname, maxPages, refresh) {
        // Serve a fresh cached result when available so repeated page loads don't
        // re-run the (expensive, multi-minute) browser crawl. A `refresh=true`
        // query forces a brand-new analysis on demand (e.g. the "Scan" button).
        if (refresh !== 'true') {
            const cached = this.seoService.getCachedResult(hostname);
            if (cached) {
                return cached;
            }
        }
        return this.seoService.analyze(hostname, {
            maxPages: maxPages ? parseInt(maxPages, 10) : undefined
        });
    }
    /** Kick off a background sitemap-first scan. Returns immediately. */ async run(hostname) {
        return this.job.start(hostname);
    }
    /** Poll background scan progress. */ progress(hostname) {
        return this.job.getState(hostname);
    }
    constructor(seoService, job){
        this.seoService = seoService;
        this.job = job;
    }
};
_ts_decorate([
    (0, _throttler.Throttle)({
        default: {
            limit: 20,
            ttl: 60_000
        }
    }),
    (0, _common.Get)(':hostname'),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_param(1, (0, _common.Query)('maxPages')),
    _ts_param(2, (0, _common.Query)('refresh')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoController.prototype, "analyze", null);
_ts_decorate([
    (0, _throttler.Throttle)({
        default: {
            limit: 5,
            ttl: 60_000
        }
    }),
    (0, _common.Post)(':hostname/run'),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], SeoController.prototype, "run", null);
_ts_decorate([
    (0, _common.Get)(':hostname/progress'),
    _ts_param(0, (0, _common.Param)('hostname')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], SeoController.prototype, "progress", null);
SeoController = _ts_decorate([
    (0, _common.Controller)({
        path: 'seo',
        version: '1'
    }),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _seoservice.SeoService === "undefined" ? Object : _seoservice.SeoService,
        typeof _seoscanjobservice.SeoScanJobService === "undefined" ? Object : _seoscanjobservice.SeoScanJobService
    ])
], SeoController);

//# sourceMappingURL=seo.controller.js.map