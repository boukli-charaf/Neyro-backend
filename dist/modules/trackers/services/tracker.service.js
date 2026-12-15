"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TrackerService", {
    enumerable: true,
    get: function() {
        return TrackerService;
    }
});
const _common = require("@nestjs/common");
const _trackerrepository = require("../repositories/tracker.repository");
const _trackerdto = require("../dto/tracker.dto");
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
let TrackerService = class TrackerService {
    async persistMany(scanId, groups) {
        for (const group of groups){
            try {
                const trackerId = await this.repository.upsertTracker(group.provider, group.product, group.category, group.confidence);
                await this.repository.upsertScanTracker(scanId, trackerId, {
                    firstSeenAt: group.firstSeenAt,
                    triggeredAt: group.triggeredAt,
                    firstSeenRelativeMs: group.firstSeenRelativeMs,
                    lastSeenRelativeMs: group.lastSeenRelativeMs,
                    requestCount: group.requestCount,
                    consentRelation: group.consentRelation,
                    evidence: group.evidence,
                    detectionMethod: group.detectionMethod
                });
            } catch (err) {
                this.logger.error(`Failed to persist tracker ${group.provider}/${group.product}`, err);
            }
        }
    }
    async findForScan(scanId, query) {
        const [rows, total] = await Promise.all([
            this.repository.findByScanId(scanId, query.page, query.limit, {
                category: query.category,
                consentRelation: query.consentState,
                provider: query.provider
            }),
            this.repository.countByScan(scanId, {
                category: query.category,
                consentRelation: query.consentState,
                provider: query.provider
            })
        ]);
        return {
            items: rows.map((r)=>_trackerdto.TrackerDto.fromEntity(r)),
            pagination: {
                page: query.page,
                limit: query.limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / query.limit))
            }
        };
    }
    constructor(repository){
        this.repository = repository;
        this.logger = new _common.Logger(TrackerService.name);
    }
};
TrackerService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _trackerrepository.TrackerRepository === "undefined" ? Object : _trackerrepository.TrackerRepository
    ])
], TrackerService);

//# sourceMappingURL=tracker.service.js.map