import { Injectable, Logger } from '@nestjs/common';
import { ComplianceDocumentService } from './compliance-document.service';
import { ComplianceDocumentStatus } from '@prisma/client';

interface DpaSignals {
  b2bPositioning: boolean;
  enterprisePlan: boolean;
  integrationsReceivingData: boolean;
  apiDataProcessing: boolean;
  uploadedCustomerData: boolean;
  thirdPartyDataIngestion: boolean;
}

@Injectable()
export class DpaReadinessService {
  private readonly logger = new Logger(DpaReadinessService.name);

  constructor(private readonly documents: ComplianceDocumentService) {}

  async evaluate(
    websiteId: string,
    signals: Partial<DpaSignals> = {},
  ): Promise<{
    dpaReviewRecommended: boolean;
    reason: string;
    confidence: number;
  }> {
    const score = this.computeSignalScore(signals);
    const dpaReviewRecommended = score >= 2;

    const summary = await this.documents.getReadinessSummary(websiteId);
    const hasDpa = summary.documents.some(
      (d) => d.type === 'DPA' && d.status !== 'MISSING',
    );

    return {
      dpaReviewRecommended: dpaReviewRecommended && !hasDpa,
      reason: dpaReviewRecommended
        ? 'DPA review recommended based on detected processing relationship signals.'
        : 'Insufficient signals detected for DPA review recommendation.',
      confidence: Math.min(score / 5, 1),
    };
  }

  private computeSignalScore(signals: Partial<DpaSignals>): number {
    let score = 0;
    if (signals.b2bPositioning) score += 1;
    if (signals.enterprisePlan) score += 1;
    if (signals.integrationsReceivingData) score += 1;
    if (signals.apiDataProcessing) score += 1;
    if (signals.uploadedCustomerData) score += 1;
    if (signals.thirdPartyDataIngestion) score += 1;
    return score;
  }
}
