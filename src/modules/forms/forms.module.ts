import { Module } from '@nestjs/common';
import { FormsController } from './controller/forms.controller';
import { FormAnalysisService } from './services/form-analysis.service';
import { FormObservationRepository } from './repositories/form-observation.repository';
import { PrismaModule } from 'src/shared/prisma/prisma.module';
import { ScansModule } from 'src/modules/scans/scans.module';

@Module({
  imports: [PrismaModule, ScansModule],
  controllers: [FormsController],
  providers: [FormAnalysisService, FormObservationRepository],
  exports: [FormAnalysisService, FormObservationRepository],
})
export class FormsModule {}
