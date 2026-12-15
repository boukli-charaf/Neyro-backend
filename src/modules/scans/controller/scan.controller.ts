import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CompleteScanDto } from '../dto/complete-scan.dto';
import { CreateScanDto } from '../dto/create-scan.dto';
import { EventBatchDto } from '../events/dto/event-batch.dto';
import { ScanService } from '../services/scan.service';
import { ScanReadService } from '../services/scan-read.service';
import { ScanAnalysisService } from 'src/modules/analysis/services/scan-analysis.service';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';

@Controller({ path: '/extension/scans', version: '1' })
export class ScanController {
  constructor(
    private readonly scanService: ScanService,
    private readonly readService: ScanReadService,
    private readonly analysis: ScanAnalysisService,
  ) {}

  @Post()
  async create(
    @Body() dto: CreateScanDto,
    @CurrentUser('id') userId: string | null,
  ) {
    const scan = await this.scanService.createScan(dto, userId);
    return {
      scan: {
        id: scan.id,
        websiteId: scan.websiteId,
        status: scan.status,
        createdAt: scan.createdAt.toISOString(),
      },
    };
  }

  @Post(':scanId/events')
  async ingest(
    @Param('scanId', ParseUUIDPipe) scanId: string,
    @Body() dto: EventBatchDto,
    @CurrentUser('id') userId: string | null,
  ) {
    const result = await this.scanService.ingestEvents(scanId, userId, dto);
    return result;
  }

  @Get(':scanId/status')
  async status(
    @Param('scanId', ParseUUIDPipe) scanId: string,
    @CurrentUser('id') userId: string | null,
  ) {
    return this.scanService.getStatus(scanId, userId);
  }

  @Post(':scanId/complete')
  async complete(
    @Param('scanId', ParseUUIDPipe) scanId: string,
    @Body() dto: CompleteScanDto,
    @CurrentUser('id') userId: string | null,
  ) {
    const scan = await this.scanService.completeScan(scanId, userId, dto);
    await this.analysis.analyze(scan.id);
    const finalized = await this.scanService.getOwnedScanOrThrow(
      scan.id,
      userId,
    );
    return { scan: { id: finalized.id, status: finalized.status } };
  }

  @Get(':scanId/overview')
  async overview(
    @Param('scanId', ParseUUIDPipe) scanId: string,
    @CurrentUser('id') userId: string | null,
  ) {
    return this.readService.getOverview(scanId, userId);
  }

  @Get(':scanId/timeline')
  async timeline(
    @Param('scanId', ParseUUIDPipe) scanId: string,
    @CurrentUser('id') userId: string | null,
  ) {
    return this.readService.getTimeline(scanId, userId);
  }

  @Get(':scanId/debug')
  async debug(
    @Param('scanId', ParseUUIDPipe) scanId: string,
    @CurrentUser('id') userId: string | null,
  ) {
    return this.readService.getDebug(scanId, userId);
  }
}
