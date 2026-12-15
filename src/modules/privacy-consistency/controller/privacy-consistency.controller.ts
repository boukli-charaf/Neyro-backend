import { Controller, Get, Param } from '@nestjs/common';
import { PrivacyConsistencyService } from '../services/privacy-consistency.service';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { NotFoundDomainException } from 'src/shared/exceptions/domain.exceptions';

@Controller({ path: 'privacy-consistency', version: '1' })
export class PrivacyConsistencyController {
  constructor(
    private readonly service: PrivacyConsistencyService,
    private readonly scans: ScanRepository,
  ) {}

  @Get(':scanId')
  @RequireAuth()
  async analyze(
    @CurrentUser('id') userId: string | null,
    @Param('scanId') scanId: string,
  ) {
    const scan = await this.scans.findByIdAndOwner(scanId, userId);
    if (!scan) {
      throw new NotFoundDomainException('Scan', scanId);
    }

    await this.service.analyzeScan(scanId);
    return this.service.getPrivacyConsistency(scanId);
  }
}
