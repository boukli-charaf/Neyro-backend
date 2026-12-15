import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { NotFoundDomainException } from 'src/shared/exceptions/domain.exceptions';
import { ScanEventRepository } from 'src/modules/scans/events/repositories/scan-events.repository';
import { CookieService } from 'src/modules/cookies/services/cookie.service';
import { TrackerService } from 'src/modules/trackers/services/tracker.service';
import { TrackerClassifierService } from 'src/modules/trackers/services/tracker-classifier.service';
import { TrackerRepository } from 'src/modules/trackers/repositories/tracker.repository';
import { ConsentService } from './consent.service';
import { FindingService } from './finding.service';
import { ScoringService } from './scoring.service';
import { CompositeScoringService, PillarScore } from './composite-scoring.service';
import { EvidenceEvaluationService } from './evidence-evaluation.service';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { ScanStatus } from 'src/modules/scans/utils/scan.constants';
import { ConsentState } from 'src/modules/scans/utils/scan.constants';
import { ConsentVerdict } from 'src/modules/scans/utils/scan.constants';
import { AssessmentProfile, EvaluationInput } from './evidence-evaluation.types';

interface ScanEventLike {
  id: string;
  type: string;
  occurredAt: Date;
  relativeTimeMs: number;
  metadata: Record<string, unknown> | null;
}

function toDate(value: unknown): Date | undefined {
  if (typeof value === 'string') {
    const d = new Date(value);
    return isNaN(d.getTime()) ? undefined : d;
  }
  if (typeof value === 'number') return new Date(value);
  return undefined;
}

function consentRelationForTime(
  when: Date,
  grantedAt?: Date,
): 'BEFORE_CONSENT' | 'AFTER_CONSENT' | 'CONSENT_UNKNOWN' {
  if (!grantedAt) return 'CONSENT_UNKNOWN';
  return when.getTime() < grantedAt.getTime()
    ? 'BEFORE_CONSENT'
    : 'AFTER_CONSENT';
}

@Injectable()
export class ScanAnalysisService {
  private readonly logger = new Logger(ScanAnalysisService.name);

  constructor(
    private readonly scans: ScanRepository,
    private readonly events: ScanEventRepository,
    private readonly cookies: CookieService,
    private readonly trackers: TrackerService,
    private readonly classifier: TrackerClassifierService,
    private readonly consent: ConsentService,
    private readonly findings: FindingService,
    private readonly scoring: ScoringService,
    private readonly compositeScoring: CompositeScoringService,
    private readonly evidenceEvaluation: EvidenceEvaluationService,
    private readonly prisma: PrismaService,
  ) {}

