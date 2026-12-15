import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { FormObservationRepository } from '../repositories/form-observation.repository';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';

interface FieldInfo {
  name: string;
  type: string;
  required: boolean;
  label?: string;
  placeholder?: string;
}

interface FormInfo {
  url: string;
  selector?: string;
  fields: FieldInfo[];
  hasConsentMechanism: boolean;
  consentSelector?: string;
  consentLabel?: string;
  consentCheckedByDefault: boolean;
  consentRequired: boolean;
  policyLinked: boolean;
}

@Injectable()
export class FormAnalysisService {
  private readonly logger = new Logger(FormAnalysisService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly formRepo: FormObservationRepository,
    private readonly scanRepo: ScanRepository,
  ) {}

  async analyzeScan(scanId: string): Promise<FormInfo[]> {
    const scan = await this.scanRepo.findById(scanId);
    if (!scan) return [];

    const events = await this.prisma.scanEvent.findMany({
      where: { scanId, type: 'PAGE_LOADED' },
    });

    const forms: FormInfo[] = [];

    for (const ev of events) {
      const pageUrl = (ev.metadata as Record<string, unknown> | null)?.url as
        | string
        | undefined;
      if (!pageUrl) continue;

      const fields = await this.extractFormFields(pageUrl);
      if (fields.length === 0) continue;

      const consent = await this.detectConsentMechanism(pageUrl);

      forms.push({
        url: pageUrl,
        fields,
        hasConsentMechanism: consent.hasMechanism,
        consentSelector: consent.selector,
        consentLabel: consent.label,
        consentCheckedByDefault: consent.checkedByDefault,
        consentRequired: consent.required,
        policyLinked: consent.policyLinked,
      });
    }

    return forms;
  }

  async persistFormObservations(
    scanId: string,
    forms: FormInfo[],
  ): Promise<void> {
    await this.formRepo.deleteByScanId(scanId);

    for (const form of forms) {
      for (const field of form.fields) {
        await this.formRepo.create({
          scanId,
          formUrl: form.url,
          formSelector: form.selector,
          fieldName: field.name,
          fieldType: field.type,
          required: field.required,
          label: field.label,
          placeholder: field.placeholder,
          hasConsentMechanism: form.hasConsentMechanism,
          consentSelector: form.consentSelector,
          consentLabel: form.consentLabel,
          consentCheckedByDefault: form.consentCheckedByDefault,
          consentRequired: form.consentRequired,
          policyLinked: form.policyLinked,
        });
      }
    }
  }

  async getFormsForScan(scanId: string) {
    const observations = await this.formRepo.findByScanId(scanId);

    const formsMap = new Map<string, FormInfo>();
    for (const obs of observations) {
      const existing = formsMap.get(obs.formUrl);
      if (existing) {
        existing.fields.push({
          name: obs.fieldName,
          type: obs.fieldType,
          required: obs.required,
          label: obs.label ?? undefined,
          placeholder: obs.placeholder ?? undefined,
        });
        if (obs.hasConsentMechanism) {
          existing.hasConsentMechanism = true;
          existing.consentSelector =
            obs.consentSelector ?? existing.consentSelector;
          existing.consentLabel = obs.consentLabel ?? existing.consentLabel;
          existing.consentCheckedByDefault = obs.consentCheckedByDefault;
          existing.consentRequired = obs.consentRequired;
          existing.policyLinked = obs.policyLinked;
        }
      } else {
        formsMap.set(obs.formUrl, {
          url: obs.formUrl,
          selector: obs.formSelector ?? undefined,
          fields: [
            {
              name: obs.fieldName,
              type: obs.fieldType,
              required: obs.required,
              label: obs.label ?? undefined,
              placeholder: obs.placeholder ?? undefined,
            },
          ],
          hasConsentMechanism: obs.hasConsentMechanism,
          consentSelector: obs.consentSelector ?? undefined,
          consentLabel: obs.consentLabel ?? undefined,
          consentCheckedByDefault: obs.consentCheckedByDefault,
          consentRequired: obs.consentRequired,
          policyLinked: obs.policyLinked,
        });
      }
    }

    return Array.from(formsMap.values());
  }

