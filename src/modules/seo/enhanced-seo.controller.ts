import {
  Controller,
  Post,
  Param,
  Body,
  UseGuards,
  HttpException,
  HttpStatus,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { JwtAuthGuard } from 'src/shared/guards/jwt-auth.guard';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { EnhancedKeywordSuggestionService } from './services/enhanced-keyword-suggestion.service';
import { EnhancedSeoInput, PageType, EnhancedSeoOutput } from './enhanced-seo.types';
import { assertPublicUrl } from 'src/shared/utils/ssrf-guard';

@Controller({ path: 'websites', version: '1' })
@RequireAuth()
export class EnhancedSeoController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly service: EnhancedKeywordSuggestionService,
  ) {}

  private async resolveOwned(hostname: string, userId: string) {
    const normalized = hostname.trim().toLowerCase().replace(/\/+$/, '');
    const candidates = [normalized];
    if (normalized.startsWith('www.')) candidates.push(normalized.slice(4));
    else candidates.push(`www.${normalized}`);
    for (const domain of candidates) {
      const website = await this.prisma.website.findUnique({ where: { domain } });
      if (website) {
        if (website.ownerId !== userId) throw new ForbiddenException();
        return website;
      }
    }
    throw new NotFoundException(`Website '${hostname}' not found`);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post(':hostname/seo/pages/enhanced-suggestion')
  async suggestEnhanced(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
    @Body() body: {
      url: string;
      pageType?: PageType;
      brand?: string;
      lang?: string;
      country?: string;
    },
  ): Promise<{ status: 'ok'; result: EnhancedSeoOutput; source: 'openrouter' | 'fallback' } | { status: 'cooldown' | 'quota' | 'no_data' }> {
    if (!body?.url) throw new BadRequestException('url is required');
    const website = await this.resolveOwned(hostname, userId);

    const page = await this.prisma.seoPage.findFirst({
      where: { websiteId: website.id, url: body.url },
    });
    if (!page) {
      throw new NotFoundException('Page not analyzed yet — run an SEO scan first');
    }

    const input: EnhancedSeoInput = {
      pageUrl: page.url,
      title: page.title,
      h1: page.h1,
      metaDescription: page.description,
      bodyExcerpt: '',
      schemaType: null,
      ogType: null,
      lang: body.lang ?? null,
      country: body.country ?? null,
      userOverridePageType: body.pageType,
      userOverrideBrand: body.brand,
      userOverrideLang: body.lang,
      userOverrideCountry: body.country,
    };

    try {
      const bodyExcerpt = await this.fetchPageExcerpt(page.url);
      input.bodyExcerpt = bodyExcerpt;
    } catch {
      // ignore, will use empty excerpt
    }

    const result = await this.service.suggestEnhanced(website.id, input, userId, 20);

    switch (result.status) {
      case 'ok':
        return { status: 'ok', result: result.result, source: result.source };
      case 'cooldown':
        throw new HttpException('Please wait a few minutes before re-suggesting', HttpStatus.TOO_MANY_REQUESTS);
      case 'quota':
        throw new HttpException('Daily suggestion limit reached', HttpStatus.TOO_MANY_REQUESTS);
      case 'no_data':
      default:
        throw new HttpException('Could not generate suggestions — insufficient keyword data', HttpStatus.UNPROCESSABLE_ENTITY);
    }
  }

  private async fetchPageExcerpt(pageUrl: string): Promise<string> {
    try {
      await assertPublicUrl(pageUrl);
    } catch {
      return '';
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(pageUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 NeyroBot/1.0' },
      });
      const html = await res.text();
      const text = html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return text.slice(0, 3000);
    } catch {
      return '';
    } finally {
      clearTimeout(timer);
    }
  }
}