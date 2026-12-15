import { Module } from '@nestjs/common';
import { BrowserScannerModule } from 'src/modules/browser-scanner/browser-scanner.module';
import { WebsitesModule } from 'src/modules/websites/websites.module';
import { ScansModule } from 'src/modules/scans/scans.module';
import { TrustModule } from 'src/modules/trust/trust.module';
import { SeoModule } from 'src/modules/seo/seo.module';
import { ProgressModule } from 'src/modules/progress/progress.module';
import { QuickCheckController } from './quick-check.controller';
import { ChecksController } from './checks.controller';
import { QuickCheckService } from './services/quick-check.service';
import { CheckRunService } from './services/check-run.service';

@Module({
  imports: [
    BrowserScannerModule,
    WebsitesModule,
    ScansModule,
    TrustModule,
    SeoModule,
    ProgressModule,
  ],
  controllers: [QuickCheckController, ChecksController],
  providers: [QuickCheckService, CheckRunService],
})
export class QuickCheckModule {}