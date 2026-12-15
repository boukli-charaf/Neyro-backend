import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { SeoIntelligenceService } from './services/seo-intelligence.service';
import { JwtAuthGuard } from 'src/shared/guards/jwt-auth.guard';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';

@Controller()
@RequireAuth()
export class SeoIntelligenceController {
  private readonly logger = new Logger(SeoIntelligenceController.name);

  constructor(
    private readonly seoIntelligenceService: SeoIntelligenceService,
  ) {}

  /**
   * Resolves a website by its domain (hostname) instead of a UUID.
   * Matches the convention used by the compliance and dashboard controllers.
   * Tries the exact domain first, then the www./non-www variant as a fallback.
   */
  private async resolveWebsite(hostname: string, userId: string) {
    const normalized = hostname.trim().toLowerCase().replace(/\/+$/, '');
    if (!normalized) {
      throw new NotFoundException('Website not found');
    }

    const candidates = [normalized];
    if (normalized.startsWith('www.')) {
      candidates.push(normalized.slice(4));
    } else {
      candidates.push(`www.${normalized}`);
    }

    for (const domain of candidates) {
      const website = await this.seoIntelligenceService[
        'prisma'
      ].website.findUnique({ where: { domain } });
      if (website) {
        if (website.ownerId !== userId) {
          throw new ForbiddenException();
        }
        return website;
      }
    }

    throw new NotFoundException(`Website '${hostname}' not found`);
  }

  @Get('websites/:hostname/seo/overview')
  @UseGuards(JwtAuthGuard)
  async getSeoOverview(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const prisma = this.seoIntelligenceService['prisma'];

    const snapshot = await prisma.seoExternalData.findFirst({
      where: { websiteId: website.id, sourceType: 'SEO_SNAPSHOT' },
      orderBy: { retrievedAt: 'desc' },
    });

    const keywordSuggestions = await prisma.seoExternalData.findMany({
      where: { websiteId: website.id, sourceType: 'KEYWORD_SUGGESTION' },
      orderBy: { retrievedAt: 'desc' },
      take: 200,
    });

    const sitemapRow = await prisma.seoExternalData.findFirst({
      where: { websiteId: website.id, sourceType: 'SEO_SITEMAP' },
      orderBy: { retrievedAt: 'desc' },
    });
    const sitemap = (sitemapRow?.normalizedData as any) ?? null;

    const pageCount = await prisma.seoPage.count({ where: { websiteId: website.id } });

    return {
      available: Boolean(snapshot),
      lastScannedAt: snapshot?.retrievedAt?.toISOString() ?? null,
      snapshot: snapshot?.normalizedData ?? null,
      sitemap,
      pageCount,
      keywordSuggestions: keywordSuggestions.map((k) => ({
        pageUrl: k.pageUrl,
        keyword: k.query ?? undefined,
        data: k.normalizedData,
      })),
    };
  }

  @Get('websites/:hostname/seo/keyword-suggestions/pages')
  @UseGuards(JwtAuthGuard)
  async getStoredKeywordSuggestions(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const prisma = this.seoIntelligenceService['prisma'];
    const rows = await prisma.seoExternalData.findMany({
      where: { websiteId: website.id, sourceType: 'KEYWORD_SUGGESTION' },
      orderBy: { retrievedAt: 'desc' },
      take: 500,
    });
    return rows.map((r) => ({
      pageUrl: r.pageUrl,
      keyword: r.query ?? undefined,
      suggestion: r.normalizedData,
    }));
  }

