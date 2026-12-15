import { Injectable } from '@nestjs/common';
import { Website } from '@prisma/client';
import { PrismaService } from 'src/shared/prisma/prisma.service';

@Injectable()
export class WebsiteRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Website | null> {
    return this.prisma.website.findUnique({ where: { id } });
  }

  async findByDomain(domain: string): Promise<Website | null> {
    return this.prisma.website.findUnique({ where: { domain } });
  }

  async findOrCreate(domain: string, normalizedUrl: string): Promise<Website> {
    const existing = await this.findByDomain(domain);
    if (existing) return existing;

    return this.prisma.website.upsert({
      where: { domain },
      update: {},
      create: { domain, normalizedUrl },
    });
  }

  /** Resolve a website for a specific user, persisting the owner association
   *  on first creation. Existing websites adopt the owner if not yet claimed. */
  async findOrCreateWithOwner(
    domain: string,
    normalizedUrl: string,
    ownerId: string,
  ): Promise<Website> {
    const existing = await this.findByDomain(domain);
    if (existing) {
      if (!existing.ownerId) {
        return this.prisma.website.update({
          where: { id: existing.id },
          data: { ownerId },
        });
      }
      return existing;
    }

    return this.prisma.website.create({
      data: { domain, normalizedUrl, ownerId },
    });
  }
}
