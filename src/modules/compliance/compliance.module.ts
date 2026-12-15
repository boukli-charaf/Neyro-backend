import { Module } from '@nestjs/common';
import { ComplianceController } from './controller/compliance.controller';
import { ComplianceDocumentService } from './services/compliance-document.service';
import { JurisdictionProfileService } from './services/jurisdiction-profile.service';
import { DpaReadinessService } from './services/dpa-readiness.service';
import { EnterpriseReadinessService } from './services/enterprise-readiness.service';
import { FullAuditService } from './services/full-audit.service';
import { ComplianceDocumentRepository } from './repositories/compliance-document.repository';
import { JurisdictionProfileRepository } from './repositories/jurisdiction-profile.repository';
import { PrismaModule } from 'src/shared/prisma/prisma.module';
import { ScansModule } from 'src/modules/scans/scans.module';
import { WebsitesModule } from 'src/modules/websites/websites.module';
import { AnalysisModule } from 'src/modules/analysis/analysis.module';
import { LegalPagesModule } from '../legal-pages/legal-pages.module';
import { FormsModule } from '../forms/forms.module';
import { ThirdPartiesModule } from '../third-parties/third-parties.module';
import { PrivacyConsistencyModule } from '../privacy-consistency/privacy-consistency.module';

@Module({
  imports: [
    PrismaModule,
    ScansModule,
    WebsitesModule,
    AnalysisModule,
    LegalPagesModule,
    FormsModule,
    ThirdPartiesModule,
    PrivacyConsistencyModule,
  ],
  controllers: [ComplianceController],
  providers: [
    ComplianceDocumentService,
    JurisdictionProfileService,
    DpaReadinessService,
    EnterpriseReadinessService,
    FullAuditService,
    ComplianceDocumentRepository,
    JurisdictionProfileRepository,
  ],
  exports: [
    ComplianceDocumentService,
    JurisdictionProfileService,
    DpaReadinessService,
    EnterpriseReadinessService,
    FullAuditService,
  ],
})
export class ComplianceModule {}
