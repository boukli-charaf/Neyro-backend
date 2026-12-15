import { Controller, Post, Body } from '@nestjs/common';
import { WebsiteService } from '../services/website.service';
import { ResolveWebsiteDto } from '../dto/resolve-website.dto';

@Controller({ path: '/extension/websites', version: '1' })
export class WebsitesController {
  constructor(private readonly websiteService: WebsiteService) {}

  @Post('resolve')
  resolve(@Body() dto: ResolveWebsiteDto) {
    return this.websiteService.resolve(dto);
  }
}
