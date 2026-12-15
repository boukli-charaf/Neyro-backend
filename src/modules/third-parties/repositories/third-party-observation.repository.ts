import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';

export interface ThirdPartyObservationInput {
  scanId: string;
  provider: string;
  category: string;
  sourceUrl: string;
  pageUrl: string;
  requestDomain?: string;
  embedType?: string;
  observedBeforeConsent?: boolean;
  observedAfterConsent?: boolean;
  consentRelation?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class ThirdPartyObservationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByScanId(scanId: string) {
    return this.prisma.thirdPartyObservation.findMany({
      where: { scanId },
      orderBy: { discoveredAt: 'desc' },
    });
  }

  async findByScanIdAndCategory(scanId: string, category: string) {
    return this.prisma.thirdPartyObservation.findMany({
      where: { scanId, category },
      orderBy: { discoveredAt: 'desc' },
    });
  }

  async create(input: ThirdPartyObservationInput) {
    return this.prisma.thirdPartyObservation.create({
      data: {
        scanId: input.scanId,
        provider: input.provider,
        category: input.category,
        sourceUrl: input.sourceUrl,
        pageUrl: input.pageUrl,
        requestDomain: input.requestDomain,
        embedType: input.embedType,
        observedBeforeConsent: input.observedBeforeConsent ?? false,
        observedAfterConsent: input.observedAfterConsent ?? false,
        consentRelation: input.consentRelation,
        metadata: input.metadata as any,
      },
    });
  }

  async deleteByScanId(scanId: string): Promise<void> {
    await this.prisma.thirdPartyObservation.deleteMany({ where: { scanId } });
  }
}
