import { Controller, Get, Param, Post, Body, Query } from '@nestjs/common';
import { ParseUUIDPipe } from '@nestjs/common';
import { DashboardService } from '../services/dashboard.service';
import { DashboardQueryDto } from '../dto/dashboard-query.dto';
import { StartScanDto } from '../dto/start-scan.dto';
import { ResolveWebsiteDto } from '../../websites/dto/resolve-website.dto';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';

@Controller({ path: 'dashboard', version: '1' })
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Post('scans')
  @RequireAuth()
  startScan(@Body() dto: StartScanDto, @CurrentUser('id') userId: string) {
    return this.service.startScan(dto, userId);
  }

  @Post('websites')
  @RequireAuth()
  addWebsite(
    @Body() dto: ResolveWebsiteDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.service.addWebsite(dto.url, userId);
  }

  @Get('websites')
  @RequireAuth()
  listWebsites(@CurrentUser('id') userId: string) {
    return this.service.listWebsites(userId);
  }

  @Get('websites/:hostname')
  @RequireAuth()
  getWebsite(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
  ) {
    return this.service.getWebsiteDashboard(hostname, userId);
  }

  @Get('websites/:hostname/scans')
  @RequireAuth()
  listScans(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
    @Query() query: DashboardQueryDto,
  ) {
    return this.service.listScans(hostname, userId, query.page, query.limit);
  }

  @Get('websites/:hostname/health')
  @RequireAuth()
  getHealth(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
  ) {
    return this.service.getSiteHealth(hostname, userId);
  }

  @Get('websites/:hostname/trust')
  @RequireAuth()
  getTrust(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
  ) {
    return this.service.getTrust(hostname, userId);
  }

  @Get('scans/:scanId')
  @RequireAuth()
  getScan(
    @CurrentUser('id') userId: string,
    @Param('scanId', ParseUUIDPipe) scanId: string,
  ) {
    return this.service.getScanDetail(scanId, userId);
  }

  @Get('scans/:scanId/progress')
  @RequireAuth()
  getScanProgress(
    @CurrentUser('id') userId: string,
    @Param('scanId', ParseUUIDPipe) scanId: string,
  ) {
    return this.service.getScanProgress(scanId, userId);
  }

  @Get('subscription')
  getSubscription() {
    return this.service.getSubscription();
  }

  @Get('quota')
  @RequireAuth()
  getQuota(@CurrentUser('id') userId: string) {
    return this.service.getQuota(userId);
  }

  @Post('scans/:scanId/claim')
  @RequireAuth()
  claimScan(
    @CurrentUser('id') userId: string,
    @Param('scanId', ParseUUIDPipe) scanId: string,
  ) {
    return this.service.claimScan(scanId, userId);
  }
}
