import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';

export interface PrivacyClaimInput {
  scanId: string;
  sourceUrl: string;
  textExcerpt: string;
  topic: string;
  confidence: number;
  extractionMethod: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class PrivacyClaimRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByScanId(scanId: string) {
    return this.prisma.privacyClaim.findMany({
      where: { scanId },
      orderBy: { discoveredAt: 'desc' },
    });
  }

  async findByScanIdAndTopic(scanId: string, topic: string) {
    return this.prisma.privacyClaim.findMany({
      where: { scanId, topic },
      orderBy: { discoveredAt: 'desc' },
    });
  }

  async create(input: PrivacyClaimInput) {
    return this.prisma.privacyClaim.create({
      data: {
        scanId: input.scanId,
        sourceUrl: input.sourceUrl,
        textExcerpt: input.textExcerpt,
        topic: input.topic,
        confidence: input.confidence,
        extractionMethod: input.extractionMethod,
        metadata: input.metadata as any,
      },
    });
  }

  async deleteByScanId(scanId: string): Promise<void> {
    await this.prisma.privacyClaim.deleteMany({ where: { scanId } });
  }
}
