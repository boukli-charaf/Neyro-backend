import { Module } from '@nestjs/common';
import { ThirdPartiesController } from './controller/third-parties.controller';
import { ThirdPartyInventoryService } from './services/third-party-inventory.service';
import { ThirdPartyObservationRepository } from './repositories/third-party-observation.repository';
import { PrismaModule } from 'src/shared/prisma/prisma.module';
import { ScansModule } from 'src/modules/scans/scans.module';
import { AnalysisModule } from 'src/modules/analysis/analysis.module';

@Module({
  imports: [PrismaModule, ScansModule, AnalysisModule],
  controllers: [ThirdPartiesController],
  providers: [ThirdPartyInventoryService, ThirdPartyObservationRepository],
  exports: [ThirdPartyInventoryService, ThirdPartyObservationRepository],
})
export class ThirdPartiesModule {}
