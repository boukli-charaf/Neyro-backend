import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { ComplianceDocumentRepository } from '../repositories/compliance-document.repository';
import { WebsiteRepository } from 'src/modules/websites/repositories/website.repository';
import { LegalPageDiscoveryService } from '../../legal-pages/services/legal-page-discovery.service';
import {
  ComplianceDocumentType,
  ComplianceDocumentStatus,
} from '@prisma/client';

@Injectable()
export class ComplianceDocumentService {
  private readonly logger = new Logger(ComplianceDocumentService.name);

  constructor(
    private readonly documents: ComplianceDocumentRepository,
    private readonly websites: WebsiteRepository,
    private readonly legalPageDiscovery: LegalPageDiscoveryService,
    private readonly prisma: PrismaService,
  ) {}

  async getDocuments(websiteId: string) {
    const documents = await this.documents.findByWebsiteId(websiteId);

    return {
      items: documents.map((d) => ({
        id: d.id,
        type: d.type,
        status: d.status,
        isRecommended: d.isRecommended,
        sourceUrl: d.sourceUrl,
        notes: d.notes,
        lastReviewedAt: d.lastReviewedAt?.toISOString() ?? null,
        updatedAt: d.updatedAt.toISOString(),
      })),
    };
  }

  async updateDocumentStatus(
    websiteId: string,
    documentId: string,
    status: ComplianceDocumentStatus,
    sourceUrl?: string,
    notes?: string,
  ) {
    const existing = await this.prisma.complianceDocument.findFirst({
      where: { id: documentId, websiteId },
    });
    if (!existing) {
      throw new Error('Document not found');
    }

    return this.documents.update(documentId, {
      status,
      ...(sourceUrl !== undefined ? { sourceUrl } : {}),
      ...(notes !== undefined ? { notes } : {}),
    });
  }

  async upsertDocument(
    websiteId: string,
    type: ComplianceDocumentType,
    status: ComplianceDocumentStatus,
    sourceUrl?: string,
  ) {
    return this.documents.upsertByWebsiteAndType(websiteId, type, {
      status,
      sourceUrl,
      isRecommended: this.isRecommended(type),
    });
  }

  async syncWithScan(scanId: string, websiteId: string): Promise<void> {
    const legalPages = await this.legalPageDiscovery.findByScanId(scanId);

    for (const page of legalPages) {
      const docType = this.pageTypeToDocumentType(page.pageType);
      if (!docType) continue;

      const existing = await this.documents.findByWebsiteIdAndType(
        websiteId,
        docType,
      );
      const currentStatus =
        existing?.status ?? ComplianceDocumentStatus.MISSING;

      if (
        currentStatus === ComplianceDocumentStatus.MISSING &&
        page.httpStatus &&
        page.httpStatus < 400
      ) {
        await this.documents.upsertByWebsiteAndType(websiteId, docType, {
          status: ComplianceDocumentStatus.DRAFTED,
          sourceUrl: page.discoveredUrl,
        });
      }
    }
  }

  async getReadinessSummary(websiteId: string) {
    const documents = await this.documents.findByWebsiteId(websiteId);

    const requiredDocs: ComplianceDocumentType[] = [
      ComplianceDocumentType.PRIVACY_POLICY,
      ComplianceDocumentType.TERMS_OF_SERVICE,
    ];

    const results = requiredDocs.map((type) => {
      const doc = documents.find((d) => d.type === type);
      return {
        type,
        status: doc?.status ?? ComplianceDocumentStatus.MISSING,
        isRecommended: doc?.isRecommended ?? false,
        sourceUrl: doc?.sourceUrl ?? null,
      };
    });

    const activeCount = documents.filter(
      (d) => d.status === ComplianceDocumentStatus.ACTIVE,
    ).length;
    const totalRequired = requiredDocs.length;
    const metCount = results.filter(
      (r) => r.status === ComplianceDocumentStatus.ACTIVE,
    ).length;

    let readinessState: 'NOT_READY' | 'PARTIALLY_READY' | 'DOCUMENT_READY';
    if (metCount === totalRequired) {
      readinessState = 'DOCUMENT_READY';
    } else if (metCount > 0) {
      readinessState = 'PARTIALLY_READY';
    } else {
      readinessState = 'NOT_READY';
    }

    return {
      documents: results,
      readinessState,
      activeCount,
      totalRequired,
      metCount,
    };
  }

  private isRecommended(type: ComplianceDocumentType): boolean {
    switch (type) {
      case ComplianceDocumentType.CYBER_INSURANCE:
        return true;
      default:
        return false;
    }
  }

  private pageTypeToDocumentType(
    pageType: string,
  ): ComplianceDocumentType | null {
    switch (pageType) {
      case 'PRIVACY_POLICY':
        return ComplianceDocumentType.PRIVACY_POLICY;
      case 'TERMS_CONDITIONS':
        return ComplianceDocumentType.TERMS_OF_SERVICE;
      case 'COOKIE_POLICY':
        return ComplianceDocumentType.COOKIE_POLICY;
      case 'REFUND_POLICY':
        return ComplianceDocumentType.REFUND_POLICY;
      default:
        return null;
    }
  }
}