  @Get('websites/:hostname/seo/pages')
  @UseGuards(JwtAuthGuard)
  async seoPages(
    @Param('hostname') hostname: string,
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('q') q?: string,
    @Query('sort') sort?: string,
    @Query('dir') dir?: string,
    @Query('status') status?: string,
    @Query('issues') issues?: string,
    @Query('hasKeyword') hasKeyword?: string,
    @Query('source') source?: string,
  ) {
    const website = await this.resolveWebsite(hostname, userId);
    const prisma = this.seoIntelligenceService['prisma'];
    const pageNum = Math.max(1, parseInt(page ?? '1', 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(limit ?? '25', 10) || 25));

    const where: any = { websiteId: website.id };
    if (q) {
      where.OR = [
        { url: { contains: q, mode: 'insensitive' } },
        { title: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (status) where.status = Number(status);
    if (source && source !== 'orphan') where.source = source;

    let rows = await prisma.seoPage.findMany({
      where,
      take: 2000,
    });

    const keywordRows = await prisma.seoExternalData.findMany({
      where: { websiteId: website.id, sourceType: 'KEYWORD_SUGGESTION' },
      select: { pageUrl: true },
    });
    const withKeyword = new Set(keywordRows.map((k) => k.pageUrl));

    if (hasKeyword === 'yes') rows = rows.filter((r) => withKeyword.has(r.url));
    else if (hasKeyword === 'no') rows = rows.filter((r) => !withKeyword.has(r.url));

    if (issues) {
      rows = rows.filter((r) => {
        const list = (r.issues as any[]) ?? [];
        const types = new Set(list.map((i) => i.type));
        switch (issues) {
          case 'missing_title':
            return r.titleLength === 0;
          case 'missing_meta':
            return !r.descriptionMatch;
          case 'missing_h1':
            return r.h1Count === 0;
          case 'too_long':
            return r.titleLength > 60;
          case 'duplicate':
            return false;
          default:
            return true;
        }
      });
    }

    if (source === 'orphan') {
      // Orphans = sitemap pages with no internal links pointing to them.
      rows = rows.filter((r) => r.source === 'SITEMAP');
    }

    const sortField = sort ?? 'path';
    const dirFactor = dir === 'desc' ? -1 : 1;
    rows.sort((a: any, b: any) => {
      const av = a[sortField] ?? '';
      const bv = b[sortField] ?? '';
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dirFactor;
      return String(av).localeCompare(String(bv)) * dirFactor;
    });

    const total = rows.length;
    const start = (pageNum - 1) * pageSize;
    const items = rows.slice(start, start + pageSize);

    return {
      items,
      total,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  @Get('websites/:hostname/seo/keywords')
  @UseGuards(JwtAuthGuard)
  async listTrackedKeywords(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const keywords = await this.seoIntelligenceService[
      'prisma'
    ].trackedKeyword.findMany({
      where: { websiteId: website.id, status: 'ACTIVE' },
      include: {
        rankingSnapshots: { orderBy: { checkedAt: 'desc' }, take: 1 },
      },
    });
    return keywords.map((tk) => ({
      id: tk.id,
      keyword: tk.keyword,
      searchEngine: tk.searchEngine,
      location: tk.location,
      language: tk.language,
      device: tk.device,
      targetUrl: tk.targetUrl,
      lastCheckedAt: tk.lastCheckedAt,
      currentPosition: tk.rankingSnapshots[0]?.position ?? null,
      currentRankingUrl: tk.rankingSnapshots[0]?.rankingUrl ?? null,
      currentFound: tk.rankingSnapshots[0]?.found ?? false,
    }));
  }

  @Post('websites/:hostname/seo/keywords')
  @UseGuards(JwtAuthGuard)
  async trackKeyword(
    @Param('hostname') hostname: string, @CurrentUser('id') userId: string,
    @Body()
    body: {
      keyword: string;
      searchEngine?: string;
      location?: string;
      language?: string;
      device?: string;
      targetUrl?: string;
    },
  ) {
    const website = await this.resolveWebsite(hostname, userId);
    const targetDomain = website.domain.replace(/^www\./, '');
    const result = await this.seoIntelligenceService.trackKeyword(
      website.id,
      body,
      targetDomain,
    );
    return result;
  }

  @Get('websites/:hostname/seo/rankings')
  @UseGuards(JwtAuthGuard)
  async getRankingHistory(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const snapshots = await this.seoIntelligenceService[
      'prisma'
    ].keywordRankingSnapshot.findMany({
      where: { trackedKeyword: { websiteId: website.id } },
      include: { trackedKeyword: true },
      orderBy: { checkedAt: 'desc' },
      take: 500,
    });

    const changes = this.seoIntelligenceService[
      'rankingAnalyzer'
    ].computeAllChanges(
      snapshots.map((s) => ({
        keyword: s.trackedKeyword.keyword,
        position: s.position ?? undefined,
        rankingUrl: s.rankingUrl ?? undefined,
        found: s.found,
        checkedAt: s.checkedAt,
      })),
    );

    return snapshots.map((s) => ({
      id: s.id,
      keyword: s.trackedKeyword.keyword,
      checkedAt: s.checkedAt,
      position: s.position,
      rankingUrl: s.rankingUrl,
      found: s.found,
      changeType: changes.get(s.trackedKeyword.keyword)?.type ?? 'UNCHANGED',
    }));
  }

  @Post('websites/:hostname/seo/serp/search')
  @UseGuards(JwtAuthGuard)
  async searchSerp(
    @Param('hostname') hostname: string, @CurrentUser('id') userId: string,
    @Body()
    body: {
      keyword: string;
      searchEngine?: string;
      location?: string;
      language?: string;
      device?: string;
    },
  ) {
    const website = await this.resolveWebsite(hostname, userId);
    const targetDomain = website.domain.replace(/^www\./, '');
    const result = await this.seoIntelligenceService.searchSerp(
      website.id,
      body,
      targetDomain,
    );
    return result;
  }

  @Get('websites/:hostname/seo/keyword-ideas')
  @UseGuards(JwtAuthGuard)
  async getKeywordIdeas(
    @Param('hostname') hostname: string, @CurrentUser('id') userId: string,
    @Query('seed') seed?: string,
    @Query('location') location?: string,
    @Query('language') language?: string,
  ) {
    const website = await this.resolveWebsite(hostname, userId);
    const result = await this.seoIntelligenceService.generateKeywordIdeas(
      website.id,
      {
        seedKeywords: seed ? [seed] : undefined,
        location: location ?? 'United States',
        language: language ?? 'en',
        limit: 50,
      },
    );
    return result;
  }

  @Post('websites/:hostname/seo/keywords/discover')
  @UseGuards(JwtAuthGuard)
  async discoverKeywords(
    @Param('hostname') hostname: string, @CurrentUser('id') userId: string,
    @Body()
    body: { seedKeywords?: string[]; location?: string; language?: string },
  ) {
    const website = await this.resolveWebsite(hostname, userId);
    const result = await this.seoIntelligenceService.generateKeywordIdeas(
      website.id,
      {
        seedKeywords: body.seedKeywords,
        location: body.location ?? 'United States',
        language: body.language ?? 'en',
        limit: 100,
      },
    );
    return result;
  }

  @Get('websites/:hostname/seo/keyword-suggestions')
  @UseGuards(JwtAuthGuard)
  async keywordSuggestions(
    @Param('hostname') hostname: string, @CurrentUser('id') userId: string,
    @Query('seed') seed?: string,
    @Query('location') location?: string,
    @Query('language') language?: string,
    @Query('limit') limit?: string,
    @Query('minLevel')
    minLevel?:
      | 'TOO_GENERAL'
      | 'GENERAL'
      | 'MODERATE'
      | 'SPECIFIC'
      | 'VERY_SPECIFIC',
  ) {
    const website = await this.resolveWebsite(hostname, userId);
    const seedKeywords = seed ? [seed] : [];
    const result = await this.seoIntelligenceService.keywordSuggestions(
      website.id,
      {
        seedKeywords,
        location,
        language,
        limit: limit ? parseInt(limit, 10) : undefined,
        minLevel: minLevel ?? 'MODERATE',
      },
    );
    return result;
  }

  @Get('websites/:hostname/seo/questions')
  @UseGuards(JwtAuthGuard)
  async getQuestions(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const questions = await this.seoIntelligenceService[
      'prisma'
    ].searchQuestion.findMany({
      where: { websiteId: website.id },
      orderBy: { retrievedAt: 'desc' },
      take: 50,
    });
    return questions;
  }

  @Get('websites/:hostname/seo/backlinks')
  @UseGuards(JwtAuthGuard)
  async getBacklinks(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const backlinks = await this.seoIntelligenceService[
      'prisma'
    ].backlink.findMany({
      where: { websiteId: website.id },
      orderBy: { retrievedAt: 'desc' },
      take: 100,
    });
    const referringDomains = await this.seoIntelligenceService[
      'prisma'
    ].referringDomain.findMany({
      where: { websiteId: website.id },
      orderBy: { backlinkCount: 'desc' },
      take: 50,
    });
    return {
      backlinks,
      referringDomains,
      totalBacklinks: backlinks.length,
      totalReferringDomains: referringDomains.length,
    };
  }

  @Post('websites/:hostname/seo/backlinks/fetch')
  @UseGuards(JwtAuthGuard)
  async fetchBacklinks(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const result = await this.seoIntelligenceService.fetchBacklinks(
      website.id,
      website.domain.replace(/^www\./, ''),
    );
    return result;
  }

  @Post('websites/:hostname/seo/backlinks/discover')
  @UseGuards(JwtAuthGuard)
  async discoverBacklinks(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const result = await this.seoIntelligenceService.fetchBacklinks(
      website.id,
      website.domain.replace(/^www\./, ''),
    );
    return {
      ...result,
      discoveryMethod: 'SEARCH_RESULT',
      coverageNote:
        'Backlinks discovered via public web search. Coverage is partial and unverified.',
    };
  }

  @Get('websites/:hostname/seo/intelligence')
  @UseGuards(JwtAuthGuard)
  async getUnifiedIntelligence(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const report =
      await this.seoIntelligenceService.generateUnifiedIntelligence(website.id);
    return report;
  }

  @Post('websites/:hostname/search-console/connect')
  @UseGuards(JwtAuthGuard)
  async connectSearchConsole(
    @Param('hostname') hostname: string, @CurrentUser('id') userId: string,
    @Body() body: { code: string },
  ) {
    await this.resolveWebsite(hostname, userId);
    const token = await this.seoIntelligenceService[
      'gscProvider'
    ].exchangeCodeForToken(body.code);
    const properties = await this.seoIntelligenceService[
      'gscProvider'
    ].getProperties(token.access_token);
    return { success: true, token, properties };
  }

  @Get('websites/:hostname/search-console/properties')
  @UseGuards(JwtAuthGuard)
  async listProperties(
    @Param('hostname') hostname: string, @CurrentUser('id') userId: string,
    @Query('accessToken') accessToken: string,
  ) {
    await this.resolveWebsite(hostname, userId);
    const properties =
      await this.seoIntelligenceService['gscProvider'].getProperties(
        accessToken,
      );
    return properties;
  }

  @Post('websites/:hostname/search-console/select-property')
  @UseGuards(JwtAuthGuard)
  async selectProperty(
    @Param('hostname') hostname: string, @CurrentUser('id') userId: string,
    @Body()
    body: {
      property: string;
      propertyType: string;
      accessToken: string;
      encryptedAccessToken: string;
      encryptedRefreshToken?: string;
      tokenExpiresAt?: string;
    },
  ) {
    const website = await this.resolveWebsite(hostname, userId);
    const connection = await this.seoIntelligenceService[
      'prisma'
    ].searchConsoleConnection.upsert({
      where: {
        websiteId_property: { websiteId: website.id, property: body.property },
      },
      create: {
        websiteId: website.id,
        property: body.property,
        propertyType: body.propertyType === 'DOMAIN' ? 'DOMAIN' : 'URL_PREFIX',
        googleAccountIdentifier: 'user',
        status: 'CONNECTED',
        connectedAt: new Date(),
        encryptedAccessToken: body.encryptedAccessToken,
        encryptedRefreshToken: body.encryptedRefreshToken ?? null,
        tokenExpiresAt: body.tokenExpiresAt
          ? new Date(body.tokenExpiresAt)
          : null,
      },
      update: {
        property: body.property,
        propertyType: body.propertyType === 'DOMAIN' ? 'DOMAIN' : 'URL_PREFIX',
        status: 'CONNECTED',
        connectedAt: new Date(),
        encryptedAccessToken: body.encryptedAccessToken,
        encryptedRefreshToken: body.encryptedRefreshToken ?? null,
        tokenExpiresAt: body.tokenExpiresAt
          ? new Date(body.tokenExpiresAt)
          : null,
      },
    });
    return connection;
  }

  @Delete('websites/:hostname/search-console/disconnect')
  @UseGuards(JwtAuthGuard)
  async disconnectSearchConsole(
    @Param('hostname') hostname: string, @CurrentUser('id') userId: string,
    @Query('property') property: string,
  ) {
    const website = await this.resolveWebsite(hostname, userId);
    await this.seoIntelligenceService[
      'prisma'
    ].searchConsoleConnection.updateMany({
      where: { websiteId: website.id, property },
      data: {
        status: 'NOT_CONNECTED',
        encryptedAccessToken: null,
        encryptedRefreshToken: null,
      },
    });
    return { success: true };
  }

  @Get('websites/:hostname/search-console/performance')
  @UseGuards(JwtAuthGuard)
  async getPerformance(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const connection = await this.seoIntelligenceService[
      'prisma'
    ].searchConsoleConnection.findFirst({
      where: { websiteId: website.id, status: 'CONNECTED' },
    });
    if (!connection)
      return { error: 'Search Console not connected', hasGscData: false };

    const metrics = await this.seoIntelligenceService[
      'prisma'
    ].searchConsoleMetric.findMany({
      where: { websiteId: website.id, connectionId: connection.id },
      orderBy: { date: 'desc' },
      take: 10000,
    });

    const totalClicks = metrics.reduce((s, m) => s + m.clicks, 0);
    const totalImpressions = metrics.reduce((s, m) => s + m.impressions, 0);
    const avgCtr = totalImpressions > 0 ? totalClicks / totalImpressions : 0;
    const avgPosition =
      metrics.length > 0
        ? metrics.reduce((s, m) => s + m.position, 0) / metrics.length
        : 0;

    return {
      connection: {
        property: connection.property,
        lastSyncAt: connection.lastSyncAt,
      },
      metrics: {
        totalClicks,
        totalImpressions,
        avgCtr,
        avgPosition,
        rowCount: metrics.length,
      },
    };
  }

  @Get('websites/:hostname/search-console/queries')
  @UseGuards(JwtAuthGuard)
  async getQueries(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const connection = await this.seoIntelligenceService[
      'prisma'
    ].searchConsoleConnection.findFirst({
      where: { websiteId: website.id, status: 'CONNECTED' },
    });
    if (!connection) return { error: 'Search Console not connected' };

    const metrics = await this.seoIntelligenceService[
      'prisma'
    ].searchConsoleMetric.findMany({
      where: {
        websiteId: website.id,
        connectionId: connection.id,
        query: { not: null },
      },
      select: {
        query: true,
        clicks: true,
        impressions: true,
        ctr: true,
        position: true,
      },
      orderBy: { impressions: 'desc' },
      take: 100,
    });
    return metrics;
  }

  @Get('websites/:hostname/search-console/pages')
  @UseGuards(JwtAuthGuard)
  async getPages(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const connection = await this.seoIntelligenceService[
      'prisma'
    ].searchConsoleConnection.findFirst({
      where: { websiteId: website.id, status: 'CONNECTED' },
    });
    if (!connection) return { error: 'Search Console not connected' };

    const metrics = await this.seoIntelligenceService[
      'prisma'
    ].searchConsoleMetric.findMany({
      where: {
        websiteId: website.id,
        connectionId: connection.id,
        page: { not: null },
      },
      select: {
        page: true,
        clicks: true,
        impressions: true,
        ctr: true,
        position: true,
      },
      orderBy: { impressions: 'desc' },
      take: 100,
    });
    return metrics;
  }

  @Post('websites/:hostname/search-console/sync')
  @UseGuards(JwtAuthGuard)
  async syncSearchConsole(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const connection = await this.seoIntelligenceService[
      'prisma'
    ].searchConsoleConnection.findFirst({
      where: { websiteId: website.id, status: 'CONNECTED' },
    });
    if (!connection) return { error: 'Search Console not connected' };

    const result = await this.seoIntelligenceService.syncSearchConsole(
      connection.id,
    );
    return result;
  }

  @Get('websites/:hostname/digital-pr')
  @UseGuards(JwtAuthGuard)
  async getDigitalPr(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const result = await this.seoIntelligenceService.getDigitalPrMentions(
      website.id,
    );
    return result;
  }

  @Post('websites/:hostname/digital-pr/record')
  @UseGuards(JwtAuthGuard)
  async recordDigitalPrMention(
    @Param('hostname') hostname: string, @CurrentUser('id') userId: string,
    @Body() body: any,
  ) {
    const website = await this.resolveWebsite(hostname, userId);
    const mention = await this.seoIntelligenceService.recordDigitalPrMention(
      website.id,
      body,
    );
    return mention;
  }

  @Post('websites/:hostname/seo/digital-pr/discover')
  @UseGuards(JwtAuthGuard)
  async discoverDigitalPr(@Param('hostname') hostname: string, @CurrentUser('id') userId: string) {
    const website = await this.resolveWebsite(hostname, userId);
    const domain = website.domain.replace(/^www\./, '');
    const brandName = domain.replace(/\.[a-z]{2,}$/i, '').replace(/^www\./, '');
    const result = await this.seoIntelligenceService.discoverDigitalPrSignals(
      website.id,
      {
        brandName,
        domain,
        language: 'en',
        maxQueries: 10,
      },
    );
    return {
      ...result,
      coverageNote:
        'Mentions discovered via public web search. Coverage is partial and unverified.',
    };
  }
}
