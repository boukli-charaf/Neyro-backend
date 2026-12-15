import { forwardRef, Module } from '@nestjs/common';
import { CookiesModule } from 'src/modules/cookies/cookies.module';
import { TrackersModule } from 'src/modules/trackers/trackers.module';
import { ScansModule } from 'src/modules/scans/scans.module';
import { ScanAnalysisService } from './services/scan-analysis.service';
import { ConsentService } from './services/consent.service';
import { FindingService } from './services/finding.service';
import { ScoringService } from './services/scoring.service';
import { CompositeScoringService } from './services/composite-scoring.service';
import { EvidenceEvaluationService } from './services/evidence-evaluation.service';
import { LegacyFindingAdapterService } from './services/legacy-finding-adapter.service';
import { TrackerClassifierService } from 'src/modules/trackers/services/tracker-classifier.service';

@Module({
  imports: [
    forwardRef(() => CookiesModule),
    forwardRef(() => TrackersModule),
    forwardRef(() => ScansModule),
  ],
  providers: [
    ScanAnalysisService,
    ConsentService,
    FindingService,
    ScoringService,
    CompositeScoringService,
    EvidenceEvaluationService,
    LegacyFindingAdapterService,
    TrackerClassifierService,
  ],
  exports: [ScanAnalysisService, CompositeScoringService, EvidenceEvaluationService, LegacyFindingAdapterService],
})
export class AnalysisModule {}
