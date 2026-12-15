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
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { JwtAuthGuard } from 'src/shared/guards/jwt-auth.guard';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { KeywordSuggestionService } from './services/keyword-suggestion.service';

@Controller({ path: 'websites', version: '1' })
@RequireAuth()
export class KeywordSuggestionController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly service: KeywordSuggestionService,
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

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post(':hostname/seo/pages/keyword-suggestion')
  async suggest(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
    @Body() body: { url?: string },
  ) {
    if (!body?.url) throw new HttpException('url is required', HttpStatus.BAD_REQUEST);
    const website = await this.resolveOwned(hostname, userId);

    const page = await this.prisma.seoPage.findFirst({
      where: { websiteId: website.id, url: body.url },
    });
    if (!page) {
      throw new NotFoundException('Page not analyzed yet — run an SEO scan first');
    }

    const result = await this.service.suggestOnDemand(
      website.id,
      {
        pageUrl: page.url,
        title: page.title,
        h1: page.h1,
        metaDescription: page.description,
        lang: null,
      },
      userId,
    );

    switch (result.status) {
      case 'ok':
        return { status: 'ok', suggestion: result.suggestion, source: result.source };
      case 'cooldown':
        throw new HttpException('Please wait a few minutes before re-suggesting', HttpStatus.TOO_MANY_REQUESTS);
      case 'quota':
        throw new HttpException('Daily suggestion limit reached', HttpStatus.TOO_MANY_REQUESTS);
      case 'no_data':
      default: {
        // Never surface an error — fall back to the page title as the keyword.
        const kw = (page.title || page.h1 || 'your product').split(/[|–—]/)[0].trim().slice(0, 60);
        return {
          status: 'ok',
          source: 'fallback',
          suggestion: {
            pageUrl: page.url,
            currentTitle: page.title,
            primary: { keyword: kw, reason: `Based on this page's topic (“${kw}”).` },
            alternatives: [],
            suggestedTitle: page.title.slice(0, 60),
            suggestedMetaDescription: page.description.slice(0, 155),
            source: 'fallback',
            generatedAt: new Date().toISOString(),
          },
        };
      }
    }
  }
}