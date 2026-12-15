import {
  Controller,
  Get,
  Param,
  Post,
  Body,
  Patch,
  Param as ParamDecorator,
  Query,
} from '@nestjs/common';
import { ComplianceDocumentService } from '../services/compliance-document.service';
import { JurisdictionProfileService } from '../services/jurisdiction-profile.service';
import { EnterpriseReadinessService } from '../services/enterprise-readiness.service';
import { DpaReadinessService } from '../services/dpa-readiness.service';
import { FullAuditService } from '../services/full-audit.service';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { WebsiteRepository } from 'src/modules/websites/repositories/website.repository';
import { NotFoundDomainException } from 'src/shared/exceptions/domain.exceptions';
import {
  ComplianceDocumentType,
  ComplianceDocumentStatus,
} from '@prisma/client';

export interface SetJurisdictionDto {
  name: string;
  regions: string[];
  regulatoryRegimes: string[];
  ruleVersion?: string;
}

export interface UpdateDocumentDto {
  status: ComplianceDocumentStatus;
  sourceUrl?: string;
  notes?: string;
}

export interface EvaluateDpaDto {
  b2bPositioning?: boolean;
  enterprisePlan?: boolean;
  integrationsReceivingData?: boolean;
  apiDataProcessing?: boolean;
  uploadedCustomerData?: boolean;
  thirdPartyDataIngestion?: boolean;
}

@Controller({ path: 'compliance', version: '1' })
export class ComplianceController {
  constructor(
    private readonly documents: ComplianceDocumentService,
    private readonly jurisdiction: JurisdictionProfileService,
    private readonly enterprise: EnterpriseReadinessService,
    private readonly dpa: DpaReadinessService,
    private readonly fullAudit: FullAuditService,
    private readonly scans: ScanRepository,
    private readonly websites: WebsiteRepository,
  ) {}

  @Get('websites/:hostname/documents')
  @RequireAuth()
  async getDocuments(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
  ) {
    const website = await this.websites.findByDomain(hostname);
    if (!website) {
      throw new NotFoundDomainException('Website', hostname);
    }
    if (website.ownerId !== userId) {
      throw new NotFoundDomainException('Website', hostname);
    }

    return this.documents.getDocuments(website.id);
  }

  @Patch('websites/:hostname/documents/:documentId')
  @RequireAuth()
  async updateDocument(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
    @ParamDecorator('documentId') documentId: string,
    @Body() dto: UpdateDocumentDto,
  ) {
    const website = await this.websites.findByDomain(hostname);
    if (!website) {
      throw new NotFoundDomainException('Website', hostname);
    }
    if (website.ownerId !== userId) {
      throw new NotFoundDomainException('Website', hostname);
    }

    return this.documents.updateDocumentStatus(
      website.id,
      documentId,
      dto.status,
      dto.sourceUrl,
      dto.notes,
    );
  }

  @Get('websites/:hostname/documents/readiness')
  @RequireAuth()
  async getReadiness(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
  ) {
    const website = await this.websites.findByDomain(hostname);
    if (!website) {
      throw new NotFoundDomainException('Website', hostname);
    }
    if (website.ownerId !== userId) {
      throw new NotFoundDomainException('Website', hostname);
    }

    return this.documents.getReadinessSummary(website.id);
  }

  @Get('websites/:hostname/enterprise-readiness')
  @RequireAuth()
  async getEnterpriseReadiness(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
  ) {
    const website = await this.websites.findByDomain(hostname);
    if (!website) {
      throw new NotFoundDomainException('Website', hostname);
    }
    if (website.ownerId !== userId) {
      throw new NotFoundDomainException('Website', hostname);
    }

    return this.enterprise.calculate(website.id);
  }

  @Get('websites/:hostname/jurisdiction')
  @RequireAuth()
  async getJurisdiction(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
  ) {
    const website = await this.websites.findByDomain(hostname);
    if (!website) {
      throw new NotFoundDomainException('Website', hostname);
    }
    if (website.ownerId !== userId) {
      throw new NotFoundDomainException('Website', hostname);
    }

    return this.jurisdiction.getProfile(website.id);
  }

  @Post('websites/:hostname/jurisdiction')
  @RequireAuth()
  async setJurisdiction(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
    @Body() dto: SetJurisdictionDto,
  ) {
    const website = await this.websites.findByDomain(hostname);
    if (!website) {
      throw new NotFoundDomainException('Website', hostname);
    }
    if (website.ownerId !== userId) {
      throw new NotFoundDomainException('Website', hostname);
    }

    return this.jurisdiction.setProfile({
      websiteId: website.id,
      name: dto.name,
      regions: dto.regions,
      regulatoryRegimes: dto.regulatoryRegimes,
      ruleVersion: dto.ruleVersion,
    });
  }

  @Post('websites/:hostname/dpa/evaluate')
  @RequireAuth()
  async evaluateDpa(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
    @Body() dto: EvaluateDpaDto,
  ) {
    const website = await this.websites.findByDomain(hostname);
    if (!website) {
      throw new NotFoundDomainException('Website', hostname);
    }
    if (website.ownerId !== userId) {
      throw new NotFoundDomainException('Website', hostname);
    }

    return this.dpa.evaluate(website.id, dto);
  }

  @Post('scans/:scanId/full-audit')
  @RequireAuth()
  async runFullAudit(
    @CurrentUser('id') userId: string | null,
    @Param('scanId') scanId: string,
  ) {
    const scan = await this.scans.findByIdAndOwner(scanId, userId);
    if (!scan) {
      throw new NotFoundDomainException('Scan', scanId);
    }

    return this.fullAudit.runFullAudit(scanId);
  }
}
