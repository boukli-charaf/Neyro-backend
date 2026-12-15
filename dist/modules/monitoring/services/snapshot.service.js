"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "SnapshotService", {
    enumerable: true,
    get: function() {
        return SnapshotService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _findingstateservice = require("./finding-state.service");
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
let SnapshotService = class SnapshotService {
    async build(websiteId, scanId) {
        const scan = await this.prisma.scan.findUnique({
            where: {
                id: scanId
            }
        });
        const summary = await this.prisma.scanSummary.findUnique({
            where: {
                scanId
            }
        });
        const [trackers, cookies, findings, signals, seoRow] = await Promise.all([
            this.prisma.scanTracker.findMany({
                where: {
                    scanId
                },
                include: {
                    tracker: true
                }
            }),
            this.prisma.scanCookie.findMany({
                where: {
                    scanId
                },
                include: {
                    cookie: true
                }
            }),
            this.prisma.finding.findMany({
                where: {
                    scanId
                }
            }),
            this.prisma.businessSignal.findMany({
                where: {
                    scanId
                }
            }),
            this.prisma.seoExternalData.findFirst({
                where: {
                    websiteId,
                    sourceType: 'SEO_SNAPSHOT'
                },
                orderBy: {
                    retrievedAt: 'desc'
                }
            })
        ]);
        const consentVerdict = scan?.metadata?.consentVerdict ?? null;
        const findingStates = await this.prisma.findingState.findMany({
            where: {
                websiteId
            }
        });
        const statusByFp = new Map(findingStates.map((s)=>[
                s.fingerprint,
                s.status
            ]));
        const seoData = seoRow?.normalizedData;
        const trust = {};
        for (const type of [
            'PRIVACY_POLICY',
            'TERMS',
            'COOKIE_POLICY',
            'CONTACT',
            'PHONE',
            'ADDRESS',
            'BUSINESS_EMAIL',
            'HTTPS'
        ]){
            const s = signals.find((x)=>x.type === type);
            trust[type] = s ? s.status === 'FOUND' || s.status === 'FOUND_VALID' : false;
        }
        return {
            scanId,
            createdAt: (scan?.createdAt ?? new Date()).toISOString(),
            scores: {
                overall: summary?.privacyScore ?? null,
                grade: summary?.grade ?? null
            },
            consentVerdict,
            trackers: trackers.map((t)=>{
                const domain = t.metadata?.hostname ?? t.tracker.provider;
                const key = `${t.tracker.provider}|${domain}`;
                return {
                    key,
                    provider: t.tracker.provider,
                    domain,
                    consentRelation: t.consentRelation
                };
            }),
            cookies: cookies.map((c)=>c.cookie.name),
            findings: findings.map((f)=>({
                    fingerprint: this.findingState.fingerprint(websiteId, f),
                    type: f.type,
                    severity: f.severity,
                    status: statusByFp.get(this.findingState.fingerprint(websiteId, f)) ?? 'OPEN'
                })),
            trust,
            seo: seoData ? {
                score: seoData.score ?? null,
                pages: (seoData.pages ?? []).map((p)=>({
                        slug: p.slug,
                        title: p.title,
                        hasDescription: p.descriptionMatch,
                        status: p.status
                    }))
            } : null
        };
    }
    async save(websiteId, data) {
        await this.prisma.scanSnapshot.upsert({
            where: {
                scanId: data.scanId
            },
            update: {
                data: data
            },
            create: {
                websiteId,
                scanId: data.scanId,
                data: data
            }
        });
    }
    async previousSnapshot(websiteId, beforeScanId) {
        const rows = await this.prisma.scanSnapshot.findMany({
            where: {
                websiteId
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: 5
        });
        for (const row of rows){
            if (row.scanId === beforeScanId) continue;
            return row.data;
        }
        return null;
    }
    computeDiff(prev, curr) {
        const prevFp = new Map(prev.findings.map((f)=>[
                f.fingerprint,
                f
            ]));
        const currFp = new Map(curr.findings.map((f)=>[
                f.fingerprint,
                f
            ]));
        const newFindings = curr.findings.filter((f)=>!prevFp.has(f.fingerprint));
        const resolvedFindings = prev.findings.filter((f)=>!currFp.has(f.fingerprint));
        const regressed = curr.findings.filter((f)=>f.status === 'REGRESSED');
        const prevTrackers = new Map(prev.trackers.map((t)=>[
                t.key,
                t
            ]));
        const currTrackers = new Map(curr.trackers.map((t)=>[
                t.key,
                t
            ]));
        const addedTrackers = curr.trackers.filter((t)=>!prevTrackers.has(t.key));
        const removedTrackers = prev.trackers.filter((t)=>!currTrackers.has(t.key));
        const movedBeforeConsent = curr.trackers.filter((t)=>{
            const p = prevTrackers.get(t.key);
            return p && p.consentRelation !== 'BEFORE_CONSENT' && t.consentRelation === 'BEFORE_CONSENT';
        });
        const prevCookies = new Set(prev.cookies);
        const currCookies = new Set(curr.cookies);
        const addedCookies = curr.cookies.filter((c)=>!prevCookies.has(c));
        const removedCookies = prev.cookies.filter((c)=>!currCookies.has(c));
        const trustAppeared = Object.keys(curr.trust).filter((k)=>curr.trust[k] && !prev.trust[k]);
        const trustDisappeared = Object.keys(prev.trust).filter((k)=>prev.trust[k] && !curr.trust[k]);
        let seo = null;
        if (prev.seo && curr.seo) {
            const prevPages = new Map(prev.seo.pages.map((p)=>[
                    p.slug,
                    p
                ]));
            const titleChanged = [];
            const descriptionRemoved = [];
            const brokenPages = [];
            for (const p of curr.seo.pages){
                const old = prevPages.get(p.slug);
                if (old && old.title !== p.title) titleChanged.push(p.slug);
                if (old && old.hasDescription && !p.hasDescription) descriptionRemoved.push(p.slug);
                if (p.status >= 400) brokenPages.push(p.slug);
            }
            seo = {
                titleChanged,
                descriptionRemoved,
                brokenPages
            };
        }
        return {
            fromScanId: prev.scanId,
            toScanId: curr.scanId,
            scoreDelta: prev.scores.overall !== null && curr.scores.overall !== null ? curr.scores.overall - prev.scores.overall : null,
            findings: {
                new: newFindings.map((f)=>({
                        type: f.type,
                        severity: f.severity
                    })),
                resolved: resolvedFindings.map((f)=>({
                        type: f.type,
                        severity: f.severity
                    })),
                regressed: regressed.map((f)=>({
                        type: f.type,
                        severity: f.severity
                    })),
                stillOpen: curr.findings.filter((f)=>f.status === 'OPEN').length
            },
            trackers: {
                added: addedTrackers.map((t)=>t.key),
                removed: removedTrackers.map((t)=>t.key),
                movedBeforeConsent: movedBeforeConsent.map((t)=>t.key)
            },
            cookies: {
                added: addedCookies,
                removed: removedCookies
            },
            trust: {
                appeared: trustAppeared,
                disappeared: trustDisappeared
            },
            seo
        };
    }
    constructor(prisma, findingState){
        this.prisma = prisma;
        this.findingState = findingState;
    }
};
SnapshotService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _findingstateservice.FindingStateService === "undefined" ? Object : _findingstateservice.FindingStateService
    ])
], SnapshotService);

//# sourceMappingURL=snapshot.service.js.map