import { forwardRef, Module } from '@nestjs/common';
import { ScanController } from './controller/scan.controller';
import { ScanEventRepository } from './events/repositories/scan-events.repository';
import { ScanRepository } from './repositories/scan.repository';
import { ScanService } from './services/scan.service';
import { ScanReadService } from './services/scan-read.service';
import { WebsitesModule } from '../websites/websites.module';
import { AnalysisModule } from '../analysis/analysis.module';

@Module({
  imports: [WebsitesModule, forwardRef(() => AnalysisModule)],
  controllers: [ScanController],
  providers: [
    ScanService,
    ScanRepository,
    ScanEventRepository,
    ScanReadService,
  ],
  exports: [ScanService, ScanRepository, ScanEventRepository, ScanReadService],
})
export class ScansModule {}
