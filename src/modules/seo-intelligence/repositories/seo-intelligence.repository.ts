import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';

@Injectable()
export class SeoIntelligenceRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findWebsiteByDomain(domain: string) {
    return this.prisma.website.findFirst({
      where: {
        OR: [{ domain }, { normalizedUrl: { equals: `https://${domain}` } }],
      },
    });
  }

  async findTrackedKeywords(websiteId: string) {
    return this.prisma.trackedKeyword.findMany({
      where: { websiteId, status: 'ACTIVE' },
      include: {
        rankingSnapshots: { orderBy: { checkedAt: 'desc' }, take: 10 },
      },
    });
  }

  async findRankingSnapshots(trackedKeywordId: string, limit = 100) {
    return this.prisma.keywordRankingSnapshot.findMany({
      where: { trackedKeywordId },
      orderBy: { checkedAt: 'desc' },
      take: limit,
    });
  }

  async findSerpSnapshots(websiteId: string, limit = 100) {
    return this.prisma.serpSnapshot.findMany({
      where: { websiteId },
      include: { organicResults: true, features: true },
      orderBy: { searchedAt: 'desc' },
      take: limit,
    });
  }

  async findGscConnection(websiteId: string) {
    return this.prisma.searchConsoleConnection.findFirst({
      where: { websiteId, status: 'CONNECTED' },
    });
  }

  async findGscMetrics(connectionId: string, limit = 10000) {
    return this.prisma.searchConsoleMetric.findMany({
      where: { connectionId },
      orderBy: { date: 'desc' },
      take: limit,
    });
  }

  async findKeywordIdeas(websiteId: string, limit = 100) {
    return this.prisma.keywordIdea.findMany({
      where: { websiteId },
      orderBy: { retrievedAt: 'desc' },
      take: limit,
    });
  }

  async findSearchQuestions(websiteId: string, limit = 100) {
    return this.prisma.searchQuestion.findMany({
      where: { websiteId },
      orderBy: { retrievedAt: 'desc' },
      take: limit,
    });
  }

  async findBacklinks(websiteId: string, limit = 1000) {
    return this.prisma.backlink.findMany({
      where: { websiteId },
      orderBy: { retrievedAt: 'desc' },
      take: limit,
    });
  }

  async findReferringDomains(websiteId: string) {
    return this.prisma.referringDomain.findMany({
      where: { websiteId },
      orderBy: { backlinkCount: 'desc' },
    });
  }
}
