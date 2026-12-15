import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';

export interface FormObservationInput {
  scanId: string;
  formUrl: string;
  formSelector?: string;
  fieldName: string;
  fieldType: string;
  required: boolean;
  label?: string;
  placeholder?: string;
  hasConsentMechanism?: boolean;
  consentSelector?: string;
  consentLabel?: string;
  consentCheckedByDefault?: boolean;
  consentRequired?: boolean;
  policyLinked?: boolean;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class FormObservationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByScanId(scanId: string) {
    return this.prisma.formObservation.findMany({
      where: { scanId },
      orderBy: { discoveredAt: 'desc' },
    });
  }

  async findByScanIdAndFormUrl(scanId: string, formUrl: string) {
    return this.prisma.formObservation.findMany({
      where: { scanId, formUrl },
      orderBy: { discoveredAt: 'desc' },
    });
  }

  async create(input: FormObservationInput) {
    return this.prisma.formObservation.create({
      data: {
        scanId: input.scanId,
        formUrl: input.formUrl,
        formSelector: input.formSelector,
        fieldName: input.fieldName,
        fieldType: input.fieldType,
        required: input.required,
        label: input.label,
        placeholder: input.placeholder,
        hasConsentMechanism: input.hasConsentMechanism ?? false,
        consentSelector: input.consentSelector,
        consentLabel: input.consentLabel,
        consentCheckedByDefault: input.consentCheckedByDefault ?? false,
        consentRequired: input.consentRequired ?? false,
        policyLinked: input.policyLinked ?? false,
        metadata: input.metadata as any,
      },
    });
  }

  async deleteByScanId(scanId: string): Promise<void> {
    await this.prisma.formObservation.deleteMany({ where: { scanId } });
  }
}
