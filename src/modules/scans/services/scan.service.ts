import { Injectable, Logger } from '@nestjs/common';

import { Scan } from '@prisma/client';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { ScanRepository } from '../repositories/scan.repository';
import { ScanEventRepository } from '../events/repositories/scan-events.repository';
import { WebsiteRepository } from 'src/modules/websites/repositories/website.repository';
import {
  NotFoundDomainException,
  QuotaExceededException,
  ScanStateConflictException,
} from 'src/shared/exceptions/domain.exceptions';
import {
  ScanStatus,
  TERMINAL_SCAN_STATUSES,
  FREE_SCANS_PER_WEBSITE,
  SIGNUP_BONUS_SCANS,
} from '../utils/scan.constants';
import { CreateScanDto } from '../dto/create-scan.dto';
import { EventBatchDto } from '../events/dto/event-batch.dto';
import { CompleteScanDto } from '../dto/complete-scan.dto';

@Injectable()
export class ScanService {
  private readonly logger = new Logger(ScanService.name);

  constructor(
    private readonly scans: ScanRepository,
    private readonly events: ScanEventRepository,
    private readonly websites: WebsiteRepository,
    private readonly prisma: PrismaService,
  ) {}

  async createScan(dto: CreateScanDto, ownerId: string | null): Promise<Scan> {
    const website = await this.websites.findById(dto.websiteId);
    if (!website) {
      throw new NotFoundDomainException('Website', dto.websiteId);
    }

    const hasActiveSubscription = ownerId
      ? await this.hasActiveSubscription(ownerId)
      : false;
    if (!hasActiveSubscription) {
      const scanCount = await this.scans.countByWebsite(website.id);
      const freeAllowance = ownerId
        ? await this.getFreeScanAllowance(ownerId)
        : FREE_SCANS_PER_WEBSITE;
      if (scanCount >= freeAllowance) {
        throw new QuotaExceededException(
          `You've used your ${freeAllowance} free scans for ${website.domain}. Upgrade to a paid plan or sign in to the dashboard to scan it again.`,
        );
      }
    }

    return this.scans.create(website.id, {
      targetUrl: dto.url,
      origin: dto.origin,
      extensionVersion: dto.extensionVersion,
      ownerId,
      browser: dto.browser,
    });
  }

  private async hasActiveSubscription(userId: string): Promise<boolean> {
    const subscription = await this.prisma.subscriptionPlan.findUnique({
      where: { userId },
    });
    if (!subscription) return false;
    return subscription.isActive;
  }

  private async getFreeScanAllowance(userId: string): Promise<number> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { createdAt: true },
    });
    if (!user) return FREE_SCANS_PER_WEBSITE;
    const isNewUser =
      Date.now() - user.createdAt.getTime() < 7 * 24 * 60 * 60 * 1000;
    return isNewUser
      ? FREE_SCANS_PER_WEBSITE + SIGNUP_BONUS_SCANS
      : FREE_SCANS_PER_WEBSITE;
  }

  async getOwnedScanOrThrow(
    scanId: string,
    ownerId: string | null,
  ): Promise<Scan> {
    const scan = await this.scans.findByIdAndOwner(scanId, ownerId);
    if (!scan) {
      throw new NotFoundDomainException('Scan', scanId);
    }
    return scan;
  }

  async ingestEvents(
    scanId: string,
    ownerId: string | null,
    batch: EventBatchDto,
  ): Promise<{ accepted: number; duplicates: number }> {
    const scan = await this.getOwnedScanOrThrow(scanId, ownerId);
    const status = scan.status as ScanStatus;

    if (TERMINAL_SCAN_STATUSES.includes(status)) {
      throw new ScanStateConflictException(
        `Cannot ingest events for scan in terminal state '${status}'`,
      );
    }

    if (status === ScanStatus.PENDING) {
      await this.scans.updateStatus(scanId, ScanStatus.RUNNING);
    }

    const inserted = await this.events.insertBatchIdempotent(
      scanId,
      batch.events,
    );
    const duplicates = batch.events.length - inserted;

    await this.scans.incrementCounters(scanId, { received: inserted });

    return { accepted: inserted, duplicates };
  }

  async completeScan(
    scanId: string,
    ownerId: string | null,
    dto: CompleteScanDto,
  ): Promise<Scan> {
    const scan = await this.getOwnedScanOrThrow(scanId, ownerId);
    const status = scan.status as ScanStatus;

    if (TERMINAL_SCAN_STATUSES.includes(status)) {
      return scan; // idempotent — already finalized
    }

    return this.scans.updateStatus(scanId, ScanStatus.PROCESSING, {
      clientCompletedAt: new Date(dto.clientCompletedAt),
    });
  }

  async getStatus(scanId: string, ownerId: string | null) {
    const scan = await this.getOwnedScanOrThrow(scanId, ownerId);
    const metadata = this.scans.metadataOf(scan);
    const lastError = metadata.errors.length
      ? metadata.errors[metadata.errors.length - 1]
      : undefined;

    return {
      scanId: scan.id,
      status: scan.status as ScanStatus,
      progress: {
        eventsReceived: metadata.eventsReceived,
        eventsProcessed: metadata.eventsProcessed,
      },
      error: lastError
        ? { code: lastError.code, message: lastError.message }
        : undefined,
    };
  }
}
