// src/modules/scans/scan-event.repository.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { ExtensionScanEventDto } from '../dto/event-batch.dto';

@Injectable()
export class ScanEventRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Idempotent bulk insert keyed by (scanId, clientEventId).
   * skipDuplicates relies on the @@unique([scanId, clientEventId]) constraint.
   * Returns the count of newly inserted rows.
   */
  async insertBatchIdempotent(
    scanId: string,
    events: ExtensionScanEventDto[],
  ): Promise<number> {
    if (!events.length) return 0;

    const result = await this.prisma.scanEvent.createMany({
      data: events.map((e) => ({
        scanId,
        clientEventId: e.clientEventId,
        type: e.type,
        occurredAt: new Date(e.timestamp),
        relativeTimeMs: e.relativeTimeMs ?? 0,
        metadata: e.data as any,
      })),
      skipDuplicates: true,
    });

    return result.count;
  }

  async findUnprocessed(scanId: string) {
    return this.prisma.scanEvent.findMany({
      where: { scanId },
      orderBy: { occurredAt: 'asc' },
    });
  }

  async countByScan(scanId: string): Promise<number> {
    return this.prisma.scanEvent.count({ where: { scanId } });
  }
}
