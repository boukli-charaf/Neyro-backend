import { Module } from '@nestjs/common';
import { PrivacyConsistencyController } from './controller/privacy-consistency.controller';
import { PrivacyConsistencyService } from './services/privacy-consistency.service';
import { PrivacyClaimRepository } from './repositories/privacy-claim.repository';
import { PrivacyConsistencyFindingRepository } from './repositories/privacy-consistency-finding.repository';
import { PrismaModule } from 'src/shared/prisma/prisma.module';
import { ScansModule } from 'src/modules/scans/scans.module';
import { WebsitesModule } from 'src/modules/websites/websites.module';
import { TrackersModule } from 'src/modules/trackers/trackers.module';
import { CookiesModule } from 'src/modules/cookies/cookies.module';

@Module({
  imports: [
    PrismaModule,
    ScansModule,
    WebsitesModule,
    TrackersModule,
    CookiesModule,
  ],
  controllers: [PrivacyConsistencyController],
  providers: [
    PrivacyConsistencyService,
    PrivacyClaimRepository,
    PrivacyConsistencyFindingRepository,
  ],
  exports: [
    PrivacyConsistencyService,
    PrivacyClaimRepository,
    PrivacyConsistencyFindingRepository,
  ],
})
export class PrivacyConsistencyModule {}
