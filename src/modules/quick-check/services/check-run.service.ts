import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { UrlNormalizer } from 'src/shared/utils/url-normalizer';
import { WebsiteService } from 'src/modules/websites/services/website.service';
import { ScanService } from 'src/modules/scans/services/scan.service';
import { ScanQueueService } from 'src/modules/browser-scanner/infrastructure/playwright/services/scan-queue.service';
import { ScanProgressService } from 'src/modules/progress/services/scan-progress.service';
import { BusinessLegitimacyService } from 'src/modules/trust/services/business-legitimacy.service';
import { SeoScanJobService } from 'src/modules/seo/seo-scan-job.service';

const ACTIVE = ['PENDING', 'RUNNING', 'PROCESSING'];

/** Groups the sub-jobs of one user action (tracking + trust + SEO) under one
 *  run. The tracking scan row is the run id; its progress holds grouped stages. */
@Injectable()
export class CheckRunService {
  private readonly logger = new Logger(CheckRunService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly websites: WebsiteService,
    private readonly scans: ScanService,
    private readonly queue: ScanQueueService,
    private readonly progress: ScanProgressService,
    private readonly legitimacy: BusinessLegitimacyService,
    private readonly seoJob: SeoScanJobService,
  ) {}

  async start(websiteId: string, type: 'FULL' | 'TRACKING' | 'TRUST' | 'SEO', userId: string) {
    const active = await this.prisma.scan.findFirst({
      where: { websiteId, status: { in: ACTIVE } },
      orderBy: { createdAt: 'desc' },
    });
    if (active) {
      const metadata = active.metadata as Record<string, unknown> | null;
      const ownerId = metadata?.ownerId as string | null | undefined;
      if (ownerId === userId) {
        return { runId: active.id, status: active.status, existing: true };
      }
      // Active scan belongs to different owner — treat as no active scan for this user
    }

    const website = await this.prisma.website.findUnique({ where: { id: websiteId } });
    if (!website) throw new NotFoundException('Website not found');
    const origin = website.normalizedUrl;

    const scan = await this.scans.createScan(
      {
        websiteId,
        url: origin,
        origin,
        extensionVersion: 'full-check',
      },
      userId,
    );

    if (type === 'FULL') {
      const meta = (scan.metadata as Record<string, unknown> | null) ?? {};
      await this.prisma.scan.update({
        where: { id: scan.id },
        data: { metadata: { ...meta, deferCompletion: true } as object },
      });
    }

    if (type === 'SEO') {
      this.seoJob.start(website.domain);
      // Merge, don't replace — a bare { completedAt } wipes ownerId/targetUrl
      // and makes the scan unreadable (ownership check 404s).
      const meta = (scan.metadata as Record<string, unknown> | null) ?? {};
      await this.prisma.scan.update({
        where: { id: scan.id },
        data: {
          status: 'COMPLETED',
          metadata: { ...meta, completedAt: new Date().toISOString() } as object,
        },
      });
      return { runId: scan.id, status: 'COMPLETED' };
    }

    await this.progress.init(scan.id, type === 'FULL' ? 'full' : 'consent');
    this.queue.enqueueAnalysis(scan.id);

    if (type === 'FULL') {
      void this.runTrustAndSeo(scan.id, website.id, website.domain);
    }
    return { runId: scan.id, status: 'PENDING' };
  }

  private async runTrustAndSeo(scanId: string, websiteId: string, hostname: string) {
    // Trust (independent of the browser) — update trust_signals stage.
    await this.progress.start(scanId, 'trust_signals', 'full');
    try {
      await this.legitimacy.analyze(websiteId, scanId, hostname);
      await this.progress.complete(scanId, 'trust_signals', 'full', { detail: 'Trust checked', severity: 'ok' });
    } catch (err) {
      await this.progress.fail(scanId, 'trust_signals', 'full', 'Trust check failed');
    }

    // SEO (independent) — map job stages into the full progress.
    await this.progress.start(scanId, 'robots_sitemap', 'full');
    const job = await this.seoJob.start(hostname);
    for (let i = 0; i < 120; i++) {
      const st = this.seoJob.getState(hostname);
      const robots = st.stages.find((s) => s.key === 'robots_sitemap');
      const analyze = st.stages.find((s) => s.key === 'analyze_pages');
      if (robots?.status === 'done') {
        await this.progress.complete(scanId, 'robots_sitemap', 'full', { detail: robots.detail, severity: robots.severity ?? 'ok' });
        await this.progress.complete(scanId, 'discover_pages', 'full', { detail: `${st.total} pages`, severity: 'ok' });
        await this.progress.start(scanId, 'analyze_pages', 'full');
      }
      if (analyze?.counts) {
        await this.progress.counts(scanId, 'analyze_pages', 'full', analyze.counts.done, analyze.counts.total);
      }
      if (st.status === 'done' || st.status === 'error') {
        await this.progress.complete(scanId, 'analyze_pages', 'full', { detail: `${st.analyzed} pages`, severity: st.failed > 0 ? 'warn' : 'ok' });
        await this.progress.complete(scanId, 'onpage_checks', 'full', { detail: 'Checked', severity: 'ok' });
        await this.progress.complete(scanId, 'score', 'full', { detail: 'Scored', severity: 'ok' });
        break;
      }
      await new Promise((r) => setTimeout(r, 1000));
    }

    await this.progress.complete(scanId, 'compare', 'full', { detail: 'Compared', severity: 'ok' });
    await this.progress.finish(scanId, 'full');
    const fresh = await this.prisma.scan.findUnique({
      where: { id: scanId },
      select: { metadata: true },
    });
    const meta = (fresh?.metadata as Record<string, unknown> | null) ?? {};
    await this.prisma.scan.update({
      where: { id: scanId },
      data: {
        status: 'COMPLETED',
        metadata: { ...meta, completedAt: new Date().toISOString() } as object,
      },
    });
    this.logger.log(`Full check ${scanId} completed`);
  }
}