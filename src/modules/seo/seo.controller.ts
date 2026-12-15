import { Controller, Get, Post, Param, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { SeoService } from './seo.service';
import { SeoAnalysisResult } from './seo.types';
import { SeoScanJobService } from './seo-scan-job.service';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';

@Controller({ path: 'seo', version: '1' })
@RequireAuth()
export class SeoController {
  constructor(
    private readonly seoService: SeoService,
    private readonly job: SeoScanJobService,
  ) {}

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Get(':hostname')
  async analyze(
    @Param('hostname') hostname: string,
    @Query('maxPages') maxPages?: string,
    @Query('refresh') refresh?: string,
  ): Promise<SeoAnalysisResult> {
    // Serve a fresh cached result when available so repeated page loads don't
    // re-run the (expensive, multi-minute) browser crawl. A `refresh=true`
    // query forces a brand-new analysis on demand (e.g. the "Scan" button).
    if (refresh !== 'true') {
      const cached = this.seoService.getCachedResult(hostname);
      if (cached) {
        return cached;
      }
    }
    return this.seoService.analyze(hostname, {
      maxPages: maxPages ? parseInt(maxPages, 10) : undefined,
    });
  }

  /** Kick off a background sitemap-first scan. Returns immediately. */
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post(':hostname/run')
  async run(@Param('hostname') hostname: string) {
    return this.job.start(hostname);
  }

  /** Poll background scan progress. */
  @Get(':hostname/progress')
  progress(@Param('hostname') hostname: string) {
    return this.job.getState(hostname);
  }
}