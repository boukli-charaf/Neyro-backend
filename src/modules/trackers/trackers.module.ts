import { forwardRef, Module } from '@nestjs/common';
import { TrackerService } from './services/tracker.service';
import { TrackerController } from './controller/tracker.controller';
import { TrackerRepository } from './repositories/tracker.repository';
import { ScansModule } from '../scans/scans.module';

@Module({
  imports: [forwardRef(() => ScansModule)],
  controllers: [TrackerController],
  providers: [TrackerService, TrackerRepository],
  exports: [TrackerService],
})
export class TrackersModule {}
