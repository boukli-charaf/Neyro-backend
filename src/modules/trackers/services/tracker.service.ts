import { Injectable, Logger } from '@nestjs/common';
import { TrackerRepository } from '../repositories/tracker.repository';
import { TrackerDto } from '../dto/tracker.dto';
import { TrackerQueryDto } from '../dto/tracker-query.dto';
import { TrackerCategory } from '../tracker.types';

export interface TrackerGroupInput {
  provider: string;
  product: string;
  category: TrackerCategory;
  confidence: number;
  firstSeenAt: Date;
  triggeredAt: Date;
  firstSeenRelativeMs?: number;
  lastSeenRelativeMs?: number;
  requestCount: number;
  consentRelation: 'BEFORE_CONSENT' | 'AFTER_CONSENT' | 'CONSENT_UNKNOWN';
  detectionMethod: string;
  evidence: { hostname?: string; resourceType?: string; initiator?: string };
}

@Injectable()
export class TrackerService {
  private readonly logger = new Logger(TrackerService.name);

  constructor(private readonly repository: TrackerRepository) {}

  async persistMany(
    scanId: string,
    groups: TrackerGroupInput[],
  ): Promise<void> {
    for (const group of groups) {
      try {
        const trackerId = await this.repository.upsertTracker(
          group.provider,
          group.product,
          group.category,
          group.confidence,
        );
        await this.repository.upsertScanTracker(scanId, trackerId, {
          firstSeenAt: group.firstSeenAt,
          triggeredAt: group.triggeredAt,
          firstSeenRelativeMs: group.firstSeenRelativeMs,
          lastSeenRelativeMs: group.lastSeenRelativeMs,
          requestCount: group.requestCount,
          consentRelation: group.consentRelation,
          evidence: group.evidence,
          detectionMethod: group.detectionMethod,
        });
      } catch (err) {
        this.logger.error(
          `Failed to persist tracker ${group.provider}/${group.product}`,
          err as Error,
        );
      }
    }
  }

  async findForScan(scanId: string, query: TrackerQueryDto) {
    const [rows, total] = await Promise.all([
      this.repository.findByScanId(scanId, query.page, query.limit, {
        category: query.category,
        consentRelation: query.consentState,
        provider: query.provider,
      }),
      this.repository.countByScan(scanId, {
        category: query.category,
        consentRelation: query.consentState,
        provider: query.provider,
      }),
    ]);

    return {
      items: rows.map((r) => TrackerDto.fromEntity(r)),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }
}
