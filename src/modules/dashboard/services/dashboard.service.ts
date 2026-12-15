import { Injectable, Optional } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { ScanReadService } from 'src/modules/scans/services/scan-read.service';
import { ScanService } from 'src/modules/scans/services/scan.service';
import { WebsiteService } from 'src/modules/websites/services/website.service';
import { ScanQueueService } from 'src/modules/browser-scanner/infrastructure/playwright/services/scan-queue.service';
import { ScanProgressService } from 'src/modules/progress/services/scan-progress.service';
import { registryFor } from 'src/modules/progress/stage-registry';
import {
  ForbiddenDomainException,
  NotFoundDomainException,
  QuotaExceededException,
} from 'src/shared/exceptions/domain.exceptions';
import { StartScanDto } from '../dto/start-scan.dto';
import {
  FREE_SCANS_PER_WEBSITE,
  SIGNUP_BONUS_SCANS,
} from 'src/modules/scans/utils/scan.constants';

interface ScanWithSummary {
  id: string;
  status: string;
  createdAt: Date;
  summary: {
    privacyScore: number;
    grade: string;
    compositeScore: number | null;
    compositeGrade: string | null;
    trackerCount: number;
    cookieCount: number;
    findingCount: number;
    criticalCount: number;
    highCount: number;
    consentState: string | null;
    summary: string | null;
  } | null;
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly read: ScanReadService,
    private readonly scans: ScanService,
    private readonly websites: WebsiteService,
    private readonly scanQueue: ScanQueueService,
    @Optional() private readonly progress?: ScanProgressService,
  ) {}

  async listWebsites(userId: string) {
    // Get websites owned by the user
    const ownedWebsites = await this.prisma.website.findMany({
      where: { ownerId: userId },
      orderBy: { created_at: 'desc' },
      include: { _count: { select: { scans: true } } },
    });

    // Also get websites where the user has scans (claimed or extension scans)
    // This handles legacy data where ownerId wasn't set
    const scannedWebsiteIds = await this.prisma.scan.findMany({
      where: {
        metadata: {
          path: ['ownerId'],
          equals: userId,
        },
      },
      select: { websiteId: true },
      distinct: ['websiteId'],
    });

    const scannedWebsiteIdSet = new Set(scannedWebsiteIds.map((s) => s.websiteId));
    
    // Get additional websites from scans that aren't already in ownedWebsites
    const additionalWebsiteIds = Array.from(scannedWebsiteIdSet).filter(
      (id) => !ownedWebsites.some((w) => w.id === id)
    );

    let additionalWebsites: typeof ownedWebsites = [];
    if (additionalWebsiteIds.length > 0) {
      additionalWebsites = await this.prisma.website.findMany({
        where: { id: { in: additionalWebsiteIds } },
        orderBy: { created_at: 'desc' },
        include: { _count: { select: { scans: true } } },
      });
    }

    const allWebsites = [...ownedWebsites, ...additionalWebsites];

    const websiteIds = allWebsites.map((w) => w.id);
    const scans = websiteIds.length
      ? await this.prisma.scan.findMany({
          where: { websiteId: { in: websiteIds } },
          orderBy: { createdAt: 'desc' },
          include: { summary: true },
          take: 1000,
        })
      : [];

    const latestByWebsite = new Map<string, (typeof scans)[number]>();
    for (const scan of scans) {
      if (!latestByWebsite.has(scan.websiteId)) {
        latestByWebsite.set(scan.websiteId, scan);
      }
    }

    return {
      items: allWebsites.map((w) => {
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
          consentState: summary?.consentState ?? null,
        };
      }),
    };
  }

  async addWebsite(url: string, userId: string) {
    const result = await this.websites.addForUser({ url }, userId);
    return result;
  }

  async claimScan(scanId: string, userId: string) {
    const scan = await this.prisma.scan.findUnique({
      where: { id: scanId },
      include: { website: true },
    });
    if (!scan) {
      throw new NotFoundDomainException('Scan', scanId);
    }
    if (scan.website) {
      await this.prisma.website.update({
        where: { id: scan.website.id },
        data: { ownerId: userId },
      });
    }
    // Also update the scan's metadata.ownerId so ownership checks pass
    const metadata = scan.metadata as Record<string, unknown> | null;
    if (metadata && metadata.ownerId !== userId) {
      await this.prisma.scan.update({
        where: { id: scanId },
        data: { metadata: { ...metadata, ownerId: userId } as object },
      });
    }
    return {
      scanId: scan.id,
      websiteId: scan.websiteId,
      hostname: scan.website?.domain ?? null,
    };
  }

  async getWebsiteDashboard(hostname: string, userId: string) {
    const website = await this.prisma.website.findUnique({
      where: { domain: hostname },
    });
    if (!website) {
      throw new NotFoundDomainException('Website', hostname);
    }

    if (website.ownerId !== userId) {
      throw new ForbiddenDomainException();
    }

    const total = await this.prisma.scan.count({
      where: { websiteId: website.id },
    });

    const scans = (await this.prisma.scan.findMany({
      where: { websiteId: website.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { summary: true },
    })) as unknown as ScanWithSummary[];

    const latest = scans[0] ?? null;
    const latestSummary = latest?.summary;

    const scoreHistory = scans
      .filter((s) => s.summary)
      .map((s) => ({
        scanId: s.id,
        createdAt: s.createdAt.toISOString(),
        score: s.summary!.compositeScore ?? s.summary!.privacyScore,
        grade: s.summary!.compositeGrade ?? s.summary!.grade,
      }));

    const scanIds = scans.map((s) => s.id);
    const findingsByType = scanIds.length
      ? await this.prisma.finding.groupBy({
          by: ['type'],
          where: { scanId: { in: scanIds } },
          _count: { _all: true },
        })
      : [];

    const consentCounts: Record<string, number> = {};
    for (const s of scans) {
      if (s.summary?.consentState) {
        consentCounts[s.summary.consentState] =
          (consentCounts[s.summary.consentState] ?? 0) + 1;
      }
    }

    return {
      website: {
        id: website.id,
        hostname: website.domain,
        origin: website.normalizedUrl,
        firstScanAt: scans.length
          ? scans[scans.length - 1].createdAt.toISOString()
          : null,
        lastScanAt: latest ? latest.createdAt.toISOString() : null,
        scanCount: total,
        businessType: website.businessType,
      },
      latest: latest
        ? {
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
            summary: latestSummary?.summary,
          }
        : null,
      scoreHistory,
      findingsByType: findingsByType.map((f) => ({
        type: f.type,
        count: f._count._all,
      })),
      consentBreakdown: consentCounts,
    };
  }

  async listScans(
    hostname: string,
    userId: string,
    page: number,
    limit: number,
  ) {
    const website = await this.prisma.website.findUnique({
      where: { domain: hostname },
    });
    if (!website) {
      throw new NotFoundDomainException('Website', hostname);
    }

    if (website.ownerId !== userId) {
      throw new ForbiddenDomainException();
    }

    const [items, total] = await Promise.all([
      this.prisma.scan.findMany({
        where: { websiteId: website.id },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { summary: true },
      }),
      this.prisma.scan.count({ where: { websiteId: website.id } }),
    ]);

    // Compute chronological scan number (oldest = 1)
    // Since we ordered by desc, the first item in the full list is the newest (scan #total)
    // The item at index i on page p is at global index (p-1)*limit + i
    // Its chronological number = total - globalIndex
    const baseIndex = (page - 1) * limit;

    return {
      items: items.map((s, i) => {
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
          findingCount: s.summary?.findingCount,
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getScanDetail(scanId: string, userId: string) {
    const scan = await this.scans.getOwnedScanOrThrow(scanId, userId);
    const scanMeta = scan.metadata as {
      errors?: Array<{ code: string; message: string; timestamp: string }>;
      assessment?: Record<string, unknown> | null;
    } | null;
    const scanErrors = scanMeta?.errors ?? [];
    const lastError = scanErrors.length
      ? scanErrors[scanErrors.length - 1]
      : undefined;

    const overview = await this.read.getOverview(scanId, userId);

    const [trackers, cookies, timeline, website, scanEvidence] = await Promise.all([
      this.prisma.scanTracker.findMany({
        where: { scanId },
        include: { tracker: true },
        take: 200,
      }),
      this.prisma.scanCookie.findMany({
        where: { scanId },
        include: { cookie: true },
        take: 200,
      }),
      this.prisma.scanEvent.findMany({
        where: { scanId },
        orderBy: { occurredAt: 'asc' },
        take: 300,
      }),
      this.prisma.website.findUnique({
        where: { id: scan.websiteId },
      }),
      this.prisma.scanEvidence.findUnique({ where: { scanId } }),
    ]);

    // Determine which phases ran
    const phasesRun = scanEvidence?.phasesRun as ('A' | 'B' | 'C')[] | null;
    const phaseLabels: Record<string, string> = {
      A: 'Phase A: Initial page load (no consent interaction)',
      B: 'Phase B: After "Reject All" consent action',
      C: 'Phase C: After "Accept All" consent action',
    };
    const phasesInfo = phasesRun?.map(p => ({
      phase: p,
      label: phaseLabels[p],
      description: p === 'A' ? 'Tests tracking before any consent choice' : p === 'B' ? 'Tests tracking after user rejects consent' : 'Tests tracking after user accepts consent',
      tested: true,
    })) ?? [];

    // Note what was not tested
    const allPhases = ['A', 'B', 'C'] as const;
    const notTestedPhases = allPhases.filter(p => !phasesRun?.includes(p));
    const notTestedInfo = notTestedPhases.map(p => ({
      phase: p,
      label: phaseLabels[p],
      description: p === 'B' ? 'Reject flow not tested' : p === 'C' ? 'Accept flow not tested' : 'Initial load not tested',
      tested: false,
      reason: 'Only Phase A is run by default. Full 3-phase scan requires manual trigger or scheduled deep scan.',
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
        assessment: scanMeta?.assessment ?? null,
      },
      overview,
      phases: {
        tested: phasesInfo,
        notTested: notTestedInfo,
        note: 'Only Phase A (initial load) runs by default. Phases B and C require explicit consent interaction testing.',
      },
      trackers: trackers.map((t) => ({
        trackerId: t.tracker.id,
        provider: t.tracker.provider,
        product: t.tracker.product,
        category: t.tracker.category,
        requestCount: t.requestCount,
        consentRelation: t.consentRelation,
        firstSeenAt: t.firstSeenAt?.toISOString(),
      })),
      cookies: cookies.map((c) => ({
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
        detectedAt: c.detectedAt.toISOString(),
      })),
      timeline: timeline.map((e) => ({
        id: e.id,
        type: e.type,
        occurredAt: e.occurredAt,
        relativeTimeMs: e.relativeTimeMs,
        consentState: e.consentState,
        data: e.metadata as Record<string, unknown> | null,
      })),
    };
  }

  async getScanProgress(scanId: string, userId: string) {
    const scan = await this.scans.getOwnedScanOrThrow(scanId, userId);
    const meta = scan.metadata as
      | { errors?: Array<{ code: string; message: string; timestamp: string }> }
      | null;
    const errors = meta?.errors ?? [];
    const lastError = errors.length ? errors[errors.length - 1] : undefined;
    // Never return null progress for an active scan — synthesize a pending
    // skeleton so the UI shows the checklist instead of "waiting to start".
    const progress =
      scan.progress ??
      (scan.status === 'COMPLETED' || scan.status === 'FAILED'
        ? null
        : {
            percent: 0,
            currentStage: null,
            startedAt: scan.createdAt.toISOString(),
            stages: registryFor('consent').map((d) => ({
              key: d.key,
              label: d.label,
              section: d.section,
              status: 'pending' as const,
            })),
          });
    return {
      status: scan.status,
      progress,
      errorMessage: lastError?.message ?? null,
    };
  }

  async getSubscription() {
    const plans = await this.prisma.subscriptionPlan.findMany({
      orderBy: { sites: 'asc' },
    });
    const active = plans.find((p) => p.isActive) ?? plans[0] ?? null;
    return {
      plans: plans.map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        sites: p.sites,
        features: p.features,
        isActive: p.isActive,
      })),
      active: active
        ? {
            id: active.id,
            name: active.name,
            price: active.price,
            sites: active.sites,
          }
        : null,
    };
  }

  /**
   * Aggregated "Site Health Check" data for the beginner home guide.
   * Returns plain facts per pillar; the dashboard maps them to plain-language
   * checklist rows and fix suggestions.
   */
  async getSiteHealth(hostname: string, userId: string) {
    const website = await this.prisma.website.findUnique({
      where: { domain: hostname },
    });
    if (!website) {
      throw new NotFoundDomainException('Website', hostname);
    }
    if (website.ownerId !== userId) {
      throw new ForbiddenDomainException();
    }

    const scans = (await this.prisma.scan.findMany({
      where: { websiteId: website.id },
      orderBy: { createdAt: 'desc' },
      take: 2,
      include: { summary: true },
    })) as unknown as ScanWithSummary[];

    const latest = scans[0] ?? null;
    const previous = scans[1] ?? null;
    const summary = latest?.summary ?? null;

    // --- Consent facts (from the latest scan) ---
    const [beforeConsentTrackers, consentEventCount, findingRows] =
      latest && summary
        ? await Promise.all([
            this.prisma.scanTracker.count({
              where: {
                scanId: latest.id,
                consentRelation: 'BEFORE_CONSENT',
              },
            }),
            this.prisma.consentEvent.count({ where: { scanId: latest.id } }),
            this.prisma.finding.findMany({
              where: { scanId: latest.id },
              select: { type: true },
            }),
          ])
        : [0, 0, []];
    const findingTypes = Array.from(
      new Set(findingRows.map((f) => f.type)),
    );
    const bannerDetected = consentEventCount > 0;
    let consentVerdict:
      | 'RESPECTS_CONSENT'
      | 'PARTIAL'
      | 'IGNORES_CONSENT'
      | 'NO_BANNER'
      | 'UNDETERMINED';
    if (!bannerDetected) consentVerdict = 'NO_BANNER';
    else if (beforeConsentTrackers > 0) consentVerdict = 'IGNORES_CONSENT';
    else consentVerdict = 'RESPECTS_CONSENT';

    // --- Trust / legitimacy facts (from BusinessSignal rows) ---
    const signals = latest
      ? await this.prisma.businessSignal.findMany({
          where: { websiteId: website.id, scanId: latest.id },
          select: { type: true, status: true },
        })
      : [];
    const signalStatus = (type: string) =>
      signals.find((s) => s.type === type)?.status ?? 'UNKNOWN';
    const signalFound = (type: string) => {
      const st = signalStatus(type);
      return st === 'FOUND' || st === 'FOUND_VALID';
    };
    const trust = {
      privacyPolicy: signalFound('PRIVACY_POLICY'),
      terms: signalFound('TERMS'),
      cookiePolicy: signalFound('COOKIE_POLICY'),
      refundPolicy: signalFound('REFUND_POLICY'),
      contact: signalFound('CONTACT'),
      phone: signalStatus('PHONE') as
        | 'FOUND_VALID'
        | 'FOUND_SUSPICIOUS'
        | 'NOT_FOUND'
        | 'UNKNOWN',
      address: signalStatus('ADDRESS') as
        | 'FOUND'
        | 'FOUND_SUSPICIOUS'
        | 'NOT_FOUND'
        | 'UNKNOWN',
      businessEmail: signals.length
        ? signalFound('BUSINESS_EMAIL')
        : ('UNKNOWN' as boolean | 'UNKNOWN'),
      https: signalFound('HTTPS'),
    };

    // --- SEO facts (from the latest stored snapshot) ---
    const seoSnapshot = await this.prisma.seoExternalData.findFirst({
      where: { websiteId: website.id, sourceType: 'SEO_SNAPSHOT' },
      orderBy: { retrievedAt: 'desc' },
    });
    const seoData = seoSnapshot?.normalizedData as
      | {
          score?: number;
          grade?: string;
          checks?: Array<{ id: string; status: string }>;
          issues?: unknown[];
          pages?: Array<{ slug: string; title: string }>;
        }
      | null;
    const homeSuggestion = await this.prisma.seoExternalData.findFirst({
      where: {
        websiteId: website.id,
        sourceType: 'KEYWORD_SUGGESTION',
        OR: [{ pageUrl: website.normalizedUrl }, { pageUrl: `${website.normalizedUrl}/` }],
      },
      orderBy: { retrievedAt: 'desc' },
    });
    const sitemapRow = await this.prisma.seoExternalData.findFirst({
      where: { websiteId: website.id, sourceType: 'SEO_SITEMAP' },
      orderBy: { retrievedAt: 'desc' },
    });
    const sitemapStatus =
      ((sitemapRow?.normalizedData as Record<string, unknown> | null)?.status as
        | string
        | undefined) ?? null;
    const seo = {
      available: Boolean(seoSnapshot),
      lastScannedAt: seoSnapshot?.retrievedAt?.toISOString() ?? null,
      score: seoData?.score ?? null,
      grade: seoData?.grade ?? null,
      checks: seoData?.checks ?? [],
      issueCount: seoData?.issues?.length ?? 0,
      suggestedKeyword: homeSuggestion?.query ?? null,
      sitemapStatus,
    };

    // --- Changes vs previous scan ---
    let changes: {
      available: boolean;
      scoreDelta: number | null;
      findingCountDelta: number | null;
      trackerCountDelta: number | null;
    } = {
      available: Boolean(latest && previous),
      scoreDelta: null,
      findingCountDelta: null,
      trackerCountDelta: null,
    };
    if (latest?.summary && previous?.summary) {
      changes = {
        available: true,
        scoreDelta:
          (latest.summary.compositeScore ?? latest.summary.privacyScore) -
          (previous.summary.compositeScore ?? previous.summary.privacyScore),
        findingCountDelta:
          latest.summary.findingCount - previous.summary.findingCount,
        trackerCountDelta:
          latest.summary.trackerCount - previous.summary.trackerCount,
      };
    }

    const needsAttention =
      (summary?.criticalCount ?? 0) +
      (summary?.highCount ?? 0) +
      beforeConsentTrackers;

    return {
      website: {
        hostname: website.domain,
        lastScanAt: latest?.createdAt?.toISOString() ?? null,
        scanCount: await this.prisma.scan.count({
          where: { websiteId: website.id },
        }),
      },
      overall: {
        score: summary?.compositeScore ?? summary?.privacyScore ?? null,
        grade: summary?.compositeGrade ?? summary?.grade ?? null,
        needsAttention,
        assessment:
          (((latest as unknown as { metadata?: Record<string, unknown> | null })
            ?.metadata)?.assessment as Record<string, unknown> | undefined) ??
          null,
      },
      consent: {
        verdict: consentVerdict,
        bannerDetected,
        trackersBeforeConsent: beforeConsentTrackers,
        findingTypes,
      },
      trust,
      seo,
      changes,
    };
  }

  async getTrust(hostname: string, userId: string) {
    const website = await this.prisma.website.findUnique({
      where: { domain: hostname },
    });
    if (!website) {
      throw new NotFoundDomainException('Website', hostname);
    }
    if (website.ownerId !== userId) {
      throw new ForbiddenDomainException();
    }

    const latest = await this.prisma.scan.findFirst({
      where: { websiteId: website.id, status: { in: ['COMPLETED', 'PARTIAL'] } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, createdAt: true },
    });

    const signals = latest
      ? await this.prisma.businessSignal.findMany({
          where: { websiteId: website.id, scanId: latest.id },
          orderBy: { type: 'asc' },
        })
      : await this.prisma.businessSignal.findMany({
          where: { websiteId: website.id },
          orderBy: { detectedAt: 'desc' },
          take: 20,
        });

    const mapped = signals.map((s) => ({
      type: s.type,
      status: s.status,
      url: s.url,
      evidence: s.evidence,
    }));

    const found = (type: string) => {
      const s = mapped.find((x) => x.type === type);
      return s ? s.status === 'FOUND' || s.status === 'FOUND_VALID' : false;
    };
    const statusOf = (type: string) =>
      mapped.find((x) => x.type === type)?.status ?? 'UNKNOWN';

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

    // Determine if this is a digital business (no physical address)
    const addressStatus = statusOf('ADDRESS');
    const isDigitalBusiness = addressStatus === 'DIGITAL_BUSINESS';

    // For digital businesses, exclude ADDRESS from checks and scoring
    const scoringChecks = isDigitalBusiness ? checks.filter(c => c !== 'ADDRESS') : checks;
    const foundCount = scoringChecks.filter(found).length;
    const score = Math.round((foundCount / scoringChecks.length) * 100);

    // Check for contact channels (phone, business email, or contact page)
    const hasContactChannel = 
      found('PHONE') || 
      found('BUSINESS_EMAIL') || 
      found('CONTACT');

    const light: 'pass' | 'warn' | 'fail' | 'unknown' = !latest
      ? 'unknown'
      : !found('PRIVACY_POLICY') ||
          !found('TERMS') ||
          (isDigitalBusiness ? !hasContactChannel : (!found('PHONE') || addressStatus === 'NOT_FOUND'))
        ? 'fail'
        : (statusOf('PHONE') === 'UNKNOWN' || (isDigitalBusiness ? false : addressStatus === 'UNKNOWN'))
          ? 'warn'
          : 'pass';

    return {
      hostname: website.domain,
      lastScanAt: latest?.createdAt?.toISOString() ?? null,
      score,
      light,
      signals: mapped,
    };
  }

  async getQuota(userId: string) {
    const hasSubscription = await this.prisma.subscriptionPlan.findUnique({
      where: { userId },
    });

    if (hasSubscription?.isActive) {
      return { unlimited: true, remaining: null, limit: null };
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { createdAt: true },
    });

    const isNewUser = user
      ? Date.now() - user.createdAt.getTime() < 7 * 24 * 60 * 60 * 1000
      : false;

    const limit = isNewUser
      ? FREE_SCANS_PER_WEBSITE + SIGNUP_BONUS_SCANS
      : FREE_SCANS_PER_WEBSITE;

    const totalScans = await this.prisma.scan.count({
      where: {
        metadata: {
          path: ['ownerId'],
          equals: [userId],
        },
      },
    });

    return {
      unlimited: false,
      remaining: Math.max(0, limit - totalScans),
      limit,
      isNewUser,
    };
  }

  async startScan(dto: StartScanDto, userId: string) {
    const { website } = await this.websites.resolve({
      url: dto.url,
    });

    // Free plan is capped per website; paid (active subscription) is unlimited.
    const subscription = await this.prisma.subscriptionPlan.findUnique({
      where: { userId },
    });
    const isPaid = Boolean(subscription?.isActive);
    if (!isPaid) {
      const scansForSite = await this.prisma.scan.count({
        where: { websiteId: website.id },
      });
      if (scansForSite >= FREE_SCANS_PER_WEBSITE) {
        throw new QuotaExceededException(
          `Free plan is limited to ${FREE_SCANS_PER_WEBSITE} scans per site. Upgrade to scan again.`,
        );
      }
    }

    // Prevent double-starts: if a scan is already running for this site and owned by this user, return it.
    const active = await this.prisma.scan.findFirst({
      where: {
        websiteId: website.id,
        status: { in: ['PENDING', 'RUNNING', 'PROCESSING'] },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (active) {
      // A scan stuck in a non-terminal state longer than any real run is a
      // zombie (e.g. the in-memory queue lost it on restart). Fail it and
      // fall through to create a fresh scan instead of returning it forever.
      const STALE_SCAN_MS = 10 * 60 * 1000;
      if (Date.now() - active.createdAt.getTime() > STALE_SCAN_MS) {
        const meta = (active.metadata as Record<string, unknown> | null) ?? {};
        const errors = Array.isArray(meta.errors) ? meta.errors : [];
        await this.prisma.scan.update({
          where: { id: active.id },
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
                  timestamp: new Date().toISOString(),
                },
              ],
            } as object,
          },
        });
      } else {
        const metadata = active.metadata as Record<string, unknown> | null;
        const ownerId = metadata?.ownerId as string | null | undefined;
        if (ownerId === userId) {
          return {
            scanId: active.id,
            status: active.status,
            targetUrl: website.origin,
            message: 'A scan is already in progress',
            existing: true,
          };
        }
        // Active scan belongs to different owner — create a new one
      }
    }

    const scan = await this.scans.createScan(
      {
        websiteId: website.id,
        url: dto.url,
        origin: this.originOf(dto.url),
        extensionVersion: 'server',
        browser: { name: 'playwright' },
      },
      userId,
    );

    // Initialize progress immediately so the UI never shows an empty "waiting" state.
    await this.progress?.init(scan.id, 'consent');

    await this.scanQueue.enqueueAnalysis(scan.id);

    return {
      scanId: scan.id,
      status: scan.status,
      targetUrl: dto.url,
      message:
        'Server-side scan queued. Poll GET /dashboard/scans/:scanId for results.',
    };
  }

  private hostnameOf(url: string): string {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  }

  private originOf(url: string): string {
    try {
      const u = new URL(url);
      return `${u.protocol}//${u.host}`;
    } catch {
      return url;
    }
  }

  private targetUrlOf(scan: { metadata: unknown }): string | null {
    const meta = scan.metadata as { targetUrl?: string } | null;
    return meta?.targetUrl ?? null;
  }
}
