import { Module } from '@nestjs/common';
import { ScanProgressService } from './services/scan-progress.service';

@Module({
  providers: [ScanProgressService],
  exports: [ScanProgressService],
})
export class ProgressModule {}