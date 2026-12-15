import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { TrackerCategory } from '../tracker.types';

export interface TrackerEvidence {
  hostname?: string;
  resourceType?: string;
  initiator?: string;
}

export interface ScanTrackerUpsert {
  firstSeenAt: Date;
  triggeredAt: Date;
  firstSeenRelativeMs?: number;
  lastSeenRelativeMs?: number;
  requestCount: number;
  consentRelation: 'BEFORE_CONSENT' | 'AFTER_CONSENT' | 'CONSENT_UNKNOWN';
  evidence: TrackerEvidence;
  detectionMethod: string;
}

export interface TrackerFilter {
  category?: TrackerCategory;
  consentRelation?: string;
  provider?: string;
}

@Injectable()
export class TrackerRepository {
  constructor(private readonly prisma: PrismaService) {}

  static trackerId(
    provider: string,
    product: string,
    category: string,
  ): string {
    return createHash('sha256')
      .update(`${provider.toLowerCase()}|${product.toLowerCase()}|${category}`)
      .digest('hex');
  }

  async upsertTracker(
    provider: string,
    product: string,
    category: string,
    confidence: number,
  ): Promise<string> {
    const id = TrackerRepository.trackerId(provider, product, category);
    await this.prisma.tracker.upsert({
      where: { id },
      update: { confidence },
      create: { id, provider, product, category, confidence },
    });
    return id;
  }

  async upsertScanTracker(
    scanId: string,
    trackerId: string,
    data: ScanTrackerUpsert,
  ): Promise<void> {
    const metadata = {
      firstSeenRelativeMs: data.firstSeenRelativeMs,
      lastSeenRelativeMs: data.lastSeenRelativeMs,
      evidence: data.evidence,
      detectionMethod: data.detectionMethod,
    } as unknown as Prisma.InputJsonValue;

    await this.prisma.scanTracker.upsert({
      where: { scanId_trackerId: { scanId, trackerId } },
      update: {
        firstSeenAt: data.firstSeenAt,
        triggeredAt: data.triggeredAt,
        requestCount: data.requestCount,
        consentRelation: data.consentRelation,
        metadata,
      },
      create: {
        scanId,
        trackerId,
        firstSeenAt: data.firstSeenAt,
        triggeredAt: data.triggeredAt,
        requestCount: data.requestCount,
        consentRelation: data.consentRelation,
        metadata,
      },
    });
  }

  async findByScanId(
    scanId: string,
    page: number,
    limit: number,
    filters: TrackerFilter,
  ) {
    const safePage = page && page > 0 ? page : 1;
    const safeLimit = limit && limit > 0 ? limit : 50;

    const where: Record<string, unknown> = {
      scanId,
      tracker: {
        ...(filters.provider ? { provider: { equals: filters.provider } } : {}),
        ...(filters.category ? { category: filters.category } : {}),
      },
      ...(filters.consentRelation
        ? { consentRelation: filters.consentRelation }
        : {}),
    };

    const rows = await this.prisma.scanTracker.findMany({
      where,
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
      orderBy: [{ requestCount: 'desc' }, { firstSeenAt: 'asc' }],
      include: { tracker: true },
    });

    return rows.map((r) => ({
      id: r.id,
      provider: r.tracker.provider,
      product: r.tracker.product,
      category: r.tracker.category,
      confidence: r.tracker.confidence,
      firstSeenAt: r.firstSeenAt,
      lastSeenAt: r.triggeredAt,
      requestCount: r.requestCount,
      consentRelation: r.consentRelation,
      metadata: r.metadata as Record<string, unknown> | null,
    }));
  }

  async countByScan(scanId: string, filters: TrackerFilter): Promise<number> {
    const where: Record<string, unknown> = {
      scanId,
      tracker: {
        ...(filters.provider ? { provider: { equals: filters.provider } } : {}),
        ...(filters.category ? { category: filters.category } : {}),
      },
      ...(filters.consentRelation
        ? { consentRelation: filters.consentRelation }
        : {}),
    };
    return this.prisma.scanTracker.count({ where });
  }
}
