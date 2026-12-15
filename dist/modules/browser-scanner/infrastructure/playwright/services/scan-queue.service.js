"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
function _export(target, all) {
    for(var name in all)Object.defineProperty(target, name, {
        enumerable: true,
        get: Object.getOwnPropertyDescriptor(all, name).get
    });
}
_export(exports, {
    get AnalysisPipelineService () {
        return AnalysisPipelineService;
    },
    get ScanQueueService () {
        return ScanQueueService;
    }
});
const _common = require("@nestjs/common");
const _browserscannerinterface = require("../../../interfaces/browser-scanner.interface");
const _scanrepository = require("../../../../scans/repositories/scan.repository");
const _scanconstants = require("../../../../scans/utils/scan.constants");
const _scanprogressservice = require("../../../../progress/services/scan-progress.service");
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
const SCAN_CONCURRENCY = 3;
/** Overall wall-clock budget for a single browser scan (env-overridable).
 *  45s was too tight for heavy sites (consent interaction + reload phases). */ const SCAN_TIMEOUT_MS = Number(process.env.SCAN_TIMEOUT_MS ?? 90_000);
/** A single transient retry before the scan is marked FAILED. */ const SCAN_MAX_ATTEMPTS = Number(process.env.SCAN_MAX_ATTEMPTS ?? 2);
let AnalysisPipelineService = class AnalysisPipelineService {
};
let ScanQueueService = class ScanQueueService {
    /** The queue is in-memory: scans left PENDING/RUNNING/PROCESSING by a
   *  previous process are orphaned forever. Fail them on boot so they stop
   *  blocking new scans and stop polling UIs. */ async onModuleInit() {
        try {
            const orphans = await this.scans.findActive();
            for (const scan of orphans){
                await this.scans.updateStatus(scan.id, _scanconstants.ScanStatus.FAILED, {
                    newError: {
                        code: 'SCAN_INTERRUPTED',
                        message: 'Scan was interrupted by a server restart',
                        timestamp: new Date().toISOString()
                    }
                });
            }
            if (orphans.length > 0) {
                this.logger.warn(`Marked ${orphans.length} orphaned scan(s) as FAILED after restart`);
            }
        } catch (err) {
            this.logger.warn(`Orphan scan sweep failed: ${err.message}`);
        }
    }
    async enqueueAnalysis(scanId) {
        this.queue.push(()=>this.runScan(scanId));
        this.drain();
    }
    drain() {
        while(this.running < this.concurrency && this.queue.length > 0){
            const task = this.queue.shift();
            this.running++;
            task().finally(()=>{
                this.running--;
                this.drain();
            });
        }
    }
    async runScan(scanId) {
        const scan = await this.scans.findById(scanId);
        if (!scan) return;
        const targetUrl = this.scans.metadataOf(scan).targetUrl;
        await this.progress?.init(scanId, 'consent');
        let lastError = null;
        for(let attempt = 1; attempt <= SCAN_MAX_ATTEMPTS; attempt++){
            try {
                const result = await this.withTimeout(this.scanner.scan({
                    scanId,
                    targetUrl,
                    timeoutMs: SCAN_TIMEOUT_MS,
                    attemptConsentInteraction: true
                }), SCAN_TIMEOUT_MS);
                if (result.outcome === 'FAILED') {
                    lastError = {
                        code: 'SCAN_EXECUTION_FAILED',
                        message: result.errors[result.errors.length - 1]?.message ?? 'Browser scan failed before observations could be collected'
                    };
                    if (attempt < SCAN_MAX_ATTEMPTS) {
                        this.logger.warn(`Scan ${scanId} attempt ${attempt} failed, retrying: ${lastError.message}`);
                        continue;
                    }
                    await this.failScan(scanId, lastError);
                    return;
                }
                if (this.analysisPipeline) {
                    await this.analysisPipeline.processObservations(scan, result);
                }
                // Guarantee progress reads 100% before the scan is marked COMPLETED.
                await this.progress?.finish(scanId, 'consent');
                await this.scans.updateStatus(scanId, _scanconstants.ScanStatus.COMPLETED, {
                    completedAt: new Date()
                });
                return;
            } catch (err) {
                const message = err?.message ?? 'Unknown error';
                this.logger.error(`Analysis failed for scan ${scanId} (attempt ${attempt})`, err);
                lastError = {
                    code: 'ANALYSIS_PIPELINE_ERROR',
                    message
                };
                if (attempt < SCAN_MAX_ATTEMPTS) continue;
                await this.failScan(scanId, lastError);
                return;
            }
        }
        // Exhausted all attempts without a terminal write — guarantee terminal state.
        await this.failScan(scanId, lastError ?? {
            code: 'SCAN_EXECUTION_FAILED',
            message: 'Scan did not complete within the time limit'
        });
    }
    async failScan(scanId, error) {
        try {
            await this.scans.updateStatus(scanId, _scanconstants.ScanStatus.FAILED, {
                newError: {
                    ...error,
                    timestamp: new Date().toISOString()
                }
            });
        } catch (err) {
            this.logger.error(`Failed to mark scan ${scanId} as FAILED`, err);
        }
    }
    /** Reject a promise that does not settle within `ms`. */ withTimeout(promise, ms) {
        let timer;
        const timeout = new Promise((_, reject)=>{
            timer = setTimeout(()=>reject(new Error(`Scan timed out after ${ms}ms`)), ms);
        });
        return Promise.race([
            promise,
            timeout
        ]).finally(()=>clearTimeout(timer));
    }
    constructor(scanner, scans, analysisPipeline, progress){
        this.scanner = scanner;
        this.scans = scans;
        this.analysisPipeline = analysisPipeline;
        this.progress = progress;
        this.logger = new _common.Logger(ScanQueueService.name);
        this.concurrency = SCAN_CONCURRENCY;
        this.running = 0;
        this.queue = [];
    }
};
ScanQueueService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_param(0, (0, _common.Inject)(_browserscannerinterface.BROWSER_SCANNER)),
    _ts_param(1, (0, _common.Inject)((0, _common.forwardRef)(()=>_scanrepository.ScanRepository))),
    _ts_param(2, (0, _common.Optional)()),
    _ts_param(3, (0, _common.Optional)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof BrowserScanner === "undefined" ? Object : BrowserScanner,
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository,
        typeof AnalysisPipelineService === "undefined" ? Object : AnalysisPipelineService,
        typeof _scanprogressservice.ScanProgressService === "undefined" ? Object : _scanprogressservice.ScanProgressService
    ])
], ScanQueueService);

//# sourceMappingURL=scan-queue.service.js.map