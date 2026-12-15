"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ConsentService", {
    enumerable: true,
    get: function() {
        return ConsentService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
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
let ConsentService = class ConsentService {
    async analyze(scanId, events) {
        const consentEvents = events.filter((e)=>e.type === 'CONSENT_DETECTED' || e.type === 'CONSENT_CHANGED').map((e)=>{
            const data = e.metadata ?? {};
            const state = typeof data.state === 'string' ? data.state : 'UNKNOWN';
            return {
                occurredAt: e.occurredAt,
                state,
                provider: data.provider,
                source: data.source
            };
        }).sort((a, b)=>a.occurredAt.getTime() - b.occurredAt.getTime());
        // Idempotent: clear any prior run before persisting.
        await this.prisma.consentEvent.deleteMany({
            where: {
                scanId
            }
        });
        if (consentEvents.length > 0) {
            await this.prisma.consentEvent.createMany({
                data: consentEvents.map((e)=>({
                        scanId,
                        eventType: e.state === 'GRANTED' || e.state === 'REJECTED' ? 'STATE_CHANGED' : 'BANNER_DETECTED',
                        occurredAt: e.occurredAt,
                        state: e.state,
                        provider: typeof e.provider === 'string' ? e.provider : undefined,
                        source: typeof e.source === 'string' ? e.source : undefined
                    }))
            });
        }
        const bannerDetected = consentEvents.some((e)=>e.state !== 'GRANTED' && e.state !== 'REJECTED');
        const granted = consentEvents.find((e)=>e.state === 'GRANTED');
        // No consent events at all means the page presented no consent UI — that is a
        // definite "not given" state, not an unknown one.
        const initialState = consentEvents.length ? consentEvents[0].state : 'NOT_GIVEN';
        const finalState = consentEvents.length ? consentEvents[consentEvents.length - 1].state : 'NOT_GIVEN';
        return {
            initialState,
            finalState,
            grantedAt: granted?.occurredAt,
            bannerDetected
        };
    }
    /**
   * Derive one trustworthy verdict from the 3-phase clean-room observation.
   * - No banner + observations  -> NO_BANNER (tracking with no choice offered)
   * - Trackers before consent    -> IGNORES_CONSENT
   * - Banner + nothing before    -> RESPECTS_CONSENT (choice was honoured)
   * - Ambiguous (unknown timing) -> PARTIAL / UNDETERMINED (never guessed)
   */ computeVerdict(input) {
        const { bannerDetected, trackersBeforeConsent, trackersUnknown, finalState, hasObservations } = input;
        if (!bannerDetected) {
            return hasObservations ? 'NO_BANNER' : 'UNDETERMINED';
        }
        if (trackersBeforeConsent > 0) return 'IGNORES_CONSENT';
        if (trackersUnknown > 0 && finalState !== 'GRANTED') return 'PARTIAL';
        if (finalState === 'GRANTED' || finalState === 'REJECTED') {
            return 'RESPECTS_CONSENT';
        }
        return 'UNDETERMINED';
    }
    constructor(prisma){
        this.prisma = prisma;
        this.logger = new _common.Logger(ConsentService.name);
    }
};
ConsentService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], ConsentService);

//# sourceMappingURL=consent.service.js.map