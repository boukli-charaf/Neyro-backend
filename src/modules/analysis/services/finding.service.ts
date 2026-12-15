import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';

export type FindingSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';

export interface FindingInput {
  type: string;
  severity: FindingSeverity;
  title: string;
  description: string;
  detectedAt: Date;
  relatedTrackerId?: string;
  relatedCookieId?: string;
  relatedEventId?: string;
}

@Injectable()
export class FindingService {
  private readonly logger = new Logger(FindingService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createForScan(scanId: string, findings: FindingInput[]): Promise<void> {
    if (findings.length === 0) return;
    await this.prisma.finding.createMany({
      data: findings.map((f) => ({
        scanId,
        type: f.type,
        severity: f.severity,
        title: f.title,
        description: f.description,
        detectedAt: f.detectedAt,
        relatedTrackerId: f.relatedTrackerId,
        relatedCookieId: f.relatedCookieId,
        relatedEventId: f.relatedEventId,
      })),
    });
  }

  async findByScan(scanId: string) {
    return this.prisma.finding.findMany({
      where: { scanId },
      orderBy: { detectedAt: 'asc' },
    });
  }
}
