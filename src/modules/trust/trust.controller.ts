import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ParseUUIDPipe } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { ScanService } from 'src/modules/scans/services/scan.service';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';

@Controller({ path: 'trust', version: '1' })
export class TrustController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scans: ScanService,
  ) {}

  /** Trust signals (policies, phone, address, business email, HTTPS) for a scan. */
  @Get(':scanId')
  @RequireAuth()
  async getTrust(
    @CurrentUser('id') userId: string,
    @Param('scanId', ParseUUIDPipe) scanId: string,
  ) {
    await this.scans.getOwnedScanOrThrow(scanId, userId);
    const signals = await this.prisma.businessSignal.findMany({
      where: { scanId },
      orderBy: [{ type: 'asc' }],
    });
    return {
      scanId,
      signals: signals.map((s) => ({
        type: s.type,
        status: s.status,
        url: s.url,
        evidence: s.evidence,
      })),
    };
  }
}