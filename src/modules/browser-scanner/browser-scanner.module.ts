import { forwardRef, Module } from '@nestjs/common';
import { PlaywrightBrowserScanner } from './infrastructure/playwright/observers/playwright-browser-observer';
import { BrowserManagerService } from './infrastructure/playwright/services/browser-manager.service';
import {
  ScanQueueService,
  AnalysisPipelineService,
} from './infrastructure/playwright/services/scan-queue.service';
import { TargetValidatorService } from './infrastructure/playwright/services/target-validator.service';
import { BROWSER_SCANNER } from './interfaces/browser-scanner.interface';
import { ScansModule } from '../scans/scans.module';
import { AnalysisModule } from '../analysis/analysis.module';
import { TrustModule } from '../trust/trust.module';
import { MonitoringModule } from '../monitoring/monitoring.module';
import { ProgressModule } from '../progress/progress.module';
import { BrowserScanPipelineService } from './infrastructure/playwright/services/browser-scan-pipeline.service';

@Module({
  imports: [
    forwardRef(() => ScansModule),
    AnalysisModule,
    TrustModule,
    forwardRef(() => MonitoringModule),
    ProgressModule,
  ],
  providers: [
    BrowserManagerService,
    TargetValidatorService,
    { provide: BROWSER_SCANNER, useClass: PlaywrightBrowserScanner },
    ScanQueueService,
    BrowserScanPipelineService,
    {
      provide: AnalysisPipelineService,
      useExisting: BrowserScanPipelineService,
    },
  ],
  exports: [
    BrowserManagerService,
    BROWSER_SCANNER,
    ScanQueueService,
    BrowserScanPipelineService,
    AnalysisPipelineService,
  ],
})
export class BrowserScannerModule {}
