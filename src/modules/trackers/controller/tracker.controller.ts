import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { TrackerService } from '../services/tracker.service';
import { TrackerQueryDto } from '../dto/tracker-query.dto';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { NotFoundDomainException } from 'src/shared/exceptions/domain.exceptions';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';

@Controller('extension/scans/:scanId/trackers')
export class TrackerController {
  constructor(
    private readonly trackerService: TrackerService,
    private readonly scanRepository: ScanRepository,
  ) {}

  @Get()
  @RequireAuth()
  async findAll(
    @Param('scanId', ParseUUIDPipe) scanId: string,
    @Query() query: TrackerQueryDto,
    @CurrentUser('id') userId: string,
  ) {
    const scan = await this.scanRepository.findByIdAndOwner(scanId, userId);
    if (!scan) {
      throw new NotFoundDomainException('Scan', scanId);
    }
    return this.trackerService.findForScan(scanId, query);
  }
}