  private async extractFormFields(url: string): Promise<FieldInfo[]> {
    const fields: FieldInfo[] = [];

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(url, { signal: controller.signal as any });
      clearTimeout(timeout);

      if (!response.ok) return fields;

      const html = await response.text();
      const formMatches = html.match(/<form[\s\S]*?<\/form>/gi) ?? [];

      const fieldPatterns = [
        {
          regex:
            /<input[^>]+type=["']?text["']?[^>]*name=["']?([^"'\s>]+)["']?[^>]*>/gi,
          type: 'text',
        },
        {
          regex:
            /<input[^>]+type=["']?email["']?[^>]*name=["']?([^"'\s>]+)["']?[^>]*>/gi,
          type: 'email',
        },
        {
          regex:
            /<input[^>]+type=["']?tel["']?[^>]*name=["']?([^"'\s>]+)["']?[^>]*>/gi,
          type: 'tel',
        },
        {
          regex:
            /<input[^>]+type=["']?number["']?[^>]*name=["']?([^"'\s>]+)["']?[^>]*>/gi,
          type: 'number',
        },
        {
          regex: /<textarea[^>]+name=["']?([^"'\s>]+)["']?[^>]*>/gi,
          type: 'textarea',
        },
        {
          regex: /<select[^>]+name=["']?([^"'\s>]+)["']?[^>]*>/gi,
          type: 'select',
        },
      ];

      for (const { regex, type } of fieldPatterns) {
        let match;
        while ((match = regex.exec(html)) !== null) {
          const name = match[1]?.toLowerCase() ?? '';
          const required = /\brequired\b/i.test(match[0] ?? '');
          const placeholderMatch = (match[0] ?? '').match(
            /placeholder=["']?([^"'\s>]+)["']?/i,
          );
          const labelMatch = html.match(
            new RegExp(
              `<label[^>]+for=["']?${name}["']?[^>]*>([\\s\\S]*?)<\\/label>`,
              'i',
            ),
          );

          fields.push({
            name,
            type,
            required,
            label: labelMatch
              ? labelMatch[1].replace(/<[^>]+>/g, '').trim()
              : undefined,
            placeholder: placeholderMatch ? placeholderMatch[1] : undefined,
          });
        }
      }
    } catch (err) {
      this.logger.warn(
        `Form extraction failed for ${url}: ${(err as Error).message}`,
      );
    }

    return fields;
  }

  private async detectConsentMechanism(url: string): Promise<{
    hasMechanism: boolean;
    selector?: string;
    label?: string;
    checkedByDefault: boolean;
    required: boolean;
    policyLinked: boolean;
  }> {
    const result = {
      hasMechanism: false,
      selector: undefined as string | undefined,
      label: undefined as string | undefined,
      checkedByDefault: false,
      required: false,
      policyLinked: false,
    };

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(url, { signal: controller.signal as any });
      clearTimeout(timeout);

      if (!response.ok) return result;

      const html = await response.text();

      const checkboxPattern = /<input[^>]+type=["']?checkbox["']?[^>]*>/gi;
      const checkboxMatches = html.match(checkboxPattern) ?? [];

      for (const match of checkboxMatches) {
        const lowerMatch = match.toLowerCase();
        const isConsentRelated =
          lowerMatch.includes('consent') ||
          lowerMatch.includes('privacy') ||
          lowerMatch.includes('gdpr') ||
          lowerMatch.includes('agree') ||
          lowerMatch.includes('terms');

        if (isConsentRelated) {
          result.hasMechanism = true;
          result.checkedByDefault = /\bchecked\b/i.test(match);
          result.required = /\brequired\b/i.test(match);

          const idMatch = match.match(/id=["']?([^"'\s>]+)["']?/i);
          if (idMatch) {
            result.selector = `#${idMatch[1]}`;
          }

          const nameMatch = match.match(/name=["']?([^"'\s>]+)["']?/i);
          if (nameMatch) {
            result.label = nameMatch[1];
          }

          const policyLinkPattern =
            /<a[^>]+href=["']?([^"']+privacy[^"']*)["']?[^>]*>([\s\S]*?)<\/a>/i;
          const policyLinkMatch = html.match(policyLinkPattern);
          if (policyLinkMatch) {
            result.policyLinked = true;
          }

          break;
        }
      }
    } catch (err) {
      this.logger.warn(
        `Consent detection failed for ${url}: ${(err as Error).message}`,
      );
    }

    return result;
  }
}
