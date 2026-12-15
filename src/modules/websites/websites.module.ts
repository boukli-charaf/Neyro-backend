import { Module } from '@nestjs/common';
import { WebsitesController } from './controller/websites.controller';
import { WebsiteService } from './services/website.service';
import { WebsiteRepository } from './repositories/website.repository';

@Module({
  providers: [WebsiteRepository, WebsiteService],
  controllers: [WebsitesController],
  exports: [WebsiteService, WebsiteRepository],
})
export class WebsitesModule {}
