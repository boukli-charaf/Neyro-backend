import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import {
  ComplianceDocumentType,
  ComplianceDocumentStatus,
} from '@prisma/client';

export interface ComplianceDocumentInput {
  websiteId: string;
  type: ComplianceDocumentType;
  status: ComplianceDocumentStatus;
  isRecommended?: boolean;
  sourceUrl?: string;
  notes?: string;
  lastReviewedAt?: Date;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class ComplianceDocumentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByWebsiteId(websiteId: string) {
    return this.prisma.complianceDocument.findMany({
      where: { websiteId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findByWebsiteIdAndType(
    websiteId: string,
    type: ComplianceDocumentType,
  ) {
    return this.prisma.complianceDocument.findFirst({
      where: { websiteId, type },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async create(input: ComplianceDocumentInput) {
    return this.prisma.complianceDocument.create({
      data: {
        websiteId: input.websiteId,
        type: input.type,
        status: input.status,
        isRecommended: input.isRecommended ?? false,
        sourceUrl: input.sourceUrl,
        notes: input.notes,
        lastReviewedAt: input.lastReviewedAt,
        metadata: input.metadata as any,
      },
    });
  }

  async update(id: string, input: Partial<ComplianceDocumentInput>) {
    return this.prisma.complianceDocument.update({
      where: { id },
      data: {
        ...(input.status ? { status: input.status } : {}),
        ...(input.isRecommended !== undefined
          ? { isRecommended: input.isRecommended }
          : {}),
        ...(input.sourceUrl !== undefined
          ? { sourceUrl: input.sourceUrl }
          : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        ...(input.lastReviewedAt !== undefined
          ? { lastReviewedAt: input.lastReviewedAt }
          : {}),
        ...(input.metadata !== undefined
          ? { metadata: input.metadata as any }
          : {}),
      },
    });
  }

  async upsertByWebsiteAndType(
    websiteId: string,
    type: ComplianceDocumentType,
    input: Partial<ComplianceDocumentInput>,
  ) {
    const existing = await this.prisma.complianceDocument.findFirst({
      where: { websiteId, type },
    });

    if (existing) {
      return this.prisma.complianceDocument.update({
        where: { id: existing.id },
        data: {
          ...(input.status ? { status: input.status } : {}),
          ...(input.isRecommended !== undefined
            ? { isRecommended: input.isRecommended }
            : {}),
          ...(input.sourceUrl !== undefined
            ? { sourceUrl: input.sourceUrl }
            : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.lastReviewedAt !== undefined
            ? { lastReviewedAt: input.lastReviewedAt }
            : {}),
        },
      });
    }

    return this.prisma.complianceDocument.create({
      data: {
        websiteId,
        type,
        status: input.status ?? ComplianceDocumentStatus.MISSING,
        isRecommended: input.isRecommended ?? false,
        sourceUrl: input.sourceUrl,
        notes: input.notes,
        lastReviewedAt: input.lastReviewedAt,
        metadata: input.metadata as any,
      },
    });
  }

  async deleteByWebsiteId(websiteId: string): Promise<void> {
    await this.prisma.complianceDocument.deleteMany({ where: { websiteId } });
  }
}
