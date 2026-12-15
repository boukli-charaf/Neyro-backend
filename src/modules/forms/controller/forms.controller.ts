import { Controller, Get, Param } from '@nestjs/common';
import { FormAnalysisService } from '../services/form-analysis.service';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { NotFoundDomainException } from 'src/shared/exceptions/domain.exceptions';

interface FormField {
  name: string;
  type: string;
  required: boolean;
  label?: string;
  placeholder?: string;
}

interface FormInfo {
  url: string;
  selector?: string;
  fields: FormField[];
  hasConsentMechanism: boolean;
  consentSelector?: string;
  consentLabel?: string;
  consentCheckedByDefault: boolean;
  consentRequired: boolean;
  policyLinked: boolean;
}

@Controller({ path: 'forms', version: '1' })
export class FormsController {
  constructor(
    private readonly formAnalysis: FormAnalysisService,
    private readonly scans: ScanRepository,
  ) {}

  @Get(':scanId')
  @RequireAuth()
  async findByScan(
    @CurrentUser('id') userId: string | null,
    @Param('scanId') scanId: string,
  ): Promise<FormInfo[]> {
    const scan = await this.scans.findByIdAndOwner(scanId, userId);
    if (!scan) {
      throw new NotFoundDomainException('Scan', scanId);
    }

    return this.formAnalysis.getFormsForScan(scanId) as Promise<FormInfo[]>;
  }
}
