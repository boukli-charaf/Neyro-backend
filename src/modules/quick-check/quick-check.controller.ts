import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Ip,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { QuickCheckService } from './services/quick-check.service';

@Controller({ path: 'extension', version: '1' })
export class QuickCheckController {
  constructor(private readonly service: QuickCheckService) {}

  private key(userId: string | undefined, ip: string): string {
    return userId ? `user:${userId}` : `ip:${ip}`;
  }

  @Post('quick-check')
  async quickCheck(
    @CurrentUser('id') userId: string | undefined,
    @Ip() ip: string,
    @Body() body: { url?: string },
  ) {
    if (!body?.url) {
      throw new HttpException('url is required', HttpStatus.BAD_REQUEST);
    }
    return this.service.run(body.url, this.key(userId, ip), userId);
  }

  @Get('scans/:scanId/summary')
  async summary(
    @CurrentUser('id') userId: string | undefined,
    @Ip() ip: string,
    @Param('scanId') scanId: string,
  ) {
    return this.service.summary(scanId, this.key(userId, ip));
  }
}