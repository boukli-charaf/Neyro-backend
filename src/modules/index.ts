import { WebsitesModule } from './websites/websites.module';
import { CookiesModule } from './cookies/cookies.module';
import { ScansModule } from './scans/scans.module';
import { AnalysisModule } from './analysis/analysis.module';
import { TrackersModule } from './trackers/trackers.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { AuthModule } from './auth/auth.module';
import { SeoModule } from './seo/seo.module';
import { SeoIntelligenceModule } from './seo-intelligence/seo-intelligence.module';
import { LegalPagesModule } from './legal-pages/legal-pages.module';
import { FormsModule } from './forms/forms.module';
import { ThirdPartiesModule } from './third-parties/third-parties.module';
import { PrivacyConsistencyModule } from './privacy-consistency/privacy-consistency.module';
import { ComplianceModule } from './compliance/compliance.module';
import { TrustModule } from './trust/trust.module';
import { MonitoringModule } from './monitoring/monitoring.module';
import { QuickCheckModule } from './quick-check/quick-check.module';

export const AppModules = [
  WebsitesModule,
  CookiesModule,
  ScansModule,
  AnalysisModule,
  TrackersModule,
  DashboardModule,
  AuthModule,
  SeoModule,
  SeoIntelligenceModule,
  LegalPagesModule,
  FormsModule,
  ThirdPartiesModule,
  PrivacyConsistencyModule,
  ComplianceModule,
  TrustModule,
  MonitoringModule,
  QuickCheckModule,
];
