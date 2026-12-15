import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';

export interface JurisdictionProfileInput {
  websiteId: string;
  name: string;
  regions: string[];
  regulatoryRegimes: string[];
  ruleVersion?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class JurisdictionProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByWebsiteId(websiteId: string) {
    return this.prisma.jurisdictionProfile.findMany({
      where: { websiteId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findActiveByWebsiteId(websiteId: string) {
    const profiles = await this.prisma.jurisdictionProfile.findMany({
      where: { websiteId },
      orderBy: { updatedAt: 'desc' },
    });
    return profiles[0] ?? null;
  }

  async create(input: JurisdictionProfileInput) {
    return this.prisma.jurisdictionProfile.create({
      data: {
        websiteId: input.websiteId,
        name: input.name,
        regions: input.regions,
        regulatoryRegimes: input.regulatoryRegimes,
        ruleVersion: input.ruleVersion,
        metadata: input.metadata as any,
      },
    });
  }

  async update(id: string, input: Partial<JurisdictionProfileInput>) {
    return this.prisma.jurisdictionProfile.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.regions !== undefined ? { regions: input.regions } : {}),
        ...(input.regulatoryRegimes !== undefined
          ? { regulatoryRegimes: input.regulatoryRegimes }
          : {}),
        ...(input.ruleVersion !== undefined
          ? { ruleVersion: input.ruleVersion }
          : {}),
        ...(input.metadata !== undefined
          ? { metadata: input.metadata as any }
          : {}),
      },
    });
  }

  async upsertByWebsiteId(input: JurisdictionProfileInput) {
    const existing = await this.prisma.jurisdictionProfile.findFirst({
      where: { websiteId: input.websiteId },
      orderBy: { updatedAt: 'desc' },
    });

    if (existing) {
      return this.prisma.jurisdictionProfile.update({
        where: { id: existing.id },
        data: {
          name: input.name,
          regions: input.regions,
          regulatoryRegimes: input.regulatoryRegimes,
          ruleVersion: input.ruleVersion,
          metadata: input.metadata as any,
        },
      });
    }

    return this.prisma.jurisdictionProfile.create({
      data: {
        websiteId: input.websiteId,
        name: input.name,
        regions: input.regions,
        regulatoryRegimes: input.regulatoryRegimes,
        ruleVersion: input.ruleVersion,
        metadata: input.metadata as any,
      },
    });
  }

  async deleteByWebsiteId(websiteId: string): Promise<void> {
    await this.prisma.jurisdictionProfile.deleteMany({ where: { websiteId } });
  }
}
