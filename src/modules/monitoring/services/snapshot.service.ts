import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { FindingStateService, FindingLike } from './finding-state.service';

export interface SnapshotData {
  scanId: string;
  createdAt: string;
  scores: { overall: number | null; grade: string | null };
  consentVerdict: string | null;
  trackers: Array<{
    key: string;
    provider: string;
    domain: string;
    consentRelation: string | null;
  }>;
  cookies: string[];
  findings: Array<{
    fingerprint: string;
    type: string;
    severity: string;
    status: string;
  }>;
  trust: Record<string, boolean>;
  seo: {
    score: number | null;
    pages: Array<{
      slug: string;
      title: string;
      hasDescription: boolean;
      status: number;
    }>;
  } | null;
}

export interface ScanDiff {
  fromScanId: string;
  toScanId: string;
  scoreDelta: number | null;
  findings: {
    new: Array<{ type: string; severity: string }>;
    resolved: Array<{ type: string; severity: string }>;
    regressed: Array<{ type: string; severity: string }>;
    stillOpen: number;
  };
  trackers: {
    added: string[];
    removed: string[];
    movedBeforeConsent: string[];
  };
  cookies: { added: string[]; removed: string[] };
  trust: { appeared: string[]; disappeared: string[] };
  seo: {
    titleChanged: string[];
    descriptionRemoved: string[];
    brokenPages: string[];
  } | null;
}

