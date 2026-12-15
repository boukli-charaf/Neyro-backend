"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "DashboardService", {
    enumerable: true,
    get: function() {
        return DashboardService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _scanreadservice = require("../../scans/services/scan-read.service");
const _scanservice = require("../../scans/services/scan.service");
const _websiteservice = require("../../websites/services/website.service");
const _scanqueueservice = require("../../browser-scanner/infrastructure/playwright/services/scan-queue.service");
const _scanprogressservice = require("../../progress/services/scan-progress.service");
const _stageregistry = require("../../progress/stage-registry");
const _domainexceptions = require("../../../shared/exceptions/domain.exceptions");
const _scanconstants = require("../../scans/utils/scan.constants");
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
let DashboardService = class DashboardService {
    async listWebsites(userId) {
        // Get websites owned by the user
        const ownedWebsites = await this.prisma.website.findMany({
            where: {
                ownerId: userId
            },
            orderBy: {
                created_at: 'desc'
            },
            include: {
                _count: {
                    select: {
                        scans: true
                    }
                }
            }
        });
        // Also get websites where the user has scans (claimed or extension scans)
        // This handles legacy data where ownerId wasn't set
        const scannedWebsiteIds = await this.prisma.scan.findMany({
            where: {
                metadata: {
                    path: [
                        'ownerId'
                    ],
                    equals: userId
                }
            },
            select: {
                websiteId: true
            },
            distinct: [
                'websiteId'
            ]
        });
        const scannedWebsiteIdSet = new Set(scannedWebsiteIds.map((s)=>s.websiteId));
        // Get additional websites from scans that aren't already in ownedWebsites
        const additionalWebsiteIds = Array.from(scannedWebsiteIdSet).filter((id)=>!ownedWebsites.some((w)=>w.id === id));
        let additionalWebsites = [];
        if (additionalWebsiteIds.length > 0) {
            additionalWebsites = await this.prisma.website.findMany({
                where: {
                    id: {
                        in: additionalWebsiteIds
                    }
                },
                orderBy: {
                    created_at: 'desc'
                },
                include: {
                    _count: {
                        select: {
                            scans: true
                        }
                    }
                }
            });
        }
        const allWebsites = [
            ...ownedWebsites,
            ...additionalWebsites
        ];
        const websiteIds = allWebsites.map((w)=>w.id);
        const scans = websiteIds.length ? await this.prisma.scan.findMany({
            where: {
                websiteId: {
                    in: websiteIds
                }
            },
            orderBy: {
                createdAt: 'desc'
            },
            include: {
                summary: true
            },
            take: 1000
        }) : [];
        const latestByWebsite = new Map();
        for (const scan of scans){
            if (!latestByWebsite.has(scan.websiteId)) {
                latestByWebsite.set(scan.websiteId, scan);
            }
        }
        return {
            items: allWebsites.map((w)=>{
                const latest = latestByWebsite.get(w.id);
                const summary = latest?.summary;
                return {
                    id: w.id,
                    hostname: w.domain,
                    origin: w.normalizedUrl,
                    scanCount: w._count.scans,
                    lastScanAt: latest ? latest.createdAt.toISOString() : null,
                    privacyScore: summary?.privacyScore ?? null,
                    grade: summary?.grade ?? null,
                    compositeScore: summary?.compositeScore ?? null,
                    compositeGrade: summary?.compositeGrade ?? null,
                    trackerCount: summary?.trackerCount ?? 0,
                    findingCount: summary?.findingCount ?? 0,
                    consentState: summary?.consentState ?? null
                };
            })
        };
    }
    async addWebsite(url, userId) {
        const result = await this.websites.addForUser({
            url
        }, userId);
        return result;
    }
    async claimScan(scanId, userId) {
        const scan = await this.prisma.scan.findUnique({
            where: {
                id: scanId
            },
            include: {
                website: true
            }
        });
        if (!scan) {
            throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        }
        if (scan.website) {
            await this.prisma.website.update({
                where: {
                    id: scan.website.id
                },
                data: {
                    ownerId: userId
                }
            });
        }
        // Also update the scan's metadata.ownerId so ownership checks pass
        const metadata = scan.metadata;
        if (metadata && metadata.ownerId !== userId) {
            await this.prisma.scan.update({
                where: {
                    id: scanId
                },
                data: {
                    metadata: {
                        ...metadata,
                        ownerId: userId
                    }
                }
            });
        }
        return {
            scanId: scan.id,
            websiteId: scan.websiteId,
            hostname: scan.website?.domain ?? null
        };
    }
    async getWebsiteDashboard(hostname, userId) {
        const website = await this.prisma.website.findUnique({
            where: {
                domain: hostname
            }
        });
        if (!website) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        if (website.ownerId !== userId) {
            throw new _domainexceptions.ForbiddenDomainException();
        }
        const total = await this.prisma.scan.count({
            where: {
                websiteId: website.id
            }
        });
        const scans = await this.prisma.scan.findMany({
            where: {
                websiteId: website.id
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: 50,
            include: {
                summary: true
            }
        });
        const latest = scans[0] ?? null;
        const latestSummary = latest?.summary;
        const scoreHistory = scans.filter((s)=>s.summary).map((s)=>({
                scanId: s.id,
                createdAt: s.createdAt.toISOString(),
                score: s.summary.compositeScore ?? s.summary.privacyScore,
                grade: s.summary.compositeGrade ?? s.summary.grade
            }));
        const scanIds = scans.map((s)=>s.id);
        const findingsByType = scanIds.length ? await this.prisma.finding.groupBy({
            by: [
                'type'
            ],
            where: {
                scanId: {
                    in: scanIds
                }
            },
            _count: {
                _all: true
            }
        }) : [];
        const consentCounts = {};
        for (const s of scans){
            if (s.summary?.consentState) {
                consentCounts[s.summary.consentState] = (consentCounts[s.summary.consentState] ?? 0) + 1;
            }
        }
        return {
            website: {
                id: website.id,
                hostname: website.domain,
                origin: website.normalizedUrl,
                firstScanAt: scans.length ? scans[scans.length - 1].createdAt.toISOString() : null,
                lastScanAt: latest ? latest.createdAt.toISOString() : null,
                scanCount: total,
                businessType: website.businessType
            },
            latest: latest ? {
                scanId: latest.id,
                status: latest.status,
                createdAt: latest.createdAt.toISOString(),
                privacyScore: latestSummary?.privacyScore,
                grade: latestSummary?.grade,
                compositeScore: latestSummary?.compositeScore,
                compositeGrade: latestSummary?.compositeGrade,
                trackerCount: latestSummary?.trackerCount,
                cookieCount: latestSummary?.cookieCount,
                findingCount: latestSummary?.findingCount,
                criticalCount: latestSummary?.criticalCount,
                highCount: latestSummary?.highCount,
                consentState: latestSummary?.consentState,
                summary: latestSummary?.summary
            } : null,
            scoreHistory,
            findingsByType: findingsByType.map((f)=>({
                    type: f.type,
                    count: f._count._all
                })),
            consentBreakdown: consentCounts
        };
    }
    async listScans(hostname, userId, page, limit) {
        const website = await this.prisma.website.findUnique({
            where: {
                domain: hostname
            }
        });
        if (!website) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        if (website.ownerId !== userId) {
            throw new _domainexceptions.ForbiddenDomainException();
        }
        const [items, total] = await Promise.all([
            this.prisma.scan.findMany({
                where: {
                    websiteId: website.id
                },
                orderBy: {
                    createdAt: 'desc'
                },
                skip: (page - 1) * limit,
                take: limit,
                include: {
                    summary: true
                }
            }),
            this.prisma.scan.count({
                where: {
                    websiteId: website.id
                }
            })
        ]);
        // Compute chronological scan number (oldest = 1)
        // Since we ordered by desc, the first item in the full list is the newest (scan #total)
        // The item at index i on page p is at global index (p-1)*limit + i
        // Its chronological number = total - globalIndex
        const baseIndex = (page - 1) * limit;
        return {
            items: items.map((s, i)=>{
                const globalIndex = baseIndex + i;
                const scanNumber = total - globalIndex; // 1 = oldest, total = newest
                return {
                    scanId: s.id,
                    scanNumber,
                    status: s.status,
                    createdAt: s.createdAt.toISOString(),
                    privacyScore: s.summary?.privacyScore,
                    grade: s.summary?.grade,
                    compositeScore: s.summary?.compositeScore,
                    compositeGrade: s.summary?.compositeGrade,
                    trackerCount: s.summary?.trackerCount,
                    cookieCount: s.summary?.cookieCount,
                    findingCount: s.summary?.findingCount
                };
            }),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit))
            }
        };
    }
    async getScanDetail(scanId, userId) {
        const scan = await this.scans.getOwnedScanOrThrow(scanId, userId);
        const scanMeta = scan.metadata;
        const scanErrors = scanMeta?.errors ?? [];
        const lastError = scanErrors.length ? scanErrors[scanErrors.length - 1] : undefined;
        const overview = await this.read.getOverview(scanId, userId);
        const [trackers, cookies, timeline, website, scanEvidence] = await Promise.all([
            this.prisma.scanTracker.findMany({
                where: {
                    scanId
                },
                include: {
                    tracker: true
                },
                take: 200
            }),
            this.prisma.scanCookie.findMany({
                where: {
                    scanId
                },
                include: {
                    cookie: true
                },
                take: 200
            }),
            this.prisma.scanEvent.findMany({
                where: {
                    scanId
                },
                orderBy: {
                    occurredAt: 'asc'
                },
                take: 300
            }),
            this.prisma.website.findUnique({
                where: {
                    id: scan.websiteId
                }
            }),
            this.prisma.scanEvidence.findUnique({
                where: {
                    scanId
                }
            })
        ]);
        // Determine which phases ran
        const phasesRun = scanEvidence?.phasesRun;
        const phaseLabels = {
            A: 'Phase A: Initial page load (no consent interaction)',
            B: 'Phase B: After "Reject All" consent action',
            C: 'Phase C: After "Accept All" consent action'
        };
        const phasesInfo = phasesRun?.map((p)=>({
                phase: p,
                label: phaseLabels[p],
                description: p === 'A' ? 'Tests tracking before any consent choice' : p === 'B' ? 'Tests tracking after user rejects consent' : 'Tests tracking after user accepts consent',
                tested: true
            })) ?? [];
        // Note what was not tested
        const allPhases = [
            'A',
            'B',
            'C'
        ];
        const notTestedPhases = allPhases.filter((p)=>!phasesRun?.includes(p));
        const notTestedInfo = notTestedPhases.map((p)=>({
                phase: p,
                label: phaseLabels[p],
                description: p === 'B' ? 'Reject flow not tested' : p === 'C' ? 'Accept flow not tested' : 'Initial load not tested',
                tested: false,
                reason: 'Only Phase A is run by default. Full 3-phase scan requires manual trigger or scheduled deep scan.'
            }));
        return {
            scan: {
                id: scan.id,
                status: scan.status,
                createdAt: scan.createdAt.toISOString(),
                targetUrl: this.targetUrlOf(scan),
                hostname: website?.domain ?? null,
                errorMessage: lastError?.message ?? null,
                errorCode: lastError?.code ?? null,
                progress: scan.progress ?? null,
                assessment: scanMeta?.assessment ?? null
            },
            overview,
            phases: {
                tested: phasesInfo,
                notTested: notTestedInfo,
                note: 'Only Phase A (initial load) runs by default. Phases B and C require explicit consent interaction testing.'
            },
            trackers: trackers.map((t)=>({
                    trackerId: t.tracker.id,
                    provider: t.tracker.provider,
                    product: t.tracker.product,
                    category: t.tracker.category,
                    requestCount: t.requestCount,
                    consentRelation: t.consentRelation,
                    firstSeenAt: t.firstSeenAt?.toISOString()
                })),
            cookies: cookies.map((c)=>({
                    id: c.cookie.id,
                    name: c.cookie.name,
                    domain: c.cookie.domain,
                    path: c.cookie.path,
                    classification: c.cookie.classification,
                    firstParty: c.firstParty,
                    secure: c.secure,
                    httpOnly: c.httpOnly,
                    sameSite: c.sameSite,
                    expiration: c.cookie.expiration?.toISOString() ?? null,
                    consentRelation: c.consentRelation,
                    detectedAt: c.detectedAt.toISOString()
                })),
            timeline: timeline.map((e)=>({
                    id: e.id,
                    type: e.type,
                    occurredAt: e.occurredAt,
                    relativeTimeMs: e.relativeTimeMs,
                    consentState: e.consentState,
                    data: e.metadata
                }))
        };
    }
    async getScanProgress(scanId, userId) {
        const scan = await this.scans.getOwnedScanOrThrow(scanId, userId);
        const meta = scan.metadata;
        const errors = meta?.errors ?? [];
        const lastError = errors.length ? errors[errors.length - 1] : undefined;
        // Never return null progress for an active scan — synthesize a pending
        // skeleton so the UI shows the checklist instead of "waiting to start".
        const progress = scan.progress ?? (scan.status === 'COMPLETED' || scan.status === 'FAILED' ? null : {
            percent: 0,
            currentStage: null,
            startedAt: scan.createdAt.toISOString(),
            stages: (0, _stageregistry.registryFor)('consent').map((d)=>({
                    key: d.key,
                    label: d.label,
                    section: d.section,
                    status: 'pending'
                }))
        });
        return {
            status: scan.status,
            progress,
            errorMessage: lastError?.message ?? null
        };
    }
    async getSubscription() {
        const plans = await this.prisma.subscriptionPlan.findMany({
            orderBy: {
                sites: 'asc'
            }
        });
        const active = plans.find((p)=>p.isActive) ?? plans[0] ?? null;
        return {
            plans: plans.map((p)=>({
                    id: p.id,
                    name: p.name,
                    price: p.price,
                    sites: p.sites,
                    features: p.features,
                    isActive: p.isActive
                })),
            active: active ? {
                id: active.id,
                name: active.name,
                price: active.price,
                sites: active.sites
            } : null
        };
    }
    /**
   * Aggregated "Site Health Check" data for the beginner home guide.
   * Returns plain facts per pillar; the dashboard maps them to plain-language
   * checklist rows and fix suggestions.
   */ async getSiteHealth(hostname, userId) {
        const website = await this.prisma.website.findUnique({
            where: {
                domain: hostname
            }
        });
        if (!website) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        if (website.ownerId !== userId) {
            throw new _domainexceptions.ForbiddenDomainException();
        }
        const scans = await this.prisma.scan.findMany({
            where: {
                websiteId: website.id
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: 2,
            include: {
                summary: true
            }
        });
        const latest = scans[0] ?? null;
        const previous = scans[1] ?? null;
        const summary = latest?.summary ?? null;
        // --- Consent facts (from the latest scan) ---
        const [beforeConsentTrackers, consentEventCount, findingRows] = latest && summary ? await Promise.all([
            this.prisma.scanTracker.count({
                where: {
                    scanId: latest.id,
                    consentRelation: 'BEFORE_CONSENT'
                }
            }),
            this.prisma.consentEvent.count({
                where: {
                    scanId: latest.id
                }
            }),
            this.prisma.finding.findMany({
                where: {
                    scanId: latest.id
                },
                select: {
                    type: true
                }
            })
        ]) : [
            0,
            0,
            []
        ];
        const findingTypes = Array.from(new Set(findingRows.map((f)=>f.type)));
        const bannerDetected = consentEventCount > 0;
        let consentVerdict;
        if (!bannerDetected) consentVerdict = 'NO_BANNER';
        else if (beforeConsentTrackers > 0) consentVerdict = 'IGNORES_CONSENT';
        else consentVerdict = 'RESPECTS_CONSENT';
        // --- Trust / legitimacy facts (from BusinessSignal rows) ---
        const signals = latest ? await this.prisma.businessSignal.findMany({
            where: {
                websiteId: website.id,
                scanId: latest.id
            },
            select: {
                type: true,
                status: true
            }
        }) : [];
        const signalStatus = (type)=>signals.find((s)=>s.type === type)?.status ?? 'UNKNOWN';
        const signalFound = (type)=>{
            const st = signalStatus(type);
            return st === 'FOUND' || st === 'FOUND_VALID';
        };
        const trust = {
            privacyPolicy: signalFound('PRIVACY_POLICY'),
            terms: signalFound('TERMS'),
            cookiePolicy: signalFound('COOKIE_POLICY'),
            refundPolicy: signalFound('REFUND_POLICY'),
            contact: signalFound('CONTACT'),
            phone: signalStatus('PHONE'),
            address: signalStatus('ADDRESS'),
            businessEmail: signals.length ? signalFound('BUSINESS_EMAIL') : 'UNKNOWN',
            https: signalFound('HTTPS')
        };
        // --- SEO facts (from the latest stored snapshot) ---
        const seoSnapshot = await this.prisma.seoExternalData.findFirst({
            where: {
                websiteId: website.id,
                sourceType: 'SEO_SNAPSHOT'
            },
            orderBy: {
                retrievedAt: 'desc'
            }
        });
        const seoData = seoSnapshot?.normalizedData;
        const homeSuggestion = await this.prisma.seoExternalData.findFirst({
            where: {
                websiteId: website.id,
                sourceType: 'KEYWORD_SUGGESTION',
                OR: [
                    {
                        pageUrl: website.normalizedUrl
                    },
                    {
                        pageUrl: `${website.normalizedUrl}/`
                    }
                ]
            },
            orderBy: {
                retrievedAt: 'desc'
            }
        });
        const sitemapRow = await this.prisma.seoExternalData.findFirst({
            where: {
                websiteId: website.id,
                sourceType: 'SEO_SITEMAP'
            },
            orderBy: {
                retrievedAt: 'desc'
            }
        });
        const sitemapStatus = sitemapRow?.normalizedData?.status ?? null;
        const seo = {
            available: Boolean(seoSnapshot),
            lastScannedAt: seoSnapshot?.retrievedAt?.toISOString() ?? null,
            score: seoData?.score ?? null,
            grade: seoData?.grade ?? null,
            checks: seoData?.checks ?? [],
            issueCount: seoData?.issues?.length ?? 0,
            suggestedKeyword: homeSuggestion?.query ?? null,
            sitemapStatus
        };
        // --- Changes vs previous scan ---
        let changes = {
            available: Boolean(latest && previous),
            scoreDelta: null,
            findingCountDelta: null,
            trackerCountDelta: null
        };
        if (latest?.summary && previous?.summary) {
            changes = {
                available: true,
                scoreDelta: (latest.summary.compositeScore ?? latest.summary.privacyScore) - (previous.summary.compositeScore ?? previous.summary.privacyScore),
                findingCountDelta: latest.summary.findingCount - previous.summary.findingCount,
                trackerCountDelta: latest.summary.trackerCount - previous.summary.trackerCount
            };
        }
        const needsAttention = (summary?.criticalCount ?? 0) + (summary?.highCount ?? 0) + beforeConsentTrackers;
        return {
            website: {
                hostname: website.domain,
                lastScanAt: latest?.createdAt?.toISOString() ?? null,
                scanCount: await this.prisma.scan.count({
                    where: {
                        websiteId: website.id
                    }
                })
            },
            overall: {
                score: summary?.compositeScore ?? summary?.privacyScore ?? null,
                grade: summary?.compositeGrade ?? summary?.grade ?? null,
                needsAttention,
                assessment: latest?.metadata?.assessment ?? null
            },
            consent: {
                verdict: consentVerdict,
                bannerDetected,
                trackersBeforeConsent: beforeConsentTrackers,
                findingTypes
            },
            trust,
            seo,
            changes
        };
    }
    async getTrust(hostname, userId) {
        const website = await this.prisma.website.findUnique({
            where: {
                domain: hostname
            }
        });
        if (!website) {
            throw new _domainexceptions.NotFoundDomainException('Website', hostname);
        }
        if (website.ownerId !== userId) {
            throw new _domainexceptions.ForbiddenDomainException();
        }
        const latest = await this.prisma.scan.findFirst({
            where: {
                websiteId: website.id,
                status: {
                    in: [
                        'COMPLETED',
                        'PARTIAL'
                    ]
                }
            },
            orderBy: {
                createdAt: 'desc'
            },
            select: {
                id: true,
                createdAt: true
            }
        });
        const signals = latest ? await this.prisma.businessSignal.findMany({
            where: {
                websiteId: website.id,
                scanId: latest.id
            },
            orderBy: {
                type: 'asc'
            }
        }) : await this.prisma.businessSignal.findMany({
            where: {
                websiteId: website.id
            },
            orderBy: {
                detectedAt: 'desc'
            },
            take: 20
        });
        const mapped = signals.map((s)=>({
                type: s.type,
                status: s.status,
                url: s.url,
                evidence: s.evidence
            }));
        const found = (type)=>{
            const s = mapped.find((x)=>x.type === type);
            return s ? s.status === 'FOUND' || s.status === 'FOUND_VALID' : false;
        };
        const statusOf = (type)=>mapped.find((x)=>x.type === type)?.status ?? 'UNKNOWN';
        const checks = [
            'PRIVACY_POLICY',
            'TERMS',
            'COOKIE_POLICY',
            'CONTACT',
            'PHONE',
            'ADDRESS',
            'BUSINESS_EMAIL',
            'HTTPS'
        ];
        // Determine if this is a digital business (no physical address)
        const addressStatus = statusOf('ADDRESS');
        const isDigitalBusiness = addressStatus === 'DIGITAL_BUSINESS';
        // For digital businesses, exclude ADDRESS from checks and scoring
        const scoringChecks = isDigitalBusiness ? checks.filter((c)=>c !== 'ADDRESS') : checks;
        const foundCount = scoringChecks.filter(found).length;
        const score = Math.round(foundCount / scoringChecks.length * 100);
        // Check for contact channels (phone, business email, or contact page)
        const hasContactChannel = found('PHONE') || found('BUSINESS_EMAIL') || found('CONTACT');
        const light = !latest ? 'unknown' : !found('PRIVACY_POLICY') || !found('TERMS') || (isDigitalBusiness ? !hasContactChannel : !found('PHONE') || addressStatus === 'NOT_FOUND') ? 'fail' : statusOf('PHONE') === 'UNKNOWN' || (isDigitalBusiness ? false : addressStatus === 'UNKNOWN') ? 'warn' : 'pass';
        return {
            hostname: website.domain,
            lastScanAt: latest?.createdAt?.toISOString() ?? null,
            score,
            light,
            signals: mapped
        };
    }
    async getQuota(userId) {
        const hasSubscription = await this.prisma.subscriptionPlan.findUnique({
            where: {
                userId
            }
        });
        if (hasSubscription?.isActive) {
            return {
                unlimited: true,
                remaining: null,
                limit: null
            };
        }
        const user = await this.prisma.user.findUnique({
            where: {
                id: userId
            },
            select: {
                createdAt: true
            }
        });
        const isNewUser = user ? Date.now() - user.createdAt.getTime() < 7 * 24 * 60 * 60 * 1000 : false;
        const limit = isNewUser ? _scanconstants.FREE_SCANS_PER_WEBSITE + _scanconstants.SIGNUP_BONUS_SCANS : _scanconstants.FREE_SCANS_PER_WEBSITE;
        const totalScans = await this.prisma.scan.count({
            where: {
                metadata: {
                    path: [
                        'ownerId'
                    ],
                    equals: [
                        userId
                    ]
                }
            }
        });
        return {
            unlimited: false,
            remaining: Math.max(0, limit - totalScans),
            limit,
            isNewUser
        };
    }
    async startScan(dto, userId) {
        const { website } = await this.websites.resolve({
            url: dto.url
        });
        // Free plan is capped per website; paid (active subscription) is unlimited.
        const subscription = await this.prisma.subscriptionPlan.findUnique({
            where: {
                userId
            }
        });
        const isPaid = Boolean(subscription?.isActive);
        if (!isPaid) {
            const scansForSite = await this.prisma.scan.count({
                where: {
                    websiteId: website.id
                }
            });
            if (scansForSite >= _scanconstants.FREE_SCANS_PER_WEBSITE) {
                throw new _domainexceptions.QuotaExceededException(`Free plan is limited to ${_scanconstants.FREE_SCANS_PER_WEBSITE} scans per site. Upgrade to scan again.`);
            }
        }
        // Prevent double-starts: if a scan is already running for this site and owned by this user, return it.
        const active = await this.prisma.scan.findFirst({
            where: {
                websiteId: website.id,
                status: {
                    in: [
                        'PENDING',
                        'RUNNING',
                        'PROCESSING'
                    ]
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
        if (active) {
            // A scan stuck in a non-terminal state longer than any real run is a
            // zombie (e.g. the in-memory queue lost it on restart). Fail it and
            // fall through to create a fresh scan instead of returning it forever.
            const STALE_SCAN_MS = 10 * 60 * 1000;
            if (Date.now() - active.createdAt.getTime() > STALE_SCAN_MS) {
                const meta = active.metadata ?? {};
                const errors = Array.isArray(meta.errors) ? meta.errors : [];
                await this.prisma.scan.update({
                    where: {
                        id: active.id
                    },
                    data: {
                        status: 'FAILED',
                        completedAt: new Date(),
                        metadata: {
                            ...meta,
                            errors: [
                                ...errors,
                                {
                                    code: 'SCAN_STALE',
                                    message: 'Scan did not finish in time and was cancelled',
                                    timestamp: new Date().toISOString()
                                }
                            ]
                        }
                    }
                });
            } else {
                const metadata = active.metadata;
                const ownerId = metadata?.ownerId;
                if (ownerId === userId) {
                    return {
                        scanId: active.id,
                        status: active.status,
                        targetUrl: website.origin,
                        message: 'A scan is already in progress',
                        existing: true
                    };
                }
            // Active scan belongs to different owner — create a new one
            }
        }
        const scan = await this.scans.createScan({
            websiteId: website.id,
            url: dto.url,
            origin: this.originOf(dto.url),
            extensionVersion: 'server',
            browser: {
                name: 'playwright'
            }
        }, userId);
        // Initialize progress immediately so the UI never shows an empty "waiting" state.
        await this.progress?.init(scan.id, 'consent');
        await this.scanQueue.enqueueAnalysis(scan.id);
        return {
            scanId: scan.id,
            status: scan.status,
            targetUrl: dto.url,
            message: 'Server-side scan queued. Poll GET /dashboard/scans/:scanId for results.'
        };
    }
    hostnameOf(url) {
        try {
            return new URL(url).hostname;
        } catch  {
            return url;
        }
    }
    originOf(url) {
        try {
            const u = new URL(url);
            return `${u.protocol}//${u.host}`;
        } catch  {
            return url;
        }
    }
    targetUrlOf(scan) {
        const meta = scan.metadata;
        return meta?.targetUrl ?? null;
    }
    constructor(prisma, read, scans, websites, scanQueue, progress){
        this.prisma = prisma;
        this.read = read;
        this.scans = scans;
        this.websites = websites;
        this.scanQueue = scanQueue;
        this.progress = progress;
    }
};
DashboardService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_param(5, (0, _common.Optional)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _scanreadservice.ScanReadService === "undefined" ? Object : _scanreadservice.ScanReadService,
        typeof _scanservice.ScanService === "undefined" ? Object : _scanservice.ScanService,
        typeof _websiteservice.WebsiteService === "undefined" ? Object : _websiteservice.WebsiteService,
        typeof _scanqueueservice.ScanQueueService === "undefined" ? Object : _scanqueueservice.ScanQueueService,
        typeof _scanprogressservice.ScanProgressService === "undefined" ? Object : _scanprogressservice.ScanProgressService
    ])
], DashboardService);

//# sourceMappingURL=dashboard.service.js.map