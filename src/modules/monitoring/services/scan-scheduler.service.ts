import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { ScanService } from 'src/modules/scans/services/scan.service';
import { ScanQueueService } from 'src/modules/browser-scanner/infrastructure/playwright/services/scan-queue.service';

const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVE_STATES = ['PENDING', 'RUNNING', 'PROCESSING'];

/**
 * Runs scheduled scans for websites with a frequency set. Reuses the existing
 * queue (no new analysis system). Guarded against duplicate runs.
 */
@Injectable()
export class ScanSchedulerService {
  private readonly logger = new Logger(ScanSchedulerService.name);
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly scans: ScanService,
    private readonly queue: ScanQueueService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const websites = await this.prisma.website.findMany({
        where: {
          ownerId: { not: null },
          scanFrequency: { in: ['DAILY', 'WEEKLY'] },
        },
      });
      for (const website of websites) {
        await this.maybeScan(website);
      }
    } catch (err) {
      this.logger.error(`Scheduler tick failed: ${(err as Error).message}`);
    } finally {
      this.running = false;
    }
  }

  private async maybeScan(website: {
    id: string;
    domain: string;
    normalizedUrl: string;
    ownerId: string | null;
    scanFrequency: string;
  }): Promise<void> {
    if (!website.ownerId) return;

    // Plan limits: free = weekly only; paid = daily + weekly.
    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { userId: website.ownerId },
    });
    const intervalMs =
      website.scanFrequency === 'DAILY'
        ? plan?.isActive
          ? DAY_MS
          : 7 * DAY_MS // free plan downgrades daily → weekly
        : 7 * DAY_MS;

    const latest = await this.prisma.scan.findFirst({
      where: { websiteId: website.id },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true, status: true },
    });

    if (latest && ACTIVE_STATES.includes(latest.status)) return; // already running
    if (latest && Date.now() - latest.createdAt.getTime() < intervalMs) return;

    const scan = await this.scans.createScan(
      {
        websiteId: website.id,
        url: website.normalizedUrl,
        origin: website.normalizedUrl,
        extensionVersion: 'scheduler',
      },
      website.ownerId,
    );
    this.queue.enqueueAnalysis(scan.id);
    this.logger.log(
      `Scheduled ${website.scanFrequency} scan enqueued for ${website.domain}`,
    );
  }
}