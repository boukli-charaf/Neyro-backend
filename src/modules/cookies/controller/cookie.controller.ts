import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { CookieQueryDto } from '../dto/cookie-query.dto';
import { CookieDto } from '../dto/cookie.dto';
import { CookieService } from '../services/cookie.service';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { NotFoundDomainException } from 'src/shared/exceptions/domain.exceptions';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';

@Controller('extension/scans/:scanId/cookies')
export class CookieController {
  constructor(
    private readonly cookieService: CookieService,
    private readonly scanRepository: ScanRepository,
  ) {}

  @Get()
  @RequireAuth()
  async findAll(
    @Param('scanId', ParseUUIDPipe) scanId: string,
    @Query() query: CookieQueryDto,
    @CurrentUser('id') userId: string,
  ) {
    const scan = await this.scanRepository.findByIdAndOwner(scanId, userId);
    if (!scan) {
      throw new NotFoundDomainException('Scan', scanId);
    }

    const [items, total] = await Promise.all([
      this.cookieService.findByScanId(scanId, query.page, query.limit, query),
      this.cookieService.countByScan(scanId, query),
    ]);

    return {
      items: items.map((c) => CookieDto.fromEntity(c)),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }
}
