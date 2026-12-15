import { Controller, Get, Param, Query } from '@nestjs/common';
import { ThirdPartyInventoryService } from '../services/third-party-inventory.service';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { NotFoundDomainException } from 'src/shared/exceptions/domain.exceptions';

@Controller({ path: 'third-parties', version: '1' })
export class ThirdPartiesController {
  constructor(
    private readonly inventory: ThirdPartyInventoryService,
    private readonly scans: ScanRepository,
  ) {}

  @Get(':scanId')
  @RequireAuth()
  async findByScan(
    @CurrentUser('id') userId: string | null,
    @Param('scanId') scanId: string,
    @Query('category') category?: string,
  ) {
    const scan = await this.scans.findByIdAndOwner(scanId, userId);
    if (!scan) {
      throw new NotFoundDomainException('Scan', scanId);
    }

    if (category) {
      return this.inventory.getByCategory(scanId, category);
    }
    return this.inventory.getInventory(scanId);
  }
}
