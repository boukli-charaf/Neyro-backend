"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ScanAnalysisService", {
    enumerable: true,
    get: function() {
        return ScanAnalysisService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _domainexceptions = require("../../../shared/exceptions/domain.exceptions");
const _scaneventsrepository = require("../../scans/events/repositories/scan-events.repository");
const _cookieservice = require("../../cookies/services/cookie.service");
const _trackerservice = require("../../trackers/services/tracker.service");
const _trackerclassifierservice = require("../../trackers/services/tracker-classifier.service");
const _trackerrepository = require("../../trackers/repositories/tracker.repository");
const _consentservice = require("./consent.service");
const _findingservice = require("./finding.service");
const _scoringservice = require("./scoring.service");
const _compositescoringservice = require("./composite-scoring.service");
const _evidenceevaluationservice = require("./evidence-evaluation.service");
const _scanrepository = require("../../scans/repositories/scan.repository");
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
function toDate(value) {
    if (typeof value === 'string') {
        const d = new Date(value);
        return isNaN(d.getTime()) ? undefined : d;
    }
    if (typeof value === 'number') return new Date(value);
    return undefined;
}
function consentRelationForTime(when, grantedAt) {
    if (!grantedAt) return 'CONSENT_UNKNOWN';
    return when.getTime() < grantedAt.getTime() ? 'BEFORE_CONSENT' : 'AFTER_CONSENT';
}
let ScanAnalysisService = class ScanAnalysisService {
    async analyze(scanId, finalize = true) {
        const scan = await this.scans.findById(scanId);
        if (!scan) {
            throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        }
        // Get website profile and domain
        const website = await this.prisma.website.findUnique({
            where: {
                id: scan.websiteId
            },
            select: {
                primaryProfile: true,
                domain: true,
                normalizedUrl: true
            }
        });
        const profile = website?.primaryProfile ?? 'ALGERIA';
        const scannedDomain = website?.domain ?? website?.normalizedUrl?.replace(/^https?:\/\//, '').replace(/^www\./, '') ?? '';
        try {
            const events = await this.events.findUnprocessed(scanId);
            const consentResult = await this.consent.analyze(scanId, events);
            await this.processCookies(scanId, events, consentResult.grantedAt);
            const trackerGroups = this.processTrackers(events, consentResult.grantedAt, scannedDomain);
            await this.trackers.persistMany(scanId, trackerGroups);
            // Build and store evidence
            const evidence = await this.evidenceEvaluation.buildEvidenceFromScan(scanId);
            if (evidence) {
                await this.prisma.scanEvidence.upsert({
                    where: {
                        scanId
                    },
                    create: {
                        scanId,
                        websiteId: scan.websiteId,
                        observedAt: evidence.observedAt,
                        phasesRun: evidence.phasesRun,
                        scannerVersion: evidence.scannerVersion,
                        resources: evidence.resources,
                        cookies: evidence.cookies,
                        technologies: evidence.technologies,
                        banner: evidence.banner,
                        forms: evidence.forms,
                        piiIndicators: evidence.piiIndicators,
                        policyContact: evidence.policyContact
                    },
                    update: {
                        observedAt: evidence.observedAt,
                        phasesRun: evidence.phasesRun,
                        scannerVersion: evidence.scannerVersion,
                        resources: evidence.resources,
                        cookies: evidence.cookies,
                        technologies: evidence.technologies,
                        banner: evidence.banner,
                        forms: evidence.forms,
                        piiIndicators: evidence.piiIndicators,
                        policyContact: evidence.policyContact
                    }
                });
            }
            // Evaluate with the website's profile
            if (evidence) {
                const evaluation = this.evidenceEvaluation.evaluate({
                    evidence,
                    profile
                });
                // Store evaluation result
                await this.prisma.evaluationResult.upsert({
                    where: {
                        scanId
                    },
                    create: {
                        scanId,
                        websiteId: scan.websiteId,
                        profile,
                        findings: evaluation.findings,
                        evaluatedAt: new Date(evaluation.evaluatedAt)
                    },
                    update: {
                        profile,
                        findings: evaluation.findings,
                        evaluatedAt: new Date(evaluation.evaluatedAt)
                    }
                });
                // Persist findings with new model
                await this.persistEvaluatedFindings(scanId, evaluation.findings);
            }
            // Derive and persist one trustworthy consent verdict (clean-room).
            const trackersBeforeConsent = trackerGroups.filter((g)=>g.consentRelation === 'BEFORE_CONSENT').length;
            const trackersUnknown = trackerGroups.filter((g)=>g.consentRelation === 'CONSENT_UNKNOWN').length;
            // "Observations" for the verdict means actual third-party tracking —
            // first-party/infra requests alone must not trigger NO_BANNER.
            const hasTrackingObservations = trackerGroups.some((g)=>g.category !== 'FIRST_PARTY' && g.category !== 'INFRASTRUCTURE');
            const consentVerdict = this.consent.computeVerdict({
                bannerDetected: consentResult.bannerDetected,
                trackersBeforeConsent,
                trackersUnknown,
                finalState: consentResult.finalState,
                hasObservations: hasTrackingObservations
            });
            await this.persistConsentVerdict(scanId, consentVerdict, {
                bannerDetected: consentResult.bannerDetected,
                trackersBeforeConsent,
                trackersUnknown
            });
            const createdFindings = this.buildFindings(scanId, trackerGroups, consentResult, events);
            if (createdFindings.length > 0) {
                await this.findings.createForScan(scanId, createdFindings);
            }
            await this.persistSummary(scanId, events, createdFindings, consentResult);
            await this.persistAssessment(scanId, consentVerdict, createdFindings, consentResult);
            // The queue owns the final status for server-side scans (it finalizes
            // after trust signals + comparison). Only finalize here for callers
            // that have no queue (e.g. extension complete).
            if (finalize) {
                await this.scans.updateStatus(scanId, _scanconstants.ScanStatus.COMPLETED, {
                    completedAt: new Date()
                });
            }
        } catch (err) {
            this.logger.error(`Analysis failed for scan ${scanId}`, err);
            if (finalize) {
                await this.scans.updateStatus(scanId, _scanconstants.ScanStatus.FAILED, {
                    completedAt: new Date(),
                    newError: {
                        code: 'ANALYSIS_FAILED',
                        message: err instanceof Error ? err.message : 'Analysis failed',
                        timestamp: new Date().toISOString()
                    }
                });
            } else {
                // Let the queue own the failure (with retry) for server-side scans.
                throw err;
            }
        }
    }
    async reEvaluate(scanId, profile) {
        const scan = await this.scans.findById(scanId);
        if (!scan) {
            throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        }
        // Get stored evidence
        const storedEvidence = await this.prisma.scanEvidence.findUnique({
            where: {
                scanId
            }
        });
        if (!storedEvidence) {
            throw new _domainexceptions.NotFoundDomainException('Evidence for scan', scanId);
        }
        // Re-evaluate with new profile
        const evidence = storedEvidence;
        const evaluation = this.evidenceEvaluation.evaluate({
            evidence,
            profile
        });
        // Store new evaluation result
        await this.prisma.evaluationResult.upsert({
            where: {
                scanId
            },
            create: {
                scanId,
                websiteId: scan.websiteId,
                profile,
                findings: evaluation.findings,
                evaluatedAt: new Date(evaluation.evaluatedAt)
            },
            update: {
                profile,
                findings: evaluation.findings,
                evaluatedAt: new Date(evaluation.evaluatedAt)
            }
        });
        // Persist new findings
        await this.persistEvaluatedFindings(scanId, evaluation.findings);
        // Update scan's website profile if this is the primary profile
        await this.prisma.website.update({
            where: {
                id: scan.websiteId
            },
            data: {
                primaryProfile: profile
            }
        });
        // Recompute summary and assessment
        const events = await this.events.findUnprocessed(scanId);
        const consentResult = await this.consent.analyze(scanId, events);
        const trackerGroups = this.processTrackers(events, consentResult.grantedAt);
        const createdFindings = this.buildFindings(scanId, trackerGroups, consentResult, events);
        await this.persistSummary(scanId, events, createdFindings, consentResult);
        const trackersBeforeConsent = trackerGroups.filter((g)=>g.consentRelation === 'BEFORE_CONSENT').length;
        const trackersUnknown = trackerGroups.filter((g)=>g.consentRelation === 'CONSENT_UNKNOWN').length;
        const hasTrackingObservations = trackerGroups.some((g)=>g.category !== 'FIRST_PARTY' && g.category !== 'INFRASTRUCTURE');
        const consentVerdict = this.consent.computeVerdict({
            bannerDetected: consentResult.bannerDetected,
            trackersBeforeConsent,
            trackersUnknown,
            finalState: consentResult.finalState,
            hasObservations: hasTrackingObservations
        });
        await this.persistAssessment(scanId, consentVerdict, createdFindings, consentResult);
    }
    async processCookies(scanId, events, grantedAt) {
        for (const ev of events){
            if (ev.type !== 'COOKIE_DETECTED') continue;
            const d = ev.metadata ?? {};
            const name = d.name;
            const domain = d.domain;
            if (typeof name !== 'string' || typeof domain !== 'string') continue;
            const expiration = toDate(d.expiration);
            const detectedAt = ev.occurredAt;
            await this.cookies.ingestObservation(scanId, {
                name,
                domain,
                path: typeof d.path === 'string' ? d.path : undefined,
                secure: Boolean(d.secure),
                httpOnly: Boolean(d.httpOnly),
                sameSite: typeof d.sameSite === 'string' ? d.sameSite : undefined,
                expiration,
                firstParty: Boolean(d.firstParty),
                detectedAt,
                firstObservedRelativeMs: ev.relativeTimeMs ?? undefined,
                consentRelation: consentRelationForTime(detectedAt, grantedAt),
                metadata: d
            });
        }
    }
    processTrackers(events, grantedAt, scannedDomain) {
        const groups = new Map();
        // Collect cookies set by domain for heuristic classification
        const cookiesSetByDomain = new Map();
        for (const ev of events){
            if (ev.type === 'COOKIE_DETECTED') {
                const d = ev.metadata ?? {};
                const domain = typeof d.domain === 'string' ? d.domain.toLowerCase() : '';
                const name = typeof d.name === 'string' ? d.name : '';
                if (domain && name) {
                    if (!cookiesSetByDomain.has(domain)) cookiesSetByDomain.set(domain, new Set());
                    cookiesSetByDomain.get(domain).add(name);
                }
            }
        }
        // Collect known tracker domains for heuristic
        const knownTrackerDomains = new Set();
        for (const ev of events){
            if (ev.type !== 'NETWORK_REQUEST' && ev.type !== 'SCRIPT_DETECTED') continue;
            const d = ev.metadata ?? {};
            const url = typeof d.url === 'string' ? d.url : undefined;
            let hostname = typeof d.hostname === 'string' ? d.hostname : undefined;
            if (!hostname && url) {
                try {
                    hostname = new URL(url).hostname;
                } catch  {
                    hostname = undefined;
                }
            }
            if (!hostname) continue;
            const classification = this.classifier.classify(hostname, url ?? '', {
                scannedDomain,
                knownTrackerDomains,
                cookiesSetByDomain
            });
            const key = `${classification.provider}|${classification.product}|${classification.category}`;
            const detectionMethod = this.classifier.detectionMethod(typeof d.resourceType === 'string' ? d.resourceType : undefined, ev.type);
            // Track known tracker domains for heuristic
            if (classification.necessity === 'NON_ESSENTIAL' && classification.confidence > 0.5) {
                knownTrackerDomains.add(hostname.toLowerCase());
            }
            const existing = groups.get(key);
            if (!existing) {
                groups.set(key, {
                    key,
                    provider: classification.provider,
                    product: classification.product,
                    category: classification.category,
                    confidence: classification.confidence,
                    firstSeenAt: ev.occurredAt,
                    triggeredAt: ev.occurredAt,
                    firstSeenRelativeMs: ev.relativeTimeMs ?? undefined,
                    lastSeenRelativeMs: ev.relativeTimeMs ?? undefined,
                    requestCount: 1,
                    consentRelation: consentRelationForTime(ev.occurredAt, grantedAt),
                    detectionMethod,
                    evidence: {
                        hostname,
                        resourceType: typeof d.resourceType === 'string' ? d.resourceType : undefined,
                        initiator: typeof d.initiator === 'string' ? d.initiator : undefined
                    }
                });
            } else {
                existing.requestCount += 1;
                if (ev.occurredAt.getTime() < existing.firstSeenAt.getTime()) {
                    existing.firstSeenAt = ev.occurredAt;
                    existing.firstSeenRelativeMs = ev.relativeTimeMs ?? undefined;
                    existing.consentRelation = consentRelationForTime(ev.occurredAt, grantedAt);
                    existing.evidence = {
                        hostname,
                        resourceType: typeof d.resourceType === 'string' ? d.resourceType : undefined,
                        initiator: typeof d.initiator === 'string' ? d.initiator : undefined
                    };
                    existing.detectionMethod = detectionMethod;
                }
                if (ev.occurredAt.getTime() > existing.triggeredAt.getTime()) {
                    existing.triggeredAt = ev.occurredAt;
                    existing.lastSeenRelativeMs = ev.relativeTimeMs ?? undefined;
                }
            }
        }
        return Array.from(groups.values()).map(({ key, ...rest })=>rest);
    }
    buildFindings(scanId, groups, consentResult, events) {
        const findings = [];
        // Filter out FIRST_PARTY and INFRASTRUCTURE categories from tracking findings
        const trackingGroups = groups.filter((g)=>g.category !== 'FIRST_PARTY' && g.category !== 'INFRASTRUCTURE');
        const hasTrackers = trackingGroups.length > 0;
        const hasCookies = events.some((ev)=>ev.type === 'COOKIE_DETECTED');
        const hasObservations = hasTrackers || hasCookies;
        if (!consentResult.bannerDetected) {
            if (hasObservations) {
                const parts = [];
                if (hasTrackers) parts.push('trackers');
                if (hasCookies) parts.push('cookies');
                const observed = parts.join(' and ');
                findings.push({
                    type: 'NO_CONSENT_MECHANISM',
                    severity: 'CRITICAL',
                    title: 'No consent mechanism offered',
                    description: `The site loaded ${observed} but offered no consent banner or privacy choice. ` + 'There is no way to grant or deny consent before tracking starts.',
                    detectedAt: new Date()
                });
            }
            for (const group of trackingGroups){
                if (group.consentRelation !== 'CONSENT_UNKNOWN') continue;
                findings.push({
                    type: 'TRACKING_WITHOUT_CONSENT',
                    severity: 'HIGH',
                    title: `Tracking by ${group.provider} / ${group.product} without consent`,
                    description: 'A tracking request from ' + group.provider + ' / ' + group.product + ' was observed even though no consent mechanism was present on the page.',
                    detectedAt: group.firstSeenAt,
                    relatedTrackerId: _trackerrepository.TrackerRepository.trackerId(group.provider, group.product, group.category)
                });
            }
            return findings;
        }
        for (const group of trackingGroups){
            if (group.consentRelation !== 'BEFORE_CONSENT') continue;
            findings.push({
                type: 'TRACKING_BEFORE_CONSENT',
                severity: 'HIGH',
                title: 'Tracking observed before detected consent',
                description: 'A tracking request from ' + group.provider + ' / ' + group.product + ' was observed before a consent state allowing that tracking was detected.',
                detectedAt: group.firstSeenAt,
                relatedTrackerId: _trackerrepository.TrackerRepository.trackerId(group.provider, group.product, group.category)
            });
        }
        return findings;
    }
    async persistEvaluatedFindings(scanId, findings) {
        if (!findings || findings.length === 0) return;
        // Clear existing evaluated findings for this scan (by criterionId)
        await this.prisma.finding.deleteMany({
            where: {
                scanId,
                criterionId: {
                    not: null
                }
            }
        });
        // Create new evaluated findings
        const findingInputs = findings.map((f)=>({
                scanId,
                type: f.criterionId,
                severity: this.mapStatusToSeverity(f.status),
                title: f.title,
                description: f.description,
                detectedAt: new Date(f.observedAt),
                profile: f.profile,
                criterionId: f.criterionId,
                status: f.status,
                needsLegalValidation: f.needsLegalValidation,
                classificationConfidence: f.classificationConfidence,
                evidenceRef: f.evidence
            }));
        await this.prisma.finding.createMany({
            data: findingInputs
        });
    }
    mapStatusToSeverity(status) {
        switch(status){
            case 'POTENTIAL_NON_COMPLIANCE':
                return 'CRITICAL';
            case 'POTENTIAL_CONCERN':
                return 'HIGH';
            case 'REVIEW_RECOMMENDED':
                return 'MEDIUM';
            case 'OBSERVED':
                return 'LOW';
            default:
                return 'INFO';
        }
    }
    async persistConsentVerdict(scanId, verdict, evidence) {
        try {
            const scan = await this.scans.findById(scanId);
            const metadata = scan?.metadata ?? {};
            await this.prisma.scan.update({
                where: {
                    id: scanId
                },
                data: {
                    metadata: {
                        ...metadata,
                        consentVerdict: verdict,
                        consentEvidence: evidence
                    }
                }
            });
        } catch (err) {
            this.logger.warn(`Failed to persist consent verdict for ${scanId}: ${err.message}`);
        }
    }
    async persistSummary(scanId, events, createdFindings, consentResult) {
        const trackerCount = await this.prisma.scanTracker.count({
            where: {
                scanId
            }
        });
        const cookieCount = await this.prisma.scanCookie.count({
            where: {
                scanId
            }
        });
        // Get detailed tracker info for pillar computation
        const trackers = await this.prisma.scanTracker.findMany({
            where: {
                scanId
            },
            include: {
                tracker: true
            }
        });
        const thirdPartyTrackerCount = trackers.filter((t)=>t.tracker.category !== 'FIRST_PARTY' && t.tracker.category !== 'INFRASTRUCTURE').length;
        const advertisingTrackerCount = trackers.filter((t)=>t.tracker.category === 'ADVERTISING').length;
        const analyticsTrackerCount = trackers.filter((t)=>t.tracker.category === 'ANALYTICS').length;
        const severity = {
            critical: 0,
            high: 0,
            medium: 0,
            low: 0
        };
        for (const f of createdFindings){
            if (f.severity === 'CRITICAL') severity.critical += 1;
            else if (f.severity === 'HIGH') severity.high += 1;
            else if (f.severity === 'MEDIUM') severity.medium += 1;
            else if (f.severity === 'LOW') severity.low += 1;
        }
        const beforeConsentFindings = createdFindings.filter((f)=>f.type === 'TRACKING_BEFORE_CONSENT').length;
        const withoutConsentFindings = createdFindings.filter((f)=>f.type === 'TRACKING_WITHOUT_CONSENT').length;
        // Legacy privacy score still treats any unconsented tracking as a signal.
        const trackersBeforeConsent = beforeConsentFindings + withoutConsentFindings;
        // Count cookies by consent relation and category
        const cookies = await this.prisma.scanCookie.findMany({
            where: {
                scanId
            },
            include: {
                cookie: true
            }
        });
        const cookiesBeforeConsent = cookies.filter((c)=>c.consentRelation === 'BEFORE_CONSENT').length;
        const advertisingCookiesBeforeConsent = cookies.filter((c)=>c.consentRelation === 'BEFORE_CONSENT' && c.cookie.classification === 'ADVERTISING').length;
        const analyticsCookiesBeforeConsent = cookies.filter((c)=>c.consentRelation === 'BEFORE_CONSENT' && c.cookie.classification === 'ANALYTICS').length;
        const { score: privacyScore, grade: privacyGrade } = this.scoring.compute({
            findings: createdFindings,
            trackersBeforeConsent
        });
        const consentStateForSummary = consentResult.finalState === 'REJECTED' ? 'DENIED' : consentResult.finalState;
        // Fetch Trust and SEO data for composite score
        const scan = await this.prisma.scan.findUnique({
            where: {
                id: scanId
            },
            select: {
                websiteId: true
            }
        });
        const websiteId = scan?.websiteId;
        const trustPillar = await this.getTrustPillar(websiteId, scanId);
        const seoPillar = await this.getSeoPillar(websiteId);
        const trackingPillar = this.getTrackingPillar(privacyScore, beforeConsentFindings, consentResult.bannerDetected, trackerCount, thirdPartyTrackerCount, advertisingTrackerCount, analyticsTrackerCount);
        const privacyConsentPillar = this.getPrivacyConsentPillar(consentResult.bannerDetected, consentStateForSummary, beforeConsentFindings, withoutConsentFindings, cookiesBeforeConsent, advertisingCookiesBeforeConsent, analyticsCookiesBeforeConsent, thirdPartyTrackerCount);
        // Compute composite score with new weights
        const composite = this.compositeScoring.compute({
            trust: _compositescoringservice.CompositeScoringService.createPillar('Trust', 25, trustPillar.score, trustPillar.checked),
            seo: _compositescoringservice.CompositeScoringService.createPillar('SEO', 15, seoPillar.score, seoPillar.checked),
            tracking: _compositescoringservice.CompositeScoringService.createPillar('Tracking', 20, trackingPillar.score, trackingPillar.checked),
            privacyConsent: _compositescoringservice.CompositeScoringService.createPillar('Privacy & Consent', 40, privacyConsentPillar.score, privacyConsentPillar.checked)
        });
        await this.prisma.scanSummary.upsert({
            where: {
                scanId
            },
            update: {
                privacyScore,
                grade: composite.overallGrade,
                trackerCount,
                cookieCount,
                findingCount: createdFindings.length,
                criticalCount: severity.critical,
                highCount: severity.high,
                mediumCount: severity.medium,
                lowCount: severity.low,
                consentState: consentStateForSummary,
                summary: `Overall score ${composite.overallScore}/100 (Grade ${composite.overallGrade}). Privacy: ${privacyScore}, Trust: ${trustPillar.score ?? 'N/A'}, SEO: ${seoPillar.score ?? 'N/A'}, Tracking: ${trackingPillar.score}, Consent: ${privacyConsentPillar.score}.`,
                scoreVersion: composite.scoreVersion,
                compositeScore: composite.overallScore,
                compositeGrade: composite.overallGrade,
                compositeBreakdown: composite
            },
            create: {
                scanId,
                privacyScore,
                grade: composite.overallGrade,
                trackerCount,
                cookieCount,
                findingCount: createdFindings.length,
                criticalCount: severity.critical,
                highCount: severity.high,
                mediumCount: severity.medium,
                lowCount: severity.low,
                consentState: consentStateForSummary,
                summary: `Overall score ${composite.overallScore}/100 (Grade ${composite.overallGrade}). Privacy: ${privacyScore}, Trust: ${trustPillar.score ?? 'N/A'}, SEO: ${seoPillar.score ?? 'N/A'}, Tracking: ${trackingPillar.score}, Consent: ${privacyConsentPillar.score}.`,
                scoreVersion: composite.scoreVersion,
                compositeScore: composite.overallScore,
                compositeGrade: composite.overallGrade,
                compositeBreakdown: composite
            }
        });
    }
    async persistAssessment(scanId, consentVerdict, findings, consentResult) {
        try {
            const summary = await this.prisma.scanSummary.findUnique({
                where: {
                    scanId
                }
            });
            const scan = await this.scans.findById(scanId);
            const metadata = scan?.metadata ?? {};
            const trackers = await this.prisma.scanTracker.findMany({
                where: {
                    scanId
                },
                include: {
                    tracker: true
                }
            });
            const tools = trackers.map((t)=>({
                    provider: t.tracker.provider,
                    product: t.tracker.product,
                    category: t.tracker.category,
                    consentRelation: t.consentRelation
                }));
            const assessment = {
                scoreVersion: 'v1',
                basedOnScanId: scanId,
                generatedAt: new Date().toISOString(),
                consentVerdict,
                bannerDetected: consentResult.bannerDetected,
                consentState: consentResult.finalState,
                violationCount: findings.length,
                criticalCount: findings.filter((f)=>f.severity === 'CRITICAL').length,
                highCount: findings.filter((f)=>f.severity === 'HIGH').length,
                score: summary?.privacyScore ?? null,
                grade: summary?.grade ?? null,
                toolCount: tools.length,
                tools
            };
            await this.prisma.scan.update({
                where: {
                    id: scanId
                },
                data: {
                    metadata: {
                        ...metadata,
                        assessment
                    }
                }
            });
        } catch (err) {
            this.logger.warn(`persistAssessment failed ${scanId}: ${err.message}`);
        }
    }
    async getTrustPillar(websiteId, scanId) {
        const signals = await this.prisma.businessSignal.findMany({
            where: {
                websiteId,
                scanId
            }
        });
        if (signals.length === 0) return {
            score: null,
            checked: false
        };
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
        const addressSignal = signals.find((s)=>s.type === 'ADDRESS');
        const isDigitalBusiness = addressSignal?.status === 'DIGITAL_BUSINESS';
        const scoringChecks = isDigitalBusiness ? checks.filter((c)=>c !== 'ADDRESS') : checks;
        const foundCount = scoringChecks.filter((c)=>{
            const s = signals.find((x)=>x.type === c);
            return s && (s.status === 'FOUND' || s.status === 'FOUND_VALID');
        }).length;
        const score = Math.round(foundCount / scoringChecks.length * 100);
        return {
            score,
            checked: true
        };
    }
    async getSeoPillar(websiteId) {
        const snapshot = await this.prisma.seoExternalData.findFirst({
            where: {
                websiteId,
                sourceType: 'SEO_SNAPSHOT'
            },
            orderBy: {
                retrievedAt: 'desc'
            }
        });
        if (!snapshot?.normalizedData) return {
            score: null,
            checked: false
        };
        const data = snapshot.normalizedData;
        if (typeof data.score !== 'number') return {
            score: null,
            checked: false
        };
        return {
            score: data.score,
            checked: true
        };
    }
    getTrackingPillar(privacyScore, trackersBeforeConsent, bannerDetected, trackerCount, thirdPartyTrackerCount, advertisingTrackerCount, analyticsTrackerCount) {
        // Tracking score based on third-party exposure
        // Fewer third-party trackers = higher score
        let score = 100;
        // Penalize based on third-party tracker count
        if (thirdPartyTrackerCount > 0) {
            score -= Math.min(30, thirdPartyTrackerCount * 3);
        }
        // Extra penalty for advertising trackers (highest risk)
        if (advertisingTrackerCount > 0) {
            score -= Math.min(25, advertisingTrackerCount * 5);
        }
        // Penalty for analytics trackers
        if (analyticsTrackerCount > 0) {
            score -= Math.min(15, analyticsTrackerCount * 3);
        }
        // Consent behavior penalties
        if (!bannerDetected) score -= 10;
        if (trackersBeforeConsent > 0) score -= 15;
        return {
            score: Math.max(0, score),
            checked: true
        };
    }
    getPrivacyConsentPillar(bannerDetected, consentState, trackersBeforeConsent, trackersWithoutConsent, cookiesBeforeConsent, advertisingCookiesBeforeConsent, analyticsCookiesBeforeConsent, thirdPartyTrackerCount) {
        // Privacy & Consent score - heavily weighted (40%)
        // Reflects pre-consent behavior: cookies set, trackers fired, banner existence
        let score = 100;
        if (!bannerDetected) {
            // No banner is a major violation only when the site actually tracks
            // third parties — a site with zero trackers has nothing to consent to.
            score -= thirdPartyTrackerCount > 0 ? 40 : 10;
        }
        if (consentState === 'DENIED') {
            score -= 20;
        }
        // Trackers firing before consent
        if (trackersBeforeConsent > 0) {
            score -= Math.min(30, trackersBeforeConsent * 5);
        }
        // Cookies set before consent
        if (cookiesBeforeConsent > 0) {
            score -= Math.min(25, cookiesBeforeConsent * 3);
        }
        // Extra penalty for advertising/analytics cookies before consent (highest risk)
        if (advertisingCookiesBeforeConsent > 0) {
            score -= Math.min(20, advertisingCookiesBeforeConsent * 5);
        }
        if (analyticsCookiesBeforeConsent > 0) {
            score -= Math.min(15, analyticsCookiesBeforeConsent * 3);
        }
        // Trackers firing with no consent mechanism at all
        if (trackersWithoutConsent > 0) {
            score -= Math.min(10, trackersWithoutConsent * 2);
        }
        return {
            score: Math.max(0, score),
            checked: true
        };
    }
    constructor(scans, events, cookies, trackers, classifier, consent, findings, scoring, compositeScoring, evidenceEvaluation, prisma){
        this.scans = scans;
        this.events = events;
        this.cookies = cookies;
        this.trackers = trackers;
        this.classifier = classifier;
        this.consent = consent;
        this.findings = findings;
        this.scoring = scoring;
        this.compositeScoring = compositeScoring;
        this.evidenceEvaluation = evidenceEvaluation;
        this.prisma = prisma;
        this.logger = new _common.Logger(ScanAnalysisService.name);
    }
};
ScanAnalysisService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository,
        typeof _scaneventsrepository.ScanEventRepository === "undefined" ? Object : _scaneventsrepository.ScanEventRepository,
        typeof _cookieservice.CookieService === "undefined" ? Object : _cookieservice.CookieService,
        typeof _trackerservice.TrackerService === "undefined" ? Object : _trackerservice.TrackerService,
        typeof _trackerclassifierservice.TrackerClassifierService === "undefined" ? Object : _trackerclassifierservice.TrackerClassifierService,
        typeof _consentservice.ConsentService === "undefined" ? Object : _consentservice.ConsentService,
        typeof _findingservice.FindingService === "undefined" ? Object : _findingservice.FindingService,
        typeof _scoringservice.ScoringService === "undefined" ? Object : _scoringservice.ScoringService,
        typeof _compositescoringservice.CompositeScoringService === "undefined" ? Object : _compositescoringservice.CompositeScoringService,
        typeof _evidenceevaluationservice.EvidenceEvaluationService === "undefined" ? Object : _evidenceevaluationservice.EvidenceEvaluationService,
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService
    ])
], ScanAnalysisService);

//# sourceMappingURL=scan-analysis.service.js.map