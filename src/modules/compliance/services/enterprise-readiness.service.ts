import { Injectable, Logger } from '@nestjs/common';
import { ComplianceDocumentService } from './compliance-document.service';
import { ComplianceDocumentStatus } from '@prisma/client';

export interface EnterpriseReadinessInput {
  termsActive: boolean;
  privacyActive: boolean;
  dpaActive: boolean;
  msaActive: boolean;
}

@Injectable()
export class EnterpriseReadinessService {
  private readonly logger = new Logger(EnterpriseReadinessService.name);

  constructor(private readonly documents: ComplianceDocumentService) {}

  async calculate(websiteId: string): Promise<{
    state: 'NOT_READY' | 'PARTIALLY_READY' | 'DOCUMENT_READY';
    requirements: Array<{
      name: string;
      met: boolean;
      status: string | null;
    }>;
    metCount: number;
    totalCount: number;
  }> {
    const summary = await this.documents.getReadinessSummary(websiteId);

    const docMap = new Map(summary.documents.map((d) => [d.type, d]));

    const requirements = [
      {
        name: 'Terms of Service',
        met: (docMap.get('TERMS_OF_SERVICE')?.status ?? 'MISSING') === 'ACTIVE',
        status: docMap.get('TERMS_OF_SERVICE')?.status ?? 'MISSING',
      },
      {
        name: 'Privacy Policy',
        met: (docMap.get('PRIVACY_POLICY')?.status ?? 'MISSING') === 'ACTIVE',
        status: docMap.get('PRIVACY_POLICY')?.status ?? 'MISSING',
      },
      {
        name: 'DPA',
        met: (docMap.get('DPA')?.status ?? 'MISSING') === 'ACTIVE',
        status: docMap.get('DPA')?.status ?? 'MISSING',
      },
      {
        name: 'MSA',
        met: (docMap.get('MSA')?.status ?? 'MISSING') === 'ACTIVE',
        status: docMap.get('MSA')?.status ?? 'MISSING',
      },
    ];

    const metCount = requirements.filter((r) => r.met).length;
    const totalCount = requirements.length;

    let state: 'NOT_READY' | 'PARTIALLY_READY' | 'DOCUMENT_READY';
    if (metCount === totalCount) {
      state = 'DOCUMENT_READY';
    } else if (metCount > 0) {
      state = 'PARTIALLY_READY';
    } else {
      state = 'NOT_READY';
    }

    return { state, requirements, metCount, totalCount };
  }
}