  async analyze(scanId: string, finalize = true): Promise<void> {
    const scan = await this.scans.findById(scanId);
    if (!scan) {
      throw new NotFoundDomainException('Scan', scanId);
    }

    // Get website profile and domain
    const website = await this.prisma.website.findUnique({
      where: { id: scan.websiteId },
      select: { primaryProfile: true, domain: true, normalizedUrl: true },
    });
    const profile = (website?.primaryProfile as AssessmentProfile) ?? 'ALGERIA';
    const scannedDomain = website?.domain ?? website?.normalizedUrl?.replace(/^https?:\/\//, '').replace(/^www\./, '') ?? '';

    try {
      const events = (await this.events.findUnprocessed(
        scanId,
      )) as ScanEventLike[];

      const consentResult = await this.consent.analyze(scanId, events);
      await this.processCookies(scanId, events, consentResult.grantedAt);
      const trackerGroups = this.processTrackers(
        events,
        consentResult.grantedAt,
        scannedDomain,
      );
      await this.trackers.persistMany(scanId, trackerGroups);

      // Build and store evidence
      const evidence = await this.evidenceEvaluation.buildEvidenceFromScan(scanId);
      if (evidence) {
        await this.prisma.scanEvidence.upsert({
          where: { scanId },
          create: {
            scanId,
            websiteId: scan.websiteId,
            observedAt: evidence.observedAt,
            phasesRun: evidence.phasesRun,
            scannerVersion: evidence.scannerVersion,
            resources: evidence.resources as any,
            cookies: evidence.cookies as any,
            technologies: evidence.technologies as any,
            banner: evidence.banner as any,
            forms: evidence.forms as any,
            piiIndicators: evidence.piiIndicators as any,
            policyContact: evidence.policyContact as any,
          },
          update: {
            observedAt: evidence.observedAt,
            phasesRun: evidence.phasesRun,
            scannerVersion: evidence.scannerVersion,
            resources: evidence.resources as any,
            cookies: evidence.cookies as any,
            technologies: evidence.technologies as any,
            banner: evidence.banner as any,
            forms: evidence.forms as any,
            piiIndicators: evidence.piiIndicators as any,
            policyContact: evidence.policyContact as any,
          },
        });
      }

      // Evaluate with the website's profile
      if (evidence) {
        const evaluation = this.evidenceEvaluation.evaluate({
          evidence,
          profile,
        } as EvaluationInput);
        
        // Store evaluation result
        await this.prisma.evaluationResult.upsert({
          where: { scanId },
          create: {
            scanId,
            websiteId: scan.websiteId,
            profile,
            findings: evaluation.findings as any,
            evaluatedAt: new Date(evaluation.evaluatedAt),
          },
          update: {
            profile,
            findings: evaluation.findings as any,
            evaluatedAt: new Date(evaluation.evaluatedAt),
          },
        });

        // Persist findings with new model
        await this.persistEvaluatedFindings(scanId, evaluation.findings);
      }

      // Derive and persist one trustworthy consent verdict (clean-room).
      const trackersBeforeConsent = trackerGroups.filter(
        (g) => g.consentRelation === 'BEFORE_CONSENT',
      ).length;
      const trackersUnknown = trackerGroups.filter(
        (g) => g.consentRelation === 'CONSENT_UNKNOWN',
      ).length;
      // "Observations" for the verdict means actual third-party tracking —
      // first-party/infra requests alone must not trigger NO_BANNER.
      const hasTrackingObservations = trackerGroups.some(
        (g) =>
          g.category !== 'FIRST_PARTY' && g.category !== 'INFRASTRUCTURE',
      );
      const consentVerdict = this.consent.computeVerdict({
        bannerDetected: consentResult.bannerDetected,
        trackersBeforeConsent,
        trackersUnknown,
        finalState: consentResult.finalState,
        hasObservations: hasTrackingObservations,
      });
      await this.persistConsentVerdict(scanId, consentVerdict, {
        bannerDetected: consentResult.bannerDetected,
        trackersBeforeConsent,
        trackersUnknown,
      });

      const createdFindings = this.buildFindings(
        scanId,
        trackerGroups,
        consentResult,
        events,
      );
      if (createdFindings.length > 0) {
        await this.findings.createForScan(scanId, createdFindings);
      }

      await this.persistSummary(scanId, events, createdFindings, consentResult);
      await this.persistAssessment(scanId, consentVerdict, createdFindings, consentResult);

      // The queue owns the final status for server-side scans (it finalizes
      // after trust signals + comparison). Only finalize here for callers
      // that have no queue (e.g. extension complete).
      if (finalize) {
        await this.scans.updateStatus(scanId, ScanStatus.COMPLETED, {
          completedAt: new Date(),
        });
      }
    } catch (err) {
      this.logger.error(`Analysis failed for scan ${scanId}`, err as Error);
      if (finalize) {
        await this.scans.updateStatus(scanId, ScanStatus.FAILED, {
          completedAt: new Date(),
          newError: {
            code: 'ANALYSIS_FAILED',
            message: err instanceof Error ? err.message : 'Analysis failed',
            timestamp: new Date().toISOString(),
          },
        });
      } else {
        // Let the queue own the failure (with retry) for server-side scans.
        throw err;
      }
    }
  }

  async reEvaluate(scanId: string, profile: 'GDPR_EU' | 'ALGERIA'): Promise<void> {
    const scan = await this.scans.findById(scanId);
    if (!scan) {
      throw new NotFoundDomainException('Scan', scanId);
    }

    // Get stored evidence
    const storedEvidence = await this.prisma.scanEvidence.findUnique({
      where: { scanId },
    });

    if (!storedEvidence) {
      throw new NotFoundDomainException('Evidence for scan', scanId);
    }

    // Re-evaluate with new profile
    const evidence = storedEvidence as any;
    const evaluation = this.evidenceEvaluation.evaluate({
      evidence,
      profile,
    } as EvaluationInput);

    // Store new evaluation result
    await this.prisma.evaluationResult.upsert({
      where: { scanId },
      create: {
        scanId,
        websiteId: scan.websiteId,
        profile,
        findings: evaluation.findings as any,
        evaluatedAt: new Date(evaluation.evaluatedAt),
      },
      update: {
        profile,
        findings: evaluation.findings as any,
        evaluatedAt: new Date(evaluation.evaluatedAt),
      },
    });

    // Persist new findings
    await this.persistEvaluatedFindings(scanId, evaluation.findings);

    // Update scan's website profile if this is the primary profile
    await this.prisma.website.update({
      where: { id: scan.websiteId },
      data: { primaryProfile: profile },
    });

    // Recompute summary and assessment
    const events = (await this.events.findUnprocessed(scanId)) as any[];
    const consentResult = await this.consent.analyze(scanId, events);
    const trackerGroups = this.processTrackers(events, consentResult.grantedAt);
    const createdFindings = this.buildFindings(scanId, trackerGroups, consentResult, events);
    
    await this.persistSummary(scanId, events, createdFindings, consentResult);
    
    const trackersBeforeConsent = trackerGroups.filter(
      (g) => g.consentRelation === 'BEFORE_CONSENT',
    ).length;
    const trackersUnknown = trackerGroups.filter(
      (g) => g.consentRelation === 'CONSENT_UNKNOWN',
    ).length;
    const hasTrackingObservations = trackerGroups.some(
      (g) =>
        g.category !== 'FIRST_PARTY' && g.category !== 'INFRASTRUCTURE',
    );
    const consentVerdict = this.consent.computeVerdict({
      bannerDetected: consentResult.bannerDetected,
      trackersBeforeConsent,
      trackersUnknown,
      finalState: consentResult.finalState,
      hasObservations: hasTrackingObservations,
    });
    await this.persistAssessment(scanId, consentVerdict, createdFindings, consentResult);
  }

  private async processCookies(
    scanId: string,
    events: ScanEventLike[],
    grantedAt?: Date,
  ): Promise<void> {
    for (const ev of events) {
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
        metadata: d,
      });
    }
  }

  private processTrackers(
    events: ScanEventLike[],
    grantedAt?: Date,
    scannedDomain?: string,
  ): Parameters<TrackerService['persistMany']>[1] {
    const groups = new Map<
      string,
      Parameters<TrackerService['persistMany']>[1][number] & { key: string }
    >();

    // Collect cookies set by domain for heuristic classification
    const cookiesSetByDomain = new Map<string, Set<string>>();
    for (const ev of events) {
      if (ev.type === 'COOKIE_DETECTED') {
        const d = ev.metadata ?? {};
        const domain = typeof d.domain === 'string' ? d.domain.toLowerCase() : '';
        const name = typeof d.name === 'string' ? d.name : '';
        if (domain && name) {
          if (!cookiesSetByDomain.has(domain)) cookiesSetByDomain.set(domain, new Set());
          cookiesSetByDomain.get(domain)!.add(name);
        }
      }
    }

    // Collect known tracker domains for heuristic
    const knownTrackerDomains = new Set<string>();

    for (const ev of events) {
      if (ev.type !== 'NETWORK_REQUEST' && ev.type !== 'SCRIPT_DETECTED')
        continue;
      const d = ev.metadata ?? {};

      const url = typeof d.url === 'string' ? d.url : undefined;
      let hostname = typeof d.hostname === 'string' ? d.hostname : undefined;
      if (!hostname && url) {
        try {
          hostname = new URL(url).hostname;
        } catch {
          hostname = undefined;
        }
      }
      if (!hostname) continue;

      const classification = this.classifier.classify(hostname, url ?? '', {
        scannedDomain,
        knownTrackerDomains,
        cookiesSetByDomain,
      });
      const key = `${classification.provider}|${classification.product}|${classification.category}`;
      const detectionMethod = this.classifier.detectionMethod(
        typeof d.resourceType === 'string' ? d.resourceType : undefined,
        ev.type,
      );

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
            resourceType:
              typeof d.resourceType === 'string' ? d.resourceType : undefined,
            initiator:
              typeof d.initiator === 'string' ? d.initiator : undefined,
          },
        });
      } else {
        existing.requestCount += 1;
        if (ev.occurredAt.getTime() < existing.firstSeenAt.getTime()) {
          existing.firstSeenAt = ev.occurredAt;
          existing.firstSeenRelativeMs = ev.relativeTimeMs ?? undefined;
          existing.consentRelation = consentRelationForTime(
            ev.occurredAt,
            grantedAt,
          );
          existing.evidence = {
            hostname,
            resourceType:
              typeof d.resourceType === 'string' ? d.resourceType : undefined,
            initiator:
              typeof d.initiator === 'string' ? d.initiator : undefined,
          };
          existing.detectionMethod = detectionMethod;
        }
        if (ev.occurredAt.getTime() > existing.triggeredAt.getTime()) {
          existing.triggeredAt = ev.occurredAt;
          existing.lastSeenRelativeMs = ev.relativeTimeMs ?? undefined;
        }
      }
    }

    return Array.from(groups.values()).map(({ key, ...rest }) => rest);
  }

  private buildFindings(
    scanId: string,
    groups: Parameters<TrackerService['persistMany']>[1],
    consentResult: {
      initialState: ConsentState;
      finalState: ConsentState;
      bannerDetected: boolean;
    },
    events: ScanEventLike[],
  ) {
    const findings: Parameters<FindingService['createForScan']>[1] = [];

    // Filter out FIRST_PARTY and INFRASTRUCTURE categories from tracking findings
    const trackingGroups = groups.filter(
      (g) => g.category !== 'FIRST_PARTY' && g.category !== 'INFRASTRUCTURE'
    );

    const hasTrackers = trackingGroups.length > 0;
    const hasCookies = events.some((ev) => ev.type === 'COOKIE_DETECTED');
    const hasObservations = hasTrackers || hasCookies;

    if (!consentResult.bannerDetected) {
      if (hasObservations) {
        const parts: string[] = [];
        if (hasTrackers) parts.push('trackers');
        if (hasCookies) parts.push('cookies');
        const observed = parts.join(' and ');

        findings.push({
          type: 'NO_CONSENT_MECHANISM',
          severity: 'CRITICAL',
          title: 'No consent mechanism offered',
          description:
            `The site loaded ${observed} but offered no consent banner or privacy choice. ` +
            'There is no way to grant or deny consent before tracking starts.',
          detectedAt: new Date(),
        });
      }

      for (const group of trackingGroups) {
        if (group.consentRelation !== 'CONSENT_UNKNOWN') continue;
        findings.push({
          type: 'TRACKING_WITHOUT_CONSENT',
          severity: 'HIGH',
          title: `Tracking by ${group.provider} / ${group.product} without consent`,
          description:
            'A tracking request from ' +
            group.provider +
            ' / ' +
            group.product +
            ' was observed even though no consent mechanism was present on the page.',
          detectedAt: group.firstSeenAt,
          relatedTrackerId: TrackerRepository.trackerId(
            group.provider,
            group.product,
            group.category,
          ),
        });
      }
      return findings;
    }

    for (const group of trackingGroups) {
      if (group.consentRelation !== 'BEFORE_CONSENT') continue;
      findings.push({
        type: 'TRACKING_BEFORE_CONSENT',
        severity: 'HIGH',
        title: 'Tracking observed before detected consent',
        description:
          'A tracking request from ' +
          group.provider +
          ' / ' +
          group.product +
          ' was observed before a consent state allowing that tracking was detected.',
        detectedAt: group.firstSeenAt,
        relatedTrackerId: TrackerRepository.trackerId(
          group.provider,
          group.product,
          group.category,
        ),
      });
    }
    return findings;
  }

  private async persistEvaluatedFindings(
    scanId: string,
    findings: any[],
  ): Promise<void> {
    if (!findings || findings.length === 0) return;

    // Clear existing evaluated findings for this scan (by criterionId)
    await this.prisma.finding.deleteMany({
      where: { scanId, criterionId: { not: null } },
    });

    // Create new evaluated findings
    const findingInputs = findings.map(f => ({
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
      evidenceRef: f.evidence,
    }));

    await this.prisma.finding.createMany({
      data: findingInputs,
    });
  }

  private mapStatusToSeverity(status: string): string {
    switch (status) {
      case 'POTENTIAL_NON_COMPLIANCE': return 'CRITICAL';
      case 'POTENTIAL_CONCERN': return 'HIGH';
      case 'REVIEW_RECOMMENDED': return 'MEDIUM';
      case 'OBSERVED': return 'LOW';
      default: return 'INFO';
    }
  }

  private async persistConsentVerdict(
    scanId: string,
    verdict: ConsentVerdict,
    evidence: {
      bannerDetected: boolean;
      trackersBeforeConsent: number;
      trackersUnknown: number;
    },
  ): Promise<void> {
    try {
      const scan = await this.scans.findById(scanId);
      const metadata = (scan?.metadata as Record<string, unknown> | null) ?? {};
      await this.prisma.scan.update({
        where: { id: scanId },
        data: {
          metadata: {
            ...metadata,
            consentVerdict: verdict,
            consentEvidence: evidence,
          } as object,
        },
      });
    } catch (err) {
      this.logger.warn(
        `Failed to persist consent verdict for ${scanId}: ${(err as Error).message}`,
      );
    }
  }

  private async persistSummary(
    scanId: string,
    events: ScanEventLike[],
    createdFindings: Parameters<FindingService['createForScan']>[1],
    consentResult: {
      initialState: ConsentState;
      finalState: ConsentState;
      bannerDetected: boolean;
    },
  ): Promise<void> {
    const trackerCount = await this.prisma.scanTracker.count({
      where: { scanId },
    });
    const cookieCount = await this.prisma.scanCookie.count({
      where: { scanId },
    });

    // Get detailed tracker info for pillar computation
    const trackers = await this.prisma.scanTracker.findMany({
      where: { scanId },
      include: { tracker: true },
    });
    
    const thirdPartyTrackerCount = trackers.filter(t => 
      t.tracker.category !== 'FIRST_PARTY' && t.tracker.category !== 'INFRASTRUCTURE'
    ).length;
    const advertisingTrackerCount = trackers.filter(t => 
      t.tracker.category === 'ADVERTISING'
    ).length;
    const analyticsTrackerCount = trackers.filter(t => 
      t.tracker.category === 'ANALYTICS'
    ).length;

    const severity = { critical: 0, high: 0, medium: 0, low: 0 };
    for (const f of createdFindings) {
      if (f.severity === 'CRITICAL') severity.critical += 1;
      else if (f.severity === 'HIGH') severity.high += 1;
      else if (f.severity === 'MEDIUM') severity.medium += 1;
      else if (f.severity === 'LOW') severity.low += 1;
    }

    const beforeConsentFindings = createdFindings.filter(
      (f) => f.type === 'TRACKING_BEFORE_CONSENT',
    ).length;
    const withoutConsentFindings = createdFindings.filter(
      (f) => f.type === 'TRACKING_WITHOUT_CONSENT',
    ).length;
    // Legacy privacy score still treats any unconsented tracking as a signal.
    const trackersBeforeConsent =
      beforeConsentFindings + withoutConsentFindings;

    // Count cookies by consent relation and category
    const cookies = await this.prisma.scanCookie.findMany({
      where: { scanId },
      include: { cookie: true },
    });
    
    const cookiesBeforeConsent = cookies.filter(c => 
      c.consentRelation === 'BEFORE_CONSENT'
    ).length;
    
    const advertisingCookiesBeforeConsent = cookies.filter(c => 
      c.consentRelation === 'BEFORE_CONSENT' &&
      c.cookie.classification === 'ADVERTISING'
    ).length;
    
    const analyticsCookiesBeforeConsent = cookies.filter(c => 
      c.consentRelation === 'BEFORE_CONSENT' &&
      c.cookie.classification === 'ANALYTICS'
    ).length;

    const { score: privacyScore, grade: privacyGrade } = this.scoring.compute({
      findings: createdFindings,
      trackersBeforeConsent,
    });

    const consentStateForSummary =
      consentResult.finalState === 'REJECTED'
        ? 'DENIED'
        : consentResult.finalState;

    // Fetch Trust and SEO data for composite score
    const scan = await this.prisma.scan.findUnique({
      where: { id: scanId },
      select: { websiteId: true },
    });
    const websiteId = scan?.websiteId;

    const trustPillar = await this.getTrustPillar(websiteId!, scanId);
    const seoPillar = await this.getSeoPillar(websiteId!);
    const trackingPillar = this.getTrackingPillar(
      privacyScore,
      beforeConsentFindings,
      consentResult.bannerDetected,
      trackerCount,
      thirdPartyTrackerCount,
      advertisingTrackerCount,
      analyticsTrackerCount,
    );
    const privacyConsentPillar = this.getPrivacyConsentPillar(
      consentResult.bannerDetected,
      consentStateForSummary,
      beforeConsentFindings,
      withoutConsentFindings,
      cookiesBeforeConsent,
      advertisingCookiesBeforeConsent,
      analyticsCookiesBeforeConsent,
      thirdPartyTrackerCount,
    );

    // Compute composite score with new weights
    const composite = this.compositeScoring.compute({
      trust: CompositeScoringService.createPillar('Trust', 25, trustPillar.score, trustPillar.checked),
      seo: CompositeScoringService.createPillar('SEO', 15, seoPillar.score, seoPillar.checked),
      tracking: CompositeScoringService.createPillar('Tracking', 20, trackingPillar.score, trackingPillar.checked),
      privacyConsent: CompositeScoringService.createPillar('Privacy & Consent', 40, privacyConsentPillar.score, privacyConsentPillar.checked),
    });

    await this.prisma.scanSummary.upsert({
      where: { scanId },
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
        compositeBreakdown: composite as object,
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
        compositeBreakdown: composite as object,
      },
    });
  }

  private async persistAssessment(
    scanId: string,
    consentVerdict: ConsentVerdict,
    findings: Array<{ severity: string }>,
    consentResult: { bannerDetected: boolean; finalState: ConsentState },
  ): Promise<void> {
    try {
      const summary = await this.prisma.scanSummary.findUnique({ where: { scanId } });
      const scan = await this.scans.findById(scanId);
      const metadata = (scan?.metadata as Record<string, unknown> | null) ?? {};
      const trackers = await this.prisma.scanTracker.findMany({
        where: { scanId },
        include: { tracker: true },
      });
      const tools = trackers.map((t) => ({
        provider: t.tracker.provider,
        product: t.tracker.product,
        category: t.tracker.category,
        consentRelation: t.consentRelation,
      }));
      const assessment = {
        scoreVersion: 'v1',
        basedOnScanId: scanId,
        generatedAt: new Date().toISOString(),
        consentVerdict,
        bannerDetected: consentResult.bannerDetected,
        consentState: consentResult.finalState,
        violationCount: findings.length,
        criticalCount: findings.filter((f) => f.severity === 'CRITICAL').length,
        highCount: findings.filter((f) => f.severity === 'HIGH').length,
        score: summary?.privacyScore ?? null,
        grade: summary?.grade ?? null,
        toolCount: tools.length,
        tools,
      };
      await this.prisma.scan.update({
        where: { id: scanId },
        data: { metadata: { ...metadata, assessment } as object },
      });
    } catch (err) {
      this.logger.warn(`persistAssessment failed ${scanId}: ${(err as Error).message}`);
    }
  }

  private async getTrustPillar(websiteId: string, scanId: string): Promise<{ score: number | null; checked: boolean }> {
    const signals = await this.prisma.businessSignal.findMany({
      where: { websiteId, scanId },
    });
    if (signals.length === 0) return { score: null, checked: false };

    const checks = [
      'PRIVACY_POLICY',
      'TERMS',
      'COOKIE_POLICY',
      'CONTACT',
      'PHONE',
      'ADDRESS',
      'BUSINESS_EMAIL',
      'HTTPS',
    ];
    const addressSignal = signals.find(s => s.type === 'ADDRESS');
    const isDigitalBusiness = addressSignal?.status === 'DIGITAL_BUSINESS';

    const scoringChecks = isDigitalBusiness ? checks.filter(c => c !== 'ADDRESS') : checks;
    const foundCount = scoringChecks.filter(c => {
      const s = signals.find(x => x.type === c);
      return s && (s.status === 'FOUND' || s.status === 'FOUND_VALID');
    }).length;

    const score = Math.round((foundCount / scoringChecks.length) * 100);
    return { score, checked: true };
  }

  private async getSeoPillar(websiteId: string): Promise<{ score: number | null; checked: boolean }> {
    const snapshot = await this.prisma.seoExternalData.findFirst({
      where: { websiteId, sourceType: 'SEO_SNAPSHOT' },
      orderBy: { retrievedAt: 'desc' },
    });
    if (!snapshot?.normalizedData) return { score: null, checked: false };

    const data = snapshot.normalizedData as { score?: number };
    if (typeof data.score !== 'number') return { score: null, checked: false };

    return { score: data.score, checked: true };
  }

  private getTrackingPillar(
    privacyScore: number,
    trackersBeforeConsent: number,
    bannerDetected: boolean,
    trackerCount: number,
    thirdPartyTrackerCount: number,
    advertisingTrackerCount: number,
    analyticsTrackerCount: number,
  ): { score: number; checked: boolean } {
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
    
    return { score: Math.max(0, score), checked: true };
  }

  private getPrivacyConsentPillar(
    bannerDetected: boolean,
    consentState: string,
    trackersBeforeConsent: number,
    trackersWithoutConsent: number,
    cookiesBeforeConsent: number,
    advertisingCookiesBeforeConsent: number,
    analyticsCookiesBeforeConsent: number,
    thirdPartyTrackerCount: number,
  ): { score: number; checked: boolean } {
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
    
    return { score: Math.max(0, score), checked: true };
  }
}