import { Module } from '@nestjs/common';
import { ScansModule } from '../scans/scans.module';
import { WebsitesModule } from '../websites/websites.module';
import { BrowserScannerModule } from '../browser-scanner/browser-scanner.module';
import { AuthModule } from '../auth/auth.module';
import { ProgressModule } from '../progress/progress.module';
import { DashboardController } from './controller/dashboard.controller';
import { DashboardService } from './services/dashboard.service';

@Module({
  imports: [ScansModule, WebsitesModule, BrowserScannerModule, AuthModule, ProgressModule],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
