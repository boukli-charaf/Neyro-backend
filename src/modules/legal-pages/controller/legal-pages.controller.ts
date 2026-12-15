import { Controller, Get, Param } from '@nestjs/common';
import { LegalPageDiscoveryService } from '../services/legal-page-discovery.service';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { NotFoundDomainException } from 'src/shared/exceptions/domain.exceptions';

@Controller({ path: 'legal-pages', version: '1' })
export class LegalPagesController {
  constructor(
    private readonly discovery: LegalPageDiscoveryService,
    private readonly scans: ScanRepository,
  ) {}

  @Get(':scanId')
  @RequireAuth()
  async findByScan(
    @CurrentUser('id') userId: string | null,
    @Param('scanId') scanId: string,
  ) {
    const scan = await this.scans.findByIdAndOwner(scanId, userId);
    if (!scan) {
      throw new NotFoundDomainException('Scan', scanId);
    }

    await this.discovery.discoverFromScan(scanId);
    return this.discovery.findByScanId(scanId);
  }
}
