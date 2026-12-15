import { Injectable, Logger } from '@nestjs/common';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { ScanAnalysisService } from 'src/modules/analysis/services/scan-analysis.service';
import { LegalPageDiscoveryService } from '../../legal-pages/services/legal-page-discovery.service';
import { FormAnalysisService } from '../../forms/services/form-analysis.service';
import { ThirdPartyInventoryService } from '../../third-parties/services/third-party-inventory.service';
import { PrivacyConsistencyService } from '../../privacy-consistency/services/privacy-consistency.service';
import { ComplianceDocumentService } from './compliance-document.service';

export interface FullAuditResult {
  scanId: string;
  status: string;
  seoHealth: number;
  privacyRuntimeHealth: number;
  complianceReadiness: string;
  modules: {
    consent: { status: string; findings: number };
    seo: { status: string; findings: number };
    legalPages: { status: string; discovered: number };
    privacyConsistency: { status: string; findings: number };
    forms: { status: string; formsFound: number };
    thirdParties: { status: string; servicesFound: number };
    documents: { status: string; readiness: string };
  };
  findings: Array<{
    module: string;
    category: string;
    severity: string;
    title: string;
    description: string;
    recommendation?: string;
    evidence?: Record<string, unknown>;
  }>;
}

@Injectable()
export class FullAuditService {
  private readonly logger = new Logger(FullAuditService.name);

  constructor(
    private readonly scans: ScanRepository,
    private readonly analysis: ScanAnalysisService,
    private readonly legalPageDiscovery: LegalPageDiscoveryService,
    private readonly formAnalysis: FormAnalysisService,
    private readonly thirdPartyInventory: ThirdPartyInventoryService,
    private readonly privacyConsistency: PrivacyConsistencyService,
    private readonly complianceDocuments: ComplianceDocumentService,
  ) {}

  async runFullAudit(scanId: string): Promise<FullAuditResult> {
    const scan = await this.scans.findById(scanId);
    if (!scan) {
      throw new Error('Scan not found');
    }

    const websiteId = scan.websiteId;
    const modules: FullAuditResult['modules'] = {
      consent: { status: 'pending', findings: 0 },
      seo: { status: 'pending', findings: 0 },
      legalPages: { status: 'pending', discovered: 0 },
      privacyConsistency: { status: 'pending', findings: 0 },
      forms: { status: 'pending', formsFound: 0 },
      thirdParties: { status: 'pending', servicesFound: 0 },
      documents: { status: 'pending', readiness: 'UNKNOWN' },
    };

    const allFindings: FullAuditResult['findings'] = [];

    try {
      await this.analysis.analyze(scanId);
      modules.consent.status = 'completed';
    } catch (err) {
      this.logger.warn(`Consent analysis failed: ${(err as Error).message}`);
      modules.consent.status = 'failed';
    }

    try {
      await this.legalPageDiscovery.discoverFromScan(scanId);
      const legalPages = await this.legalPageDiscovery.findByScanId(scanId);
      modules.legalPages.discovered = legalPages.length;
      modules.legalPages.status = 'completed';

      await this.complianceDocuments.syncWithScan(scanId, websiteId);
      modules.documents.status = 'completed';
    } catch (err) {
      this.logger.warn(
        `Legal page discovery failed: ${(err as Error).message}`,
      );
      modules.legalPages.status = 'failed';
    }

    try {
      const forms = await this.formAnalysis.analyzeScan(scanId);
      await this.formAnalysis.persistFormObservations(scanId, forms);
      modules.forms.formsFound = forms.length;
      modules.forms.status = 'completed';
    } catch (err) {
      this.logger.warn(`Form analysis failed: ${(err as Error).message}`);
      modules.forms.status = 'failed';
    }

    try {
      await this.thirdPartyInventory.buildFromScan(scanId);
      const inventory = await this.thirdPartyInventory.getInventory(scanId);
      modules.thirdParties.servicesFound = inventory.length;
      modules.thirdParties.status = 'completed';
    } catch (err) {
      this.logger.warn(
        `Third-party inventory failed: ${(err as Error).message}`,
      );
      modules.thirdParties.status = 'failed';
    }

    try {
      await this.privacyConsistency.analyzeScan(scanId);
      const consistency =
        await this.privacyConsistency.getPrivacyConsistency(scanId);
      modules.privacyConsistency.findings = consistency.findings.length;
      modules.privacyConsistency.status = 'completed';

      for (const finding of consistency.findings) {
        allFindings.push({
          module: 'PRIVACY_CONSISTENCY',
          category: finding.claimTopic,
          severity: finding.severity,
          title: finding.title,
          description: finding.description,
          recommendation: finding.recommendation ?? undefined,
          evidence: finding.evidence as Record<string, unknown> | undefined,
        });
      }
    } catch (err) {
      this.logger.warn(
        `Privacy consistency analysis failed: ${(err as Error).message}`,
      );
      modules.privacyConsistency.status = 'failed';
    }

    try {
      const readiness =
        await this.complianceDocuments.getReadinessSummary(websiteId);
      modules.documents.readiness = readiness.readinessState;
    } catch (err) {
      this.logger.warn(
        `Document readiness check failed: ${(err as Error).message}`,
      );
      modules.documents.readiness = 'UNKNOWN';
    }

    const seoHealth = 0;
    const privacyRuntimeHealth = 0;
    const complianceReadiness = modules.documents.readiness;

    return {
      scanId,
      status: 'completed',
      seoHealth,
      privacyRuntimeHealth,
      complianceReadiness,
      modules,
      findings: allFindings,
    };
  }
}
