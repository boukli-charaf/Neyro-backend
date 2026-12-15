import { Module } from '@nestjs/common';
import { BusinessLegitimacyService } from './services/business-legitimacy.service';
import { TrustController } from './trust.controller';
import { ScansModule } from 'src/modules/scans/scans.module';

@Module({
  imports: [ScansModule],
  controllers: [TrustController],
  providers: [BusinessLegitimacyService],
  exports: [BusinessLegitimacyService],
})
export class TrustModule {}