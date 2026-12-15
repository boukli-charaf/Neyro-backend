import {
  Controller,
  Post,
  Param,
  Body,
  UseGuards,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { CheckRunService } from './services/check-run.service';

@Controller({ path: 'dashboard', version: '1' })
@RequireAuth()
export class ChecksController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly service: CheckRunService,
  ) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('websites/:id/checks')
  async start(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() body: { type?: string },
  ) {
    const website = await this.prisma.website.findUnique({ where: { id } });
    if (!website) throw new NotFoundException('Website not found');
    if (website.ownerId !== userId) throw new ForbiddenException();
    const type = (body?.type ?? 'FULL').toUpperCase();
    if (!['FULL', 'TRACKING', 'TRUST', 'SEO'].includes(type)) {
      throw new NotFoundException('Invalid check type');
    }
    return this.service.start(id, type as 'FULL' | 'TRACKING' | 'TRUST' | 'SEO', userId);
  }
}