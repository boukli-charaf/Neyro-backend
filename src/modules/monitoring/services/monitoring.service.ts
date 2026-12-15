import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { FindingStateService } from './finding-state.service';
import { SnapshotService, ScanDiff } from './snapshot.service';
import { NotificationService } from './notification.service';

/**
 * Orchestrates monitoring after each completed server-side scan:
 * reconcile finding identity → build snapshot → diff vs previous → notify on
 * regressions. Idempotent and best-effort: never fails a scan.
 */
@Injectable()
export class MonitoringService {
  private readonly logger = new Logger(MonitoringService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly findingState: FindingStateService,
    private readonly snapshots: SnapshotService,
    private readonly notifications: NotificationService,
  ) {}

  async afterScan(scanId: string): Promise<void> {
    try {
      const scan = await this.prisma.scan.findUnique({ where: { id: scanId } });
      if (!scan) return;
      const websiteId = scan.websiteId;

      const findings = await this.prisma.finding.findMany({ where: { scanId } });
      await this.findingState.syncAfterScan(websiteId, scanId, findings);

      const snapshot = await this.snapshots.build(websiteId, scanId);
      const prev = await this.snapshots.previousSnapshot(websiteId, scanId);

      if (prev) {
        const diff = this.snapshots.computeDiff(prev, snapshot);
        await this.raiseNotifications(scan, websiteId, diff);
        (snapshot as unknown as Record<string, unknown>).diff = diff;
      }

      await this.snapshots.save(websiteId, snapshot);
    } catch (err) {
      this.logger.warn(
        `Monitoring failed for scan ${scanId}: ${(err as Error).message}`,
      );
    }
  }

  /**
   * Backfill snapshots for completed scans that predate the monitoring feature
   * (or whose monitoring didn't run), so old scans can be compared too.
   */
  async ensureSnapshots(websiteId: string, limit = 60): Promise<void> {
    try {
      const scans = await this.prisma.scan.findMany({
        where: { websiteId, status: { in: ['COMPLETED', 'PARTIAL'] } },
        orderBy: { createdAt: 'desc' },
        take: limit,
        select: { id: true },
      });
      if (scans.length === 0) return;
      const existing = await this.prisma.scanSnapshot.findMany({
        where: { websiteId },
        select: { scanId: true },
      });
      const have = new Set(existing.map((e) => e.scanId));
      for (const s of scans) {
        if (have.has(s.id)) continue;
        const snap = await this.snapshots.build(websiteId, s.id);
        await this.snapshots.save(websiteId, snap);
      }
    } catch (err) {
      this.logger.warn(
        `Snapshot backfill failed for ${websiteId}: ${(err as Error).message}`,
      );
    }
  }

  private async raiseNotifications(
    scan: { id: string; websiteId: string },
    websiteId: string,
    diff: ScanDiff,
  ): Promise<void> {
    const website = await this.prisma.website.findUnique({
      where: { id: websiteId },
      select: { ownerId: true, domain: true },
    });
    if (!website?.ownerId) return; // only notify owners
    const userId = website.ownerId;

    if (diff.scoreDelta !== null && diff.scoreDelta <= -10) {
      await this.notifications.create(userId, websiteId, scan.id, {
        type: 'SCORE_DROP',
        severity: 'HIGH',
        title: `Privacy score dropped ${Math.abs(diff.scoreDelta)} points on ${website.domain}`,
        message: 'A new scan found a lower privacy score than the previous one.',
      });
    }
    for (const t of diff.trackers.movedBeforeConsent) {
      await this.notifications.create(userId, websiteId, scan.id, {
        type: 'TRACKER_BEFORE_CONSENT',
        severity: 'HIGH',
        title: `New tracking before consent on ${website.domain}`,
        message: `${t} now starts before the visitor agrees.`,
      });
    }
    for (const type of diff.trust.disappeared) {
      await this.notifications.create(userId, websiteId, scan.id, {
        type: 'TRUST_DISAPPEARED',
        severity: 'MEDIUM',
        title: `${type} is no longer found on ${website.domain}`,
        message: 'A trust signal that was present before is now missing.',
      });
    }
    for (const f of diff.findings.regressed) {
      await this.notifications.create(userId, websiteId, scan.id, {
        type: 'FINDING_REGRESSED',
        severity: f.severity,
        title: `A previously fixed issue returned on ${website.domain}`,
        message: `${f.type} was resolved before but has reappeared.`,
      });
    }
    if (diff.seo) {
      for (const slug of diff.seo.descriptionRemoved) {
        await this.notifications.create(userId, websiteId, scan.id, {
          type: 'SEO_META_REMOVED',
          severity: 'MEDIUM',
          title: `A page lost its description on ${website.domain}`,
          message: `${slug} no longer has a meta description.`,
        });
      }
      for (const slug of diff.seo.brokenPages) {
        await this.notifications.create(userId, websiteId, scan.id, {
          type: 'SEO_BROKEN_PAGE',
          severity: 'HIGH',
          title: `A page is broken on ${website.domain}`,
          message: `${slug} returned an error status.`,
        });
      }
    }
  }
}