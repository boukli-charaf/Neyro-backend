"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TrackerDto", {
    enumerable: true,
    get: function() {
        return TrackerDto;
    }
});
let TrackerDto = class TrackerDto {
    static fromEntity(entity) {
        const dto = new TrackerDto();
        dto.id = entity.id;
        dto.provider = {
            name: entity.provider
        };
        dto.product = {
            name: entity.product
        };
        dto.category = entity.category ?? 'UNKNOWN';
        const meta = entity.metadata ?? {};
        dto.detection = {
            method: meta.detectionMethod ?? 'NETWORK_REQUEST',
            confidence: entity.confidence ?? undefined
        };
        dto.timing = {
            firstSeenAt: entity.firstSeenAt?.toISOString() ?? new Date(0).toISOString(),
            firstSeenRelativeMs: meta.firstSeenRelativeMs,
            lastSeenAt: entity.lastSeenAt?.toISOString() ?? new Date(0).toISOString()
        };
        dto.requests = {
            count: entity.requestCount
        };
        dto.consent = {
            state: entity.consentRelation ?? 'CONSENT_UNKNOWN'
        };
        dto.evidence = meta.evidence ?? {};
        return dto;
    }
};

//# sourceMappingURL=tracker.dto.js.map