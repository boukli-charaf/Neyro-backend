"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "BrowserScanPipelineService", {
    enumerable: true,
    get: function() {
        return BrowserScanPipelineService;
    }
});
const _common = require("@nestjs/common");
const _scaneventsrepository = require("../../../../scans/events/repositories/scan-events.repository");
const _scananalysisservice = require("../../../../analysis/services/scan-analysis.service");
const _businesslegitimacyservice = require("../../../../trust/services/business-legitimacy.service");
const _monitoringservice = require("../../../../monitoring/services/monitoring.service");
const _scanprogressservice = require("../../../../progress/services/scan-progress.service");
const _scanqueueservice = require("./scan-queue.service");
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
/** Domain-boundary match: `notyouchoz.com` must not count as first-party for `youchoz.com`. */ function isFirstPartyDomain(cookieDomain, hostname) {
    const d = cookieDomain.replace(/^\.+/, '').toLowerCase();
    const h = hostname.toLowerCase();
    return d === h || d.endsWith(`.${h}`);
}
let BrowserScanPipelineService = class BrowserScanPipelineService extends _scanqueueservice.AnalysisPipelineService {
    async processObservations(scan, result) {
        const hostname = this.hostnameOf(scan);
        const events = [];
        const push = (type, occurredAt, relativeTimeMs, data)=>{
            events.push({
                clientEventId: crypto.randomUUID(),
                type: type,
                timestamp: occurredAt.toISOString(),
                relativeTimeMs,
                data
            });
        };
        for (const cookie of result.cookies){
            push('COOKIE_DETECTED', new Date(cookie.observedAt), cookie.observedRelativeMs, {
                name: cookie.name,
                domain: cookie.domain,
                path: cookie.path,
                secure: cookie.secure,
                httpOnly: cookie.httpOnly,
                sameSite: cookie.sameSite === 'Unspecified' ? undefined : cookie.sameSite,
                expiration: cookie.expires ? new Date(cookie.expires * 1000).toISOString() : undefined,
                firstParty: hostname ? isFirstPartyDomain(cookie.domain, hostname) : false,
                observedAt: cookie.observedAt
            });
        }
        for (const req of result.requests){
            push('NETWORK_REQUEST', new Date(req.timestamp), req.relativeTimeMs, {
                url: req.url,
                hostname: req.hostname,
                resourceType: req.resourceType,
                initiator: req.initiator,
                isThirdParty: req.isThirdParty,
                frameUrl: req.frameUrl
            });
            if (req.resourceType === 'script') {
                push('SCRIPT_DETECTED', new Date(req.timestamp), req.relativeTimeMs, {
                    src: req.url,
                    hostname: req.hostname
                });
            }
        }
        for (const ce of result.consentEvents){
            const mapped = this.mapConsent(ce);
            if (mapped) {
                push(mapped.type, new Date(ce.timestamp), ce.relativeTimeMs, {
                    state: mapped.state,
                    provider: ce.cmpHint,
                    source: 'browser-scanner'
                });
            }
        }
        for (const s of result.storage){
            push('STORAGE_OBSERVED', new Date(s.observedAt), s.relativeTimeMs, {
                type: s.type,
                key: s.key,
                valueLength: s.valueLength
            });
        }
        for (const nav of result.navigation){
            if (nav.phase === 'LOAD' || nav.phase === 'COMPLETED') {
                push('PAGE_LOADED', new Date(nav.timestamp), nav.relativeTimeMs, {
                    url: nav.url,
                    phase: nav.phase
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
            severity: result.requests.length > 0 ? 'warn' : 'ok'
        });
        await this.progress?.complete(scan.id, 'score', 'consent', {
            detail: 'Score ready',
            severity: 'ok'
        });
        // Trust signals (policies, phone, address, business email, HTTPS) for the
        // "does it look like a real business?" pillar. Best-effort, never blocks.
        if (this.legitimacy && hostname) {
            await this.progress?.start(scan.id, 'trust_signals', 'consent');
            try {
                await this.legitimacy.analyze(scan.websiteId, scan.id, hostname);
                await this.progress?.complete(scan.id, 'trust_signals', 'consent', {
                    detail: 'Trust signals checked',
                    severity: 'ok'
                });
            } catch (err) {
                this.logger.warn(`Legitimacy check failed for scan ${scan.id}: ${err.message}`);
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
                this.logger.warn(`Monitoring failed for scan ${scan.id}: ${err.message}`);
            }
        }
        await this.progress?.complete(scan.id, 'compare', 'consent', {
            detail: 'Compared',
            severity: 'ok'
        });
        await this.progress?.finish(scan.id, 'consent');
    }
    mapConsent(ce) {
        switch(ce.kind){
            case 'BANNER_DETECTED':
                return {
                    type: 'CONSENT_DETECTED',
                    state: 'NOT_GIVEN'
                };
            case 'ACCEPT_CLICKED':
                return {
                    type: 'CONSENT_CHANGED',
                    state: 'GRANTED'
                };
            case 'REJECT_CLICKED':
                return {
                    type: 'CONSENT_CHANGED',
                    state: 'REJECTED'
                };
            case 'STATE_UNKNOWN':
                return {
                    type: 'CONSENT_DETECTED',
                    state: 'UNKNOWN'
                };
            default:
                return null;
        }
    }
    hostnameOf(scan) {
        const meta = scan.metadata;
        if (!meta?.targetUrl) return null;
        try {
            return new URL(meta.targetUrl).hostname;
        } catch  {
            return null;
        }
    }
    constructor(scanEvents, analysis, legitimacy, monitoring, progress){
        super(), this.scanEvents = scanEvents, this.analysis = analysis, this.legitimacy = legitimacy, this.monitoring = monitoring, this.progress = progress, this.logger = new _common.Logger(BrowserScanPipelineService.name);
    }
};
BrowserScanPipelineService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_param(2, (0, _common.Optional)()),
    _ts_param(3, (0, _common.Optional)()),
    _ts_param(4, (0, _common.Optional)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _scaneventsrepository.ScanEventRepository === "undefined" ? Object : _scaneventsrepository.ScanEventRepository,
        typeof _scananalysisservice.ScanAnalysisService === "undefined" ? Object : _scananalysisservice.ScanAnalysisService,
        typeof _businesslegitimacyservice.BusinessLegitimacyService === "undefined" ? Object : _businesslegitimacyservice.BusinessLegitimacyService,
        typeof _monitoringservice.MonitoringService === "undefined" ? Object : _monitoringservice.MonitoringService,
        typeof _scanprogressservice.ScanProgressService === "undefined" ? Object : _scanprogressservice.ScanProgressService
    ])
], BrowserScanPipelineService);

//# sourceMappingURL=browser-scan-pipeline.service.js.map