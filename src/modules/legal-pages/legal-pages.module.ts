import { Module } from '@nestjs/common';
import { LegalPagesController } from './controller/legal-pages.controller';
import { LegalPageDiscoveryService } from './services/legal-page-discovery.service';
import { LegalPageRepository } from './repositories/legal-page.repository';
import { PrismaModule } from 'src/shared/prisma/prisma.module';
import { ScansModule } from 'src/modules/scans/scans.module';
import { WebsitesModule } from 'src/modules/websites/websites.module';

@Module({
  imports: [PrismaModule, ScansModule, WebsitesModule],
  controllers: [LegalPagesController],
  providers: [LegalPageDiscoveryService, LegalPageRepository],
  exports: [LegalPageDiscoveryService, LegalPageRepository],
})
export class LegalPagesModule {}