@Injectable()
export class SnapshotService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly findingState: FindingStateService,
  ) {}

  async build(websiteId: string, scanId: string): Promise<SnapshotData> {
    const scan = await this.prisma.scan.findUnique({ where: { id: scanId } });
    const summary = await this.prisma.scanSummary.findUnique({ where: { scanId } });
    const [trackers, cookies, findings, signals, seoRow] = await Promise.all([
      this.prisma.scanTracker.findMany({
        where: { scanId },
        include: { tracker: true },
      }),
      this.prisma.scanCookie.findMany({
        where: { scanId },
        include: { cookie: true },
      }),
      this.prisma.finding.findMany({ where: { scanId } }),
      this.prisma.businessSignal.findMany({ where: { scanId } }),
      this.prisma.seoExternalData.findFirst({
        where: { websiteId, sourceType: 'SEO_SNAPSHOT' },
        orderBy: { retrievedAt: 'desc' },
      }),
    ]);

    const consentVerdict =
      ((scan?.metadata as Record<string, unknown> | null)?.consentVerdict as
        | string
        | undefined) ?? null;

    const findingStates = await this.prisma.findingState.findMany({
      where: { websiteId },
    });
    const statusByFp = new Map(findingStates.map((s) => [s.fingerprint, s.status]));

    const seoData = seoRow?.normalizedData as
      | {
          score?: number;
          pages?: Array<{
            slug: string;
            title: string;
            descriptionMatch: boolean;
            status: number;
          }>;
        }
      | null;

    const trust: Record<string, boolean> = {};
    for (const type of [
      'PRIVACY_POLICY',
      'TERMS',
      'COOKIE_POLICY',
      'CONTACT',
      'PHONE',
      'ADDRESS',
      'BUSINESS_EMAIL',
      'HTTPS',
    ]) {
      const s = signals.find((x) => x.type === type);
      trust[type] = s ? s.status === 'FOUND' || s.status === 'FOUND_VALID' : false;
    }

    return {
      scanId,
      createdAt: (scan?.createdAt ?? new Date()).toISOString(),
      scores: {
        overall: summary?.privacyScore ?? null,
        grade: summary?.grade ?? null,
      },
      consentVerdict,
      trackers: trackers.map((t) => {
        const domain =
          ((t.metadata as Record<string, unknown> | null)?.hostname as
            | string
            | undefined) ?? t.tracker.provider;
        const key = `${t.tracker.provider}|${domain}`;
        return {
          key,
          provider: t.tracker.provider,
          domain,
          consentRelation: t.consentRelation,
        };
      }),
      cookies: cookies.map((c) => c.cookie.name),
      findings: findings.map((f) => ({
        fingerprint: this.findingState.fingerprint(websiteId, f as FindingLike),
        type: f.type,
        severity: f.severity,
        status: statusByFp.get(this.findingState.fingerprint(websiteId, f as FindingLike)) ?? 'OPEN',
      })),
      trust,
      seo: seoData
        ? {
            score: seoData.score ?? null,
            pages: (seoData.pages ?? []).map((p) => ({
              slug: p.slug,
              title: p.title,
              hasDescription: p.descriptionMatch,
              status: p.status,
            })),
          }
        : null,
    };
  }

  async save(websiteId: string, data: SnapshotData): Promise<void> {
    await this.prisma.scanSnapshot.upsert({
      where: { scanId: data.scanId },
      update: { data: data as unknown as object },
      create: {
        websiteId,
        scanId: data.scanId,
        data: data as unknown as object,
      },
    });
  }

  async previousSnapshot(
    websiteId: string,
    beforeScanId: string,
  ): Promise<SnapshotData | null> {
    const rows = await this.prisma.scanSnapshot.findMany({
      where: { websiteId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    for (const row of rows) {
      if (row.scanId === beforeScanId) continue;
      return row.data as unknown as SnapshotData;
    }
    return null;
  }

  computeDiff(prev: SnapshotData, curr: SnapshotData): ScanDiff {
    const prevFp = new Map(prev.findings.map((f) => [f.fingerprint, f]));
    const currFp = new Map(curr.findings.map((f) => [f.fingerprint, f]));

    const newFindings = curr.findings.filter((f) => !prevFp.has(f.fingerprint));
    const resolvedFindings = prev.findings.filter((f) => !currFp.has(f.fingerprint));
    const regressed = curr.findings.filter((f) => f.status === 'REGRESSED');

    const prevTrackers = new Map(prev.trackers.map((t) => [t.key, t]));
    const currTrackers = new Map(curr.trackers.map((t) => [t.key, t]));
    const addedTrackers = curr.trackers.filter((t) => !prevTrackers.has(t.key));
    const removedTrackers = prev.trackers.filter((t) => !currTrackers.has(t.key));
    const movedBeforeConsent = curr.trackers.filter((t) => {
      const p = prevTrackers.get(t.key);
      return p && p.consentRelation !== 'BEFORE_CONSENT' && t.consentRelation === 'BEFORE_CONSENT';
    });

    const prevCookies = new Set(prev.cookies);
    const currCookies = new Set(curr.cookies);
    const addedCookies = curr.cookies.filter((c) => !prevCookies.has(c));
    const removedCookies = prev.cookies.filter((c) => !currCookies.has(c));

    const trustAppeared = Object.keys(curr.trust).filter(
      (k) => curr.trust[k] && !prev.trust[k],
    );
    const trustDisappeared = Object.keys(prev.trust).filter(
      (k) => prev.trust[k] && !curr.trust[k],
    );

    let seo: ScanDiff['seo'] = null;
    if (prev.seo && curr.seo) {
      const prevPages = new Map(prev.seo.pages.map((p) => [p.slug, p]));
      const titleChanged: string[] = [];
      const descriptionRemoved: string[] = [];
      const brokenPages: string[] = [];
      for (const p of curr.seo.pages) {
        const old = prevPages.get(p.slug);
        if (old && old.title !== p.title) titleChanged.push(p.slug);
        if (old && old.hasDescription && !p.hasDescription) descriptionRemoved.push(p.slug);
        if (p.status >= 400) brokenPages.push(p.slug);
      }
      seo = { titleChanged, descriptionRemoved, brokenPages };
    }

    return {
      fromScanId: prev.scanId,
      toScanId: curr.scanId,
      scoreDelta:
        prev.scores.overall !== null && curr.scores.overall !== null
          ? curr.scores.overall - prev.scores.overall
          : null,
      findings: {
        new: newFindings.map((f) => ({ type: f.type, severity: f.severity })),
        resolved: resolvedFindings.map((f) => ({ type: f.type, severity: f.severity })),
        regressed: regressed.map((f) => ({ type: f.type, severity: f.severity })),
        stillOpen: curr.findings.filter((f) => f.status === 'OPEN').length,
      },
      trackers: {
        added: addedTrackers.map((t) => t.key),
        removed: removedTrackers.map((t) => t.key),
        movedBeforeConsent: movedBeforeConsent.map((t) => t.key),
      },
      cookies: { added: addedCookies, removed: removedCookies },
      trust: { appeared: trustAppeared, disappeared: trustDisappeared },
      seo,
    };
  }
}