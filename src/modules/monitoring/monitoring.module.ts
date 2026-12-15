import { forwardRef, Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { BrowserScannerModule } from 'src/modules/browser-scanner/browser-scanner.module';
import { ScansModule } from 'src/modules/scans/scans.module';
import { MonitoringController } from './monitoring.controller';
import { FindingStateService } from './services/finding-state.service';
import { SnapshotService } from './services/snapshot.service';
import { NotificationService } from './services/notification.service';
import { MonitoringService } from './services/monitoring.service';
import { ScanSchedulerService } from './services/scan-scheduler.service';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    forwardRef(() => BrowserScannerModule),
    ScansModule,
  ],
  controllers: [MonitoringController],
  providers: [
    FindingStateService,
    SnapshotService,
    NotificationService,
    MonitoringService,
    ScanSchedulerService,
  ],
  exports: [MonitoringService],
})
export class MonitoringModule {}