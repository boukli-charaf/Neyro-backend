import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';

export interface PrivacyConsistencyFindingInput {
  scanId: string;
  claimTopic: string;
  runtimeProviders: string[];
  status: string;
  severity: string;
  title: string;
  description: string;
  recommendation?: string;
  evidence?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class PrivacyConsistencyFindingRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByScanId(scanId: string) {
    return this.prisma.privacyConsistencyFinding.findMany({
      where: { scanId },
      orderBy: { discoveredAt: 'desc' },
    });
  }

  async create(input: PrivacyConsistencyFindingInput) {
    return this.prisma.privacyConsistencyFinding.create({
      data: {
        scanId: input.scanId,
        claimTopic: input.claimTopic,
        runtimeProviders: input.runtimeProviders,
        status: input.status,
        severity: input.severity,
        title: input.title,
        description: input.description,
        recommendation: input.recommendation,
        evidence: input.evidence as any,
        metadata: input.metadata as any,
      },
    });
  }

  async deleteByScanId(scanId: string): Promise<void> {
    await this.prisma.privacyConsistencyFinding.deleteMany({
      where: { scanId },
    });
  }
}
