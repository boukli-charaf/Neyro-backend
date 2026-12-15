"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ScanReadService", {
    enumerable: true,
    get: function() {
        return ScanReadService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _scanrepository = require("../repositories/scan.repository");
const _domainexceptions = require("../../../shared/exceptions/domain.exceptions");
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
function mapSeverity(severity) {
    switch(severity){
        case 'CRITICAL':
            return 'critical';
        case 'HIGH':
            return 'high';
        case 'MEDIUM':
            return 'medium';
        case 'LOW':
            return 'low';
        default:
            return 'info';
    }
}
function mapConsentInitial(state) {
    if (state === 'REJECTED') return 'DENIED';
    if (state === 'GRANTED') return 'GRANTED';
    if (state === 'NOT_GIVEN') return 'NOT_GIVEN';
    return 'UNKNOWN';
}
let ScanReadService = class ScanReadService {
    async getOverview(scanId, ownerId) {
        const scan = await this.scans.findByIdAndOwner(scanId, ownerId);
        if (!scan) throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        const [summary, findings, consentEvents, timelineCount] = await Promise.all([
            this.prisma.scanSummary.findUnique({
                where: {
                    scanId
                }
            }),
            this.prisma.finding.findMany({
                where: {
                    scanId
                },
                orderBy: {
                    detectedAt: 'asc'
                }
            }),
            this.prisma.consentEvent.findMany({
                where: {
                    scanId
                },
                orderBy: {
                    occurredAt: 'asc'
                }
            }),
            this.prisma.scanEvent.count({
                where: {
                    scanId
                }
            })
        ]);
        const website = await this.prisma.website.findUnique({
            where: {
                id: scan.websiteId
            }
        });
        const mappedFindings = findings.map((f)=>({
                id: f.id,
                scanId: f.scanId,
                type: f.type,
                severity: mapSeverity(f.severity),
                title: f.title,
                description: f.description,
                detectedAt: f.detectedAt.toISOString(),
                relatedTrackerId: f.relatedTrackerId ?? undefined,
                relatedCookieId: f.relatedCookieId ?? undefined,
                relatedEventId: f.relatedEventId ?? undefined
            }));
        const consentDetected = consentEvents.length > 0;
        const bannerDetected = consentEvents.some((e)=>e.state !== 'GRANTED' && e.state !== 'REJECTED');
        // No consent events means no consent UI was presented — report it as a
        // definite "not given" rather than an indeterminate "unknown".
        const initialState = consentEvents.length ? mapConsentInitial(consentEvents[0].state) : 'NOT_GIVEN';
        return {
            scanId: scan.id,
            website: {
                id: website?.id ?? scan.websiteId,
                hostname: website?.domain ?? '',
                origin: website?.normalizedUrl ?? ''
            },
            status: scan.status,
            startedAt: scan.startedAt?.toISOString() ?? scan.createdAt.toISOString(),
            completedAt: scan.completedAt?.toISOString(),
            privacyScore: summary?.privacyScore,
            grade: summary?.grade,
            compositeScore: summary?.compositeScore,
            compositeGrade: summary?.compositeGrade,
            summary: summary?.summary ? {
                title: 'Privacy behavior summary',
                description: summary.summary
            } : undefined,
            metrics: {
                trackerCount: summary?.trackerCount ?? 0,
                cookieCount: summary?.cookieCount ?? 0,
                timelineEventCount: timelineCount,
                findingCount: summary?.findingCount ?? mappedFindings.length,
                severity: {
                    critical: summary?.criticalCount ?? 0,
                    high: summary?.highCount ?? 0,
                    medium: summary?.mediumCount ?? 0,
                    low: summary?.lowCount ?? 0
                }
            },
            consent: {
                detected: consentDetected,
                bannerDetected,
                initialState,
                verdict: scan.metadata?.consentVerdict ?? null
            },
            findings: mappedFindings
        };
    }
    async getTimeline(scanId, ownerId) {
        const scan = await this.scans.findByIdAndOwner(scanId, ownerId);
        if (!scan) throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        const events = await this.prisma.scanEvent.findMany({
            where: {
                scanId
            },
            orderBy: [
                {
                    relativeTimeMs: 'asc'
                },
                {
                    occurredAt: 'asc'
                }
            ]
        });
        const items = events.map((e)=>({
                id: e.id,
                timestamp: e.occurredAt.toISOString(),
                relativeTimeMs: e.relativeTimeMs,
                type: e.type,
                title: humanizeType(e.type),
                description: describeEvent(e.type, e.metadata),
                relatedTrackerId: e.metadata?.relatedTrackerId,
                relatedCookieId: e.metadata?.relatedCookieId,
                consentState: e.consentState ?? undefined
            }));
        if (scan.startedAt) {
            items.unshift({
                id: `scan-started-${scan.id}`,
                timestamp: scan.startedAt.toISOString(),
                relativeTimeMs: 0,
                type: 'SCAN_STARTED',
                title: 'Scan started'
            });
        }
        if (scan.completedAt) {
            items.push({
                id: `scan-completed-${scan.id}`,
                timestamp: scan.completedAt.toISOString(),
                relativeTimeMs: 0,
                type: 'SCAN_COMPLETED',
                title: 'Scan completed'
            });
        }
        return {
            items
        };
    }
    async getDebug(scanId, ownerId) {
        const scan = await this.scans.findByIdAndOwner(scanId, ownerId);
        if (!scan) throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        const metadata = this.scans.metadataOf(scan);
        const [eventsCollected, summary] = await Promise.all([
            this.prisma.scanEvent.count({
                where: {
                    scanId
                }
            }),
            this.prisma.scanSummary.findUnique({
                where: {
                    scanId
                }
            })
        ]);
        return {
            scan: {
                id: scan.id,
                status: scan.status,
                startedAt: scan.startedAt?.toISOString() ?? scan.createdAt.toISOString(),
                completedAt: scan.completedAt?.toISOString()
            },
            ingestion: {
                eventsCollected,
                eventsReceived: metadata.eventsReceived,
                eventsProcessed: metadata.eventsProcessed,
                eventsFailed: metadata.eventsFailed,
                lastEventAt: metadata.lastEventAt
            },
            api: {
                backendVersion: process.env.npm_package_version ?? 'unknown',
                processingVersion: summary?.scoreVersion ?? undefined
            },
            errors: metadata.errors
        };
    }
    constructor(prisma, scans){
        this.prisma = prisma;
        this.scans = scans;
        this.logger = new _common.Logger(ScanReadService.name);
    }
};
ScanReadService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository
    ])
], ScanReadService);
function humanizeType(type) {
    return type.toLowerCase().split('_').map((w)=>w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}
function describeEvent(type, metadata) {
    if (!metadata) return undefined;
    if (type === 'NETWORK_REQUEST' && typeof metadata.url === 'string') {
        return `Request to ${metadata.url}`;
    }
    if (type === 'SCRIPT_DETECTED' && typeof metadata.src === 'string') {
        return `Script ${metadata.src}`;
    }
    if (type === 'COOKIE_DETECTED' && typeof metadata.name === 'string') {
        return `Cookie ${metadata.name}`;
    }
    if (type === 'CONSENT_DETECTED' || type === 'CONSENT_CHANGED') {
        return `Consent state: ${String(metadata.state ?? 'UNKNOWN')}`;
    }
    return undefined;
}

//# sourceMappingURL=scan-read.service.js.map