import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { LegalPageType } from '@prisma/client';

export interface LegalPageInput {
  scanId: string;
  pageType: LegalPageType;
  discoveredUrl: string;
  discoverySource: string;
  confidence: number;
  pageTitle?: string;
  httpStatus?: number;
  finalUrl?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class LegalPageRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByScanId(scanId: string) {
    return this.prisma.legalPage.findMany({
      where: { scanId },
      orderBy: { discoveredAt: 'desc' },
    });
  }

  async findByScanIdAndType(scanId: string, pageType: LegalPageType) {
    return this.prisma.legalPage.findFirst({
      where: { scanId, pageType },
      orderBy: { discoveredAt: 'desc' },
    });
  }

  async create(input: LegalPageInput) {
    return this.prisma.legalPage.create({
      data: {
        scanId: input.scanId,
        pageType: input.pageType,
        discoveredUrl: input.discoveredUrl,
        discoverySource: input.discoverySource,
        confidence: input.confidence,
        pageTitle: input.pageTitle,
        httpStatus: input.httpStatus,
        finalUrl: input.finalUrl,
        metadata: input.metadata as any,
      },
    });
  }

  async deleteByScanId(scanId: string): Promise<void> {
    await this.prisma.legalPage.deleteMany({ where: { scanId } });
  }
}
