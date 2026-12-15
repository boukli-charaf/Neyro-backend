"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "FindingStateService", {
    enumerable: true,
    get: function() {
        return FindingStateService;
    }
});
const _common = require("@nestjs/common");
const _crypto = require("crypto");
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
let FindingStateService = class FindingStateService {
    fingerprint(websiteId, finding) {
        const target = finding.relatedTrackerId ?? finding.relatedCookieId ?? finding.relatedEventId ?? '';
        return (0, _crypto.createHash)('sha1').update(`${websiteId}|${finding.type}|${target}`).digest('hex');
    }
    /** Reconcile FindingState rows after a completed scan. */ async syncAfterScan(websiteId, scanId, findings) {
        const now = new Date();
        const seen = new Set();
        for (const finding of findings){
            const fp = this.fingerprint(websiteId, finding);
            seen.add(fp);
            const existing = await this.prisma.findingState.findUnique({
                where: {
                    websiteId_fingerprint: {
                        websiteId,
                        fingerprint: fp
                    }
                }
            });
            if (!existing) {
                await this.prisma.findingState.create({
                    data: {
                        websiteId,
                        fingerprint: fp,
                        type: finding.type,
                        status: 'OPEN',
                        firstSeenAt: now,
                        lastSeenAt: now
                    }
                });
            } else {
                await this.prisma.findingState.update({
                    where: {
                        id: existing.id
                    },
                    data: {
                        lastSeenAt: now,
                        resolvedAt: null,
                        status: existing.status === 'RESOLVED' ? 'REGRESSED' : 'OPEN'
                    }
                });
            }
        }
        // Any OPEN/REGRESSED state not seen this scan is now resolved.
        const openStates = await this.prisma.findingState.findMany({
            where: {
                websiteId,
                status: {
                    in: [
                        'OPEN',
                        'REGRESSED'
                    ]
                }
            }
        });
        for (const state of openStates){
            if (seen.has(state.fingerprint)) continue;
            await this.prisma.findingState.update({
                where: {
                    id: state.id
                },
                data: {
                    status: 'RESOLVED',
                    resolvedAt: now
                }
            });
        }
    }
    async listForWebsite(websiteId) {
        return this.prisma.findingState.findMany({
            where: {
                websiteId
            },
            orderBy: [
                {
                    status: 'asc'
                },
                {
                    lastSeenAt: 'desc'
                }
            ]
        });
    }
    constructor(prisma){
        this.prisma = prisma;
    }
};
FindingStateService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], FindingStateService);

//# sourceMappingURL=finding-state.service.js.map