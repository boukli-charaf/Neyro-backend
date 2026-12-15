import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { TrackerClassifierService } from 'src/modules/trackers/services/tracker-classifier.service';
import {
  AssessmentProfile,
  FindingStatus,
  Necessity,
  Confidence,
  ClassificationBasis,
  ScanEvidence,
  Criterion,
  CriterionResult,
  EvaluatedFinding,
  EvaluationInput,
  EvaluationOutput,
  LegacyFinding,
  LegacyFindingAdapter,
  ResourceEvidence,
  CookieEvidence,
  TechnologyClassification,
  BannerEvidence,
  FormEvidence,
  PiiIndicator,
  PolicyContactEvidence,
} from './evidence-evaluation.types';
import { ConsentState } from 'src/modules/scans/utils/scan.constants';

@Injectable()
export class EvidenceEvaluationService {
  private readonly logger = new Logger(EvidenceEvaluationService.name);
  private readonly criteriaRegistry = new Map<string, Criterion>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly trackerClassifier: TrackerClassifierService,
  ) {
    this.registerCriteria();
  }

  private registerCriteria(): void {
    // GDPR Profile Criteria
    this.registerCriterion({
      id: 'GDPR-01',
      profile: AssessmentProfile.GDPR_EU,
      title: 'Non-essential tracking before consent',
      category: 'consent',
      appliesWhen: (evidence) => evidence.resources.some(r => 
        r.classification?.necessity === Necessity.NON_ESSENTIAL && 
        r.classification?.confidence === Confidence.HIGH &&
        r.phase === 'A'
      ),
      evaluate: (evidence) => {
        const nonEssentialBeforeConsent = evidence.resources.filter(r =>
          r.classification?.necessity === Necessity.NON_ESSENTIAL &&
          r.classification?.confidence === Confidence.HIGH &&
          r.phase === 'A'
        );
        if (nonEssentialBeforeConsent.length === 0) {
          return { status: FindingStatus.OBSERVED, affectedResources: [], evidence: { note: 'No non-essential tracking before consent observed' } };
        }
        return {
          status: FindingStatus.POTENTIAL_CONCERN,
          affectedResources: nonEssentialBeforeConsent.map(r => ({ type: 'resource', identifier: r.url })),
          evidence: { count: nonEssentialBeforeConsent.length, resources: nonEssentialBeforeConsent.map(r => r.url) },
        };
      },
      explanation: 'Non-essential tracking technologies were observed loading before the visitor had an opportunity to consent.',
      whyItMatters: 'Under GDPR, non-essential tracking requires prior informed consent. Loading before consent may indicate a compliance gap.',
      recommendation: 'Configure your consent management platform to block non-essential scripts until the visitor explicitly accepts. Use "prior blocking" or "consent mode" features.',
      legalRef: { law: 'GDPR', article: 'Art. 6(1)(a), Art. 7', sourceUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679' },
      legalReviewStatus: 'REVIEWED',
      needsLegalValidation: false,
      automationConfidence: Confidence.HIGH,
    });

    this.registerCriterion({
      id: 'GDPR-02',
      profile: AssessmentProfile.GDPR_EU,
      title: 'Non-essential tracking after Reject',
      category: 'consent',
      appliesWhen: (evidence) => evidence.resources.some(r =>
        r.classification?.necessity === Necessity.NON_ESSENTIAL &&
        r.classification?.confidence === Confidence.HIGH &&
        r.phase === 'B'
      ),
      evaluate: (evidence) => {
        const nonEssentialAfterReject = evidence.resources.filter(r =>
          r.classification?.necessity === Necessity.NON_ESSENTIAL &&
          r.classification?.confidence === Confidence.HIGH &&
          r.phase === 'B'
        );
        if (nonEssentialAfterReject.length === 0) {
          return { status: FindingStatus.OBSERVED, affectedResources: [], evidence: { note: 'No non-essential tracking after Reject observed' } };
        }
        return {
          status: FindingStatus.POTENTIAL_NON_COMPLIANCE,
          affectedResources: nonEssentialAfterReject.map(r => ({ type: 'resource', identifier: r.url })),
          evidence: { count: nonEssentialAfterReject.length, resources: nonEssentialAfterReject.map(r => r.url) },
        };
      },
      explanation: 'Non-essential tracking technologies were observed still firing after the visitor explicitly rejected consent.',
      whyItMatters: 'A "Reject" action must be as effective as "Accept". Continuing non-essential tracking after rejection undermines the consent mechanism.',
      recommendation: 'Ensure your CMP\'s "Reject All" actually stops all non-essential scripts, not just the visible banner. Test with browser dev tools.',
      legalRef: { law: 'GDPR', article: 'Art. 7(3), Recital 32', sourceUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679' },
      legalReviewStatus: 'REVIEWED',
      needsLegalValidation: false,
      automationConfidence: Confidence.HIGH,
    });

    this.registerCriterion({
      id: 'GDPR-03',
      profile: AssessmentProfile.GDPR_EU,
      title: 'No consent banner with non-essential tracking',
      category: 'consent',
      appliesWhen: (evidence) => !evidence.banner.detected && evidence.resources.some(r =>
        r.classification?.necessity === Necessity.NON_ESSENTIAL &&
        r.classification?.confidence === Confidence.HIGH
      ),
      evaluate: (evidence) => {
        const nonEssential = evidence.resources.filter(r =>
          r.classification?.necessity === Necessity.NON_ESSENTIAL &&
          r.classification?.confidence === Confidence.HIGH
        );
        return {
          status: FindingStatus.POTENTIAL_CONCERN,
          affectedResources: nonEssential.map(r => ({ type: 'resource', identifier: r.url })),
          evidence: { bannerDetected: false, nonEssentialCount: nonEssential.length, resources: nonEssential.map(r => r.url) },
        };
      },
      explanation: 'Non-essential tracking technologies were observed, but no consent banner was detected to offer visitors a choice.',
      whyItMatters: 'If non-essential tracking is present, visitors must be given a clear, informed choice before it begins.',
      recommendation: 'Add a consent banner that blocks non-essential scripts until the visitor accepts. If no non-essential tracking is used, no banner is required.',
      legalRef: { law: 'GDPR', article: 'Art. 6(1)(a), Art. 7', sourceUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679' },
      legalReviewStatus: 'REVIEWED',
      needsLegalValidation: false,
      automationConfidence: Confidence.HIGH,
    });

    this.registerCriterion({
      id: 'GDPR-04',
      profile: AssessmentProfile.GDPR_EU,
      title: 'Banner design — Reject not on first layer',
      category: 'consent',
      appliesWhen: (evidence) => evidence.banner.detected && !evidence.banner.rejectOnFirstLayer,
      evaluate: (evidence) => ({
        status: FindingStatus.REVIEW_RECOMMENDED,
        affectedResources: [],
        evidence: { bannerDetected: true, rejectOnFirstLayer: false },
      }),
      explanation: 'A consent banner was detected, but the "Reject" option is not available on the first layer (requires extra clicks).',
      whyItMatters: 'GDPR requires that refusing consent be as easy as giving it. Hiding "Reject" behind a "Settings" link may not meet this standard.',
      recommendation: 'Configure your CMP to show "Accept" and "Reject" (or "Accept All" / "Reject All") buttons with equal prominence on the first layer.',
      legalRef: { law: 'GDPR', article: 'Art. 7(3), EDPB Guidelines 05/2020', sourceUrl: 'https://edpb.europa.eu/sites/default/files/files/file1/edpb_guidelines_202005_consent_en.pdf' },
      legalReviewStatus: 'REVIEWED',
      needsLegalValidation: false,
      automationConfidence: Confidence.MEDIUM,
    });

    this.registerCriterion({
      id: 'GDPR-05',
      profile: AssessmentProfile.GDPR_EU,
      title: 'Banner design — Unequal prominence',
      category: 'consent',
      appliesWhen: (evidence) => evidence.banner.detected && evidence.banner.acceptButtonFound && evidence.banner.rejectButtonFound && !evidence.banner.rejectOnFirstLayer,
      evaluate: (evidence) => ({
        status: FindingStatus.REVIEW_RECOMMENDED,
        affectedResources: [],
        evidence: { bannerDetected: true, acceptFound: evidence.banner.acceptButtonFound, rejectFound: evidence.banner.rejectButtonFound, rejectOnFirstLayer: evidence.banner.rejectOnFirstLayer },
      }),
      explanation: 'The consent banner may present "Accept" more prominently than "Reject" (color, size, placement).',
      whyItMatters: 'Consent must be freely given. Visual imbalance can nudge visitors toward accepting, which undermines freely given consent.',
      recommendation: 'Ensure "Accept" and "Reject" buttons have equal visual weight: same size, color intensity, font, and placement.',
      legalRef: { law: 'GDPR', article: 'Art. 7(3), Art. 4(11)', sourceUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679' },
      legalReviewStatus: 'REVIEWED',
      needsLegalValidation: true,
      automationConfidence: Confidence.LOW,
    });

    // Algeria Profile Criteria (AL-01 through AL-09)
    this.registerCriterion({
      id: 'AL-01',
      profile: AssessmentProfile.ALGERIA,
      title: 'Third-party services and trackers observed',
      category: 'transparency',
      appliesWhen: (evidence) => evidence.resources.length > 0 || evidence.cookies.length > 0,
      evaluate: (evidence) => {
        // Filter out FIRST_PARTY and INFRASTRUCTURE - they are not "third-party trackers"
        const thirdPartyResources = evidence.resources.filter(r => 
          r.thirdParty && 
          r.classification?.category !== 'FIRST_PARTY' && 
          r.classification?.category !== 'INFRASTRUCTURE'
        );
        const thirdPartyCookies = evidence.cookies.filter(c => 
          c.party === 'THIRD' &&
          c.classification?.category !== 'FIRST_PARTY' &&
          c.classification?.category !== 'INFRASTRUCTURE'
        );
        return {
          status: FindingStatus.OBSERVED,
          affectedResources: [
            ...thirdPartyResources.map(r => ({ type: 'resource', identifier: r.url })),
            ...thirdPartyCookies.map(c => ({ type: 'cookie', identifier: `${c.name}@${c.domain}` })),
          ],
          evidence: { 
            thirdPartyResourceCount: thirdPartyResources.length,
            thirdPartyCookieCount: thirdPartyCookies.length,
            resources: thirdPartyResources.map(r => ({ domain: r.domain, category: r.classification?.category, necessity: r.classification?.necessity })),
            cookies: thirdPartyCookies.map(c => ({ name: c.name, domain: c.domain, classification: c.classification })),
          },
        };
      },
      explanation: 'Third-party services and trackers were observed contacting external domains during the scan. First-party requests and infrastructure services (CDN, security, fonts) are excluded from this list.',
      whyItMatters: 'Transparency about which third parties receive visitor data is a core data protection principle. Visitors and regulators expect visibility into data flows.',
      recommendation: 'Document all third-party services in your privacy policy. List their purposes, data collected, and whether they are essential for site operation.',
      legalRef: { law: 'Law 18-07 (as amended by Law 25-11)', article: null, sourceUrl: 'https://www.anpdp.dz/' },
      legalReviewStatus: 'UNREVIEWED',
      needsLegalValidation: true,
      automationConfidence: Confidence.HIGH,
    });

    this.registerCriterion({
      id: 'AL-02',
      profile: AssessmentProfile.ALGERIA,
      title: 'Non-essential third parties before interaction with forms/data collection',
      category: 'data_collection',
      appliesWhen: (evidence) => 
        evidence.resources.some(r => 
          r.classification?.necessity === Necessity.NON_ESSENTIAL && 
          r.classification?.confidence === Confidence.HIGH &&
          r.phase === 'A'
        ) &&
        (evidence.forms.length > 0 || evidence.piiIndicators.length > 0),
      evaluate: (evidence) => {
        const nonEssentialBeforeInteraction = evidence.resources.filter(r =>
          r.classification?.necessity === Necessity.NON_ESSENTIAL &&
          r.classification?.confidence === Confidence.HIGH &&
          r.phase === 'A'
        );
        return {
          status: FindingStatus.REVIEW_RECOMMENDED,
          affectedResources: nonEssentialBeforeInteraction.map(r => ({ type: 'resource', identifier: r.url })),
          evidence: { 
            nonEssentialCount: nonEssentialBeforeInteraction.length,
            formsPresent: evidence.forms.length > 0,
            piiIndicatorsPresent: evidence.piiIndicators.length > 0,
            resources: nonEssentialBeforeInteraction.map(r => r.url),
          },
        };
      },
      explanation: 'Non-essential third-party services were observed loading before any visitor interaction, and the site collects personal data via forms.',
      whyItMatters: 'When personal data is collected, the presence of non-essential third parties before any visitor action increases the risk of uncontrolled data sharing.',
      recommendation: 'Review whether non-essential third parties can be deferred until after the visitor interacts with a form or consents. Document the purpose of each third party in your privacy policy.',
      legalRef: { law: 'Law 18-07 (as amended by Law 25-11)', article: null, sourceUrl: 'https://www.anpdp.dz/' },
      legalReviewStatus: 'UNREVIEWED',
      needsLegalValidation: true,
      automationConfidence: Confidence.MEDIUM,
    });

    this.registerCriterion({
      id: 'AL-03',
      profile: AssessmentProfile.ALGERIA,
      title: 'Third-party providers likely operating outside Algeria',
      category: 'data_transfer',
      appliesWhen: (evidence) => evidence.resources.some(r => 
        r.thirdParty &&
        r.classification?.category !== 'FIRST_PARTY' &&
        r.classification?.category !== 'INFRASTRUCTURE' &&
        r.classification?.necessity !== Necessity.ESSENTIAL &&
        this.isProviderLikelyOutsideAlgeria(r.classification?.provider ?? '')
      ),
      evaluate: (evidence) => {
        const externalProviders = evidence.resources.filter(r =>
          r.thirdParty &&
          r.classification?.category !== 'FIRST_PARTY' &&
          r.classification?.category !== 'INFRASTRUCTURE' &&
          r.classification?.necessity !== Necessity.ESSENTIAL &&
          this.isProviderLikelyOutsideAlgeria(r.classification?.provider ?? '')
        );
        if (externalProviders.length === 0) {
          return { status: FindingStatus.OBSERVED, affectedResources: [], evidence: { note: 'No non-essential external providers detected' } };
        }
        return {
          status: FindingStatus.REVIEW_RECOMMENDED,
          affectedResources: externalProviders.map(r => ({ type: 'resource', identifier: r.url })),
          evidence: {
            count: externalProviders.length,
            providers: externalProviders.map(r => ({ provider: r.classification?.provider, domain: r.domain, category: r.classification?.category })),
            disclaimer: 'Provider location inferred from catalog; not verified. This may involve sending visitor data to servers outside Algeria — review transfer authorization requirements.',
          },
        };
      },
      explanation: 'Non-essential third-party providers were observed that, based on their known headquarters, likely operate servers outside Algeria. First-party requests and infrastructure services are excluded.',
      whyItMatters: 'Algerian law requires authorization for transfers of personal data abroad. Visitor data sent to foreign providers may trigger this requirement.',
      recommendation: 'Identify which observed providers may receive personal data. Verify whether data transfer authorization from the ANPDP is needed. Consider using local/EU-based alternatives where possible.',
      legalRef: { law: 'Law 18-07 (as amended by Law 25-11)', article: null, sourceUrl: 'https://www.anpdp.dz/' },
      legalReviewStatus: 'UNREVIEWED',
      needsLegalValidation: true,
      automationConfidence: Confidence.LOW,
    });

    this.registerCriterion({
      id: 'AL-04',
      profile: AssessmentProfile.ALGERIA,
      title: 'Forms collecting sensitive data over non-HTTPS or to third parties',
      category: 'data_security',
      appliesWhen: (evidence) => evidence.forms.some(f => 
        (!f.https || f.thirdPartyAction) && 
        f.fields.some(field => this.isSensitiveFieldType(field.type))
      ),
      evaluate: (evidence) => {
        const riskyForms = evidence.forms.filter(f =>
          (!f.https || f.thirdPartyAction) &&
          f.fields.some(field => this.isSensitiveFieldType(field.type))
        );
        if (riskyForms.length === 0) {
          return { status: FindingStatus.OBSERVED, affectedResources: [], evidence: { note: 'No risky forms detected' } };
        }
        return {
          status: FindingStatus.POTENTIAL_CONCERN,
          affectedResources: riskyForms.map(f => ({ type: 'form', identifier: f.pageUrl })),
          evidence: {
            forms: riskyForms.map(f => ({
              pageUrl: f.pageUrl,
              actionHost: f.actionHost,
              https: f.https,
              thirdPartyAction: f.thirdPartyAction,
              sensitiveFields: f.fields.filter(field => this.isSensitiveFieldType(field.type)).map(f => f.type),
            })),
          },
        };
      },
      explanation: 'Forms collecting sensitive personal data (passwords, ID numbers, payment info) were found submitting over non-HTTPS connections or to third-party domains.',
      whyItMatters: 'Insecure transmission of sensitive data exposes visitors to interception and misuse. This is a verifiable technical risk, not a legal interpretation.',
      recommendation: 'Ensure all forms submitting sensitive data use HTTPS. Avoid sending sensitive data to third-party endpoints unless strictly necessary and secured.',
      legalRef: { law: 'Law 18-07 (as amended by Law 25-11)', article: null, sourceUrl: 'https://www.anpdp.dz/' },
      legalReviewStatus: 'UNREVIEWED',
      needsLegalValidation: false,
      automationConfidence: Confidence.HIGH,
    });

    this.registerCriterion({
      id: 'AL-05',
      profile: AssessmentProfile.ALGERIA,
      title: 'PII-like values in URLs or third-party request parameters',
      category: 'data_leakage',
      appliesWhen: (evidence) => evidence.piiIndicators.length > 0,
      evaluate: (evidence) => ({
        status: FindingStatus.POTENTIAL_CONCERN,
        affectedResources: evidence.piiIndicators.map(p => ({ type: 'pii_indicator', identifier: p.redactedSample })),
        evidence: { indicators: evidence.piiIndicators },
      }),
      explanation: 'Patterns resembling personal identifiers (email addresses, phone numbers) were observed in URLs or third-party request parameters.',
      whyItMatters: 'Personal identifiers in URLs or request parameters can be logged by servers, proxies, and analytics tools, creating unintended data exposure.',
      recommendation: 'Review the affected URLs and parameters. Avoid placing personal identifiers in query strings; use POST bodies or secure session handling instead.',
      legalRef: { law: 'Law 18-07 (as amended by Law 25-11)', article: null, sourceUrl: 'https://www.anpdp.dz/' },
      legalReviewStatus: 'UNREVIEWED',
      needsLegalValidation: false,
      automationConfidence: Confidence.MEDIUM,
    });

    this.registerCriterion({
      id: 'AL-06',
      profile: AssessmentProfile.ALGERIA,
      title: 'Mixed content / HTTP pages that include forms',
      category: 'data_security',
      appliesWhen: (evidence) => evidence.forms.some(f => !f.https),
      evaluate: (evidence) => {
        const httpForms = evidence.forms.filter(f => !f.https);
        if (httpForms.length === 0) {
          return { status: FindingStatus.OBSERVED, affectedResources: [], evidence: { note: 'All forms on HTTPS' } };
        }
        return {
          status: FindingStatus.POTENTIAL_CONCERN,
          affectedResources: httpForms.map(f => ({ type: 'form', identifier: f.pageUrl })),
          evidence: { forms: httpForms.map(f => ({ pageUrl: f.pageUrl, actionHost: f.actionHost })) },
        };
      },
      explanation: 'Forms were found on pages loaded over HTTP (not HTTPS), or the page contains mixed content (HTTPS page loading HTTP resources).',
      whyItMatters: 'HTTP pages expose all transmitted data to interception. Mixed content undermines the security of HTTPS pages.',
      recommendation: 'Migrate all pages with forms to HTTPS. Ensure all resources (scripts, styles, images) on HTTPS pages are also loaded via HTTPS.',
      legalRef: { law: 'Law 18-07 (as amended by Law 25-11)', article: null, sourceUrl: 'https://www.anpdp.dz/' },
      legalReviewStatus: 'UNREVIEWED',
      needsLegalValidation: false,
      automationConfidence: Confidence.HIGH,
    });

    this.registerCriterion({
      id: 'AL-07',
      profile: AssessmentProfile.ALGERIA,
      title: 'Privacy policy content review',
      category: 'transparency',
      appliesWhen: (evidence) => evidence.policyContact.privacyPolicyUrl !== null,
      evaluate: (evidence) => {
        const missing: string[] = [];
        if (!evidence.policyContact.mentionsDataCollected) missing.push('data collected');
        if (!evidence.policyContact.mentionsPurposes) missing.push('purposes of processing');
        if (!evidence.policyContact.mentionsThirdParties) missing.push('third-party recipients');
        if (!evidence.policyContact.mentionsCookies) missing.push('cookies/tracking');
        if (!evidence.policyContact.mentionsVisitorRights) missing.push('visitor rights');
        if (!evidence.policyContact.privacyContact) missing.push('privacy contact');

        if (missing.length === 0) {
          return { status: FindingStatus.OBSERVED, affectedResources: [], evidence: { policyUrl: evidence.policyContact.privacyPolicyUrl, complete: true } };
        }
        return {
          status: FindingStatus.REVIEW_RECOMMENDED,
          affectedResources: [{ type: 'policy', identifier: evidence.policyContact.privacyPolicyUrl ?? '' }],
          evidence: { policyUrl: evidence.policyContact.privacyPolicyUrl, missingElements: missing },
        };
      },
      explanation: 'The privacy policy was found but may be missing key transparency elements.',
      whyItMatters: 'A complete privacy policy helps visitors understand what data is collected, why, and who it is shared with. It also supports regulatory compliance.',
      recommendation: 'Update your privacy policy to address the missing elements. Ensure it is available in Arabic, French, and/or English as appropriate for your audience.',
      legalRef: { law: 'Law 18-07 (as amended by Law 25-11)', article: null, sourceUrl: 'https://www.anpdp.dz/' },
      legalReviewStatus: 'UNREVIEWED',
      needsLegalValidation: true,
      automationConfidence: Confidence.MEDIUM,
    });

    this.registerCriterion({
      id: 'AL-08',
      profile: AssessmentProfile.ALGERIA,
      title: 'Policy vs reality — observed tracking not mentioned in policy',
      category: 'transparency',
      appliesWhen: (evidence) => 
        evidence.policyContact.privacyPolicyUrl !== null &&
        evidence.resources.some(r => 
          r.thirdParty && 
          r.classification?.category !== 'FIRST_PARTY' &&
          r.classification?.category !== 'INFRASTRUCTURE' &&
          !this.isMentionedInPolicy(r, evidence.policyContact)
        ),
      evaluate: (evidence) => {
        const unmentioned = evidence.resources.filter(r => 
          r.thirdParty && 
          r.classification?.category !== 'FIRST_PARTY' &&
          r.classification?.category !== 'INFRASTRUCTURE' &&
          !this.isMentionedInPolicy(r, evidence.policyContact)
        );
        if (unmentioned.length === 0) {
          return { status: FindingStatus.OBSERVED, affectedResources: [], evidence: { note: 'All observed third parties appear to be mentioned in policy' } };
        }
        return {
          status: FindingStatus.REVIEW_RECOMMENDED,
          affectedResources: unmentioned.map(r => ({ type: 'resource', identifier: r.url })),
          evidence: { 
            count: unmentioned.length,
            resources: unmentioned.map(r => ({ domain: r.domain, provider: r.classification?.provider, category: r.classification?.category })),
            note: 'Policy text analysis is heuristic; manual verification recommended.',
          },
        };
      },
      explanation: 'Third-party services were observed during the scan that do not appear to be mentioned in the site\'s privacy policy. First-party requests and infrastructure services are excluded.',
      whyItMatters: 'Transparency requires that visitors be informed about who receives their data. Discrepancies between observed behavior and published policy undermine trust and compliance.',
      recommendation: 'Review your privacy policy against the observed third parties. Add missing providers with their purposes and data categories. Consider automated policy synchronization tools.',
      legalRef: { law: 'Law 18-07 (as amended by Law 25-11)', article: null, sourceUrl: 'https://www.anpdp.dz/' },
      legalReviewStatus: 'UNREVIEWED',
      needsLegalValidation: true,
      automationConfidence: Confidence.LOW,
    });

    this.registerCriterion({
      id: 'AL-09',
      profile: AssessmentProfile.ALGERIA,
      title: 'Visible privacy contact',
      category: 'transparency',
      appliesWhen: (evidence) => true, // Always check
      evaluate: (evidence) => {
        if (evidence.policyContact.privacyContact) {
          return { status: FindingStatus.OBSERVED, affectedResources: [], evidence: { contact: evidence.policyContact.privacyContact } };
        }
        // If business email exists but no dedicated privacy contact, note it
        if (evidence.policyContact.businessEmail) {
          return {
            status: FindingStatus.OBSERVED,
            affectedResources: [],
            evidence: { note: 'A business email exists but no dedicated privacy contact is mentioned in a policy', businessEmail: evidence.policyContact.businessEmail },
          };
        }
        return {
          status: FindingStatus.REVIEW_RECOMMENDED,
          affectedResources: [],
          evidence: { note: 'No dedicated privacy contact (email or form) found on the site' },
        };
      },
      explanation: 'No dedicated privacy contact (email address or contact form) was found on the site. A business email may exist but is not designated for privacy inquiries.',
      whyItMatters: 'A visible privacy contact enables visitors to exercise their rights (access, rectification, deletion, etc.) and demonstrates organizational accountability.',
      recommendation: 'Add a dedicated privacy contact email (e.g., privacy@yourdomain.com) or a privacy-specific contact form. Link it in your privacy policy and footer.',
      legalRef: { law: 'Law 18-07 (as amended by Law 25-11)', article: null, sourceUrl: 'https://www.anpdp.dz/' },
      legalReviewStatus: 'UNREVIEWED',
      needsLegalValidation: true,
      automationConfidence: Confidence.MEDIUM,
    });
  }

  private isSensitiveFieldType(type: string): boolean {
    const sensitive = ['password', 'passwd', 'secret', 'pin', 'ssn', 'national_id', 'id_number', 'credit_card', 'card_number', 'cvv', 'iban', 'account_number'];
    return sensitive.some(s => type.toLowerCase().includes(s));
  }

  private isProviderLikelyOutsideAlgeria(provider: string): boolean {
    const algeriaProviders = ['algerie telecom', 'atif', 'dzair'];
    const lower = provider.toLowerCase();
    return !algeriaProviders.some(p => lower.includes(p));
  }

  private isMentionedInPolicy(resource: ResourceEvidence, policy: PolicyContactEvidence): boolean {
    // This is a heuristic - in reality you'd need policy text analysis
    // For now, return false to trigger review
    return false;
  }

  private registerCriterion(criterion: Criterion): void {
    this.criteriaRegistry.set(criterion.id, criterion);
  }

  getCriterion(id: string): Criterion | undefined {
    return this.criteriaRegistry.get(id);
  }

  getCriteriaForProfile(profile: AssessmentProfile): Criterion[] {
    return Array.from(this.criteriaRegistry.values()).filter(c => c.profile === profile);
  }

  evaluate(input: EvaluationInput): EvaluationOutput {
    const criteria = this.getCriteriaForProfile(input.profile);
    const findings: EvaluatedFinding[] = [];

    for (const criterion of criteria) {
      if (!criterion.appliesWhen(input.evidence)) continue;

      try {
        const result = criterion.evaluate(input.evidence);
        findings.push({
          criterionId: criterion.id,
          profile: input.profile,
          status: result.status,
          title: criterion.title,
          description: criterion.explanation,
          affectedResources: result.affectedResources,
          evidence: result.evidence,
          explanation: criterion.explanation,
          whyItMatters: criterion.whyItMatters,
          recommendation: criterion.recommendation,
          legalRef: criterion.legalRef,
          legalReviewStatus: criterion.legalReviewStatus,
          needsLegalValidation: criterion.needsLegalValidation,
          classificationConfidence: criterion.automationConfidence,
          observedAt: input.evidence.observedAt,
        });
      } catch (err) {
        this.logger.warn(`Criterion ${criterion.id} evaluation failed: ${(err as Error).message}`);
      }
    }

    return {
      findings,
      profile: input.profile,
      evaluatedAt: new Date().toISOString(),
    };
  }

  async buildEvidenceFromScan(scanId: string): Promise<ScanEvidence | null> {
    const scan = await this.prisma.scan.findUnique({
      where: { id: scanId },
      include: {
        website: true,
        events: {
          orderBy: { occurredAt: 'asc' },
        },
        trackers: { include: { tracker: true } },
        cookies: { include: { cookie: true } },
        consentEvents: true,
        findings: true,
      },
    });

    if (!scan) return null;

    // Get scanned domain for first-party detection
    const scannedDomain = scan.website?.domain ?? scan.website?.normalizedUrl?.replace(/^https?:\/\//, '').replace(/^www\./, '') ?? '';

    // Map events to evidence
    const resources: ResourceEvidence[] = [];
    const cookies: CookieEvidence[] = [];
    const phasesRun: ('A' | 'B' | 'C')[] = ['A'];
    const banner: BannerEvidence = {
      detected: false,
      cmpVendor: null,
      acceptButtonFound: false,
      rejectButtonFound: false,
      settingsButtonFound: false,
      rejectOnFirstLayer: false,
    };

    // Collect cookies set by domain for heuristic classification
    const cookiesSetByDomain = new Map<string, Set<string>>();
    for (const event of scan.events) {
      const meta = event.metadata as Record<string, unknown> | null;
      if (!meta) continue;
      if (event.type === 'COOKIE_DETECTED') {
        const domain = typeof meta.domain === 'string' ? meta.domain.toLowerCase() : '';
        const name = typeof meta.name === 'string' ? meta.name : '';
        if (domain && name) {
          if (!cookiesSetByDomain.has(domain)) cookiesSetByDomain.set(domain, new Set());
          cookiesSetByDomain.get(domain)!.add(name);
        }
      }
    }

    // Collect known tracker domains for heuristic
    const knownTrackerDomains = new Set<string>();

    for (const event of scan.events) {
      const meta = event.metadata as Record<string, unknown> | null;
      if (!meta) continue;

      const phase = this.determinePhase(event, scan.consentEvents);
      if (!phasesRun.includes(phase)) phasesRun.push(phase);

      if (event.type === 'NETWORK_REQUEST' || event.type === 'SCRIPT_DETECTED') {
        const url = typeof meta.url === 'string' ? meta.url : '';
        let hostname = typeof meta.hostname === 'string' ? meta.hostname : '';
        if (!hostname && url) {
          try { hostname = new URL(url).hostname; } catch { hostname = ''; }
        }
        if (!hostname) continue;

        const classification = this.classifyTechnology(hostname, url, {
          scannedDomain,
          knownTrackerDomains,
          cookiesSetByDomain,
        });
        
        // Track known tracker domains for heuristic
        if (classification.necessity === Necessity.NON_ESSENTIAL && classification.confidence === Confidence.HIGH) {
          knownTrackerDomains.add(hostname.toLowerCase());
        }
        
        const websiteDomain = scan.website?.domain?.replace(/^www\./, '') ?? '';
        const isFirstParty = classification.category === 'FIRST_PARTY';
        const isThirdParty = !isFirstParty && hostname !== websiteDomain;

        resources.push({
          url,
          domain: hostname,
          resourceType: typeof meta.resourceType === 'string' ? meta.resourceType : null,
          initiator: typeof meta.initiator === 'string' ? meta.initiator : null,
          thirdParty: isThirdParty,
          status: typeof meta.status === 'number' ? meta.status : 0,
          timestampOffsetMs: event.relativeTimeMs ?? 0,
          phase,
          classification,
        });
      } else if (event.type === 'COOKIE_DETECTED') {
        const name = typeof meta.name === 'string' ? meta.name : '';
        const domain = typeof meta.domain === 'string' ? meta.domain : '';
        if (!name || !domain) continue;

        const classification = this.classifyTechnology(domain, '', {
          scannedDomain,
          knownTrackerDomains,
          cookiesSetByDomain,
        });
        
        const websiteDomain = scan.website?.domain?.replace(/^www\./, '') ?? '';
        const isFirstParty = classification.category === 'FIRST_PARTY';
        const party = isFirstParty ? 'FIRST' : 'THIRD';

        cookies.push({
          name,
          domain,
          party,
          lifetime: typeof meta.expiration === 'string' ? 'PERSISTENT' : 'SESSION',
          expiresAt: typeof meta.expiration === 'string' ? meta.expiration : null,
          secure: Boolean(meta.secure),
          httpOnly: Boolean(meta.httpOnly),
          sameSite: typeof meta.sameSite === 'string' ? meta.sameSite : null,
          howSet: 'HTTP_HEADER', // Could be enhanced to detect JS-set
          firstPhaseSeen: phase,
          classification,
        });
      } else if (event.type === 'CONSENT_DETECTED' || event.type === 'CONSENT_CHANGED') {
        banner.detected = true;
        if (typeof meta.provider === 'string') banner.cmpVendor = meta.provider;
        if (meta.acceptButtonFound === true) banner.acceptButtonFound = true;
        if (meta.rejectButtonFound === true) banner.rejectButtonFound = true;
        if (meta.settingsButtonFound === true) banner.settingsButtonFound = true;
        if (meta.rejectOnFirstLayer === true) banner.rejectOnFirstLayer = true;
      }
    }

    // Forms would come from a separate scan or analysis
    const forms: FormEvidence[] = [];
    const piiIndicators: PiiIndicator[] = [];
    
    // Fetch trust signals for business email and policy URLs
    const businessSignals = scanId ? await this.prisma.businessSignal.findMany({
      where: { websiteId: scan.websiteId, scanId },
    }) : [];
    
    const businessEmailSignal = businessSignals.find(s => s.type === 'BUSINESS_EMAIL');
    const businessEmail = businessEmailSignal?.status === 'FOUND' 
      ? (businessEmailSignal.evidence as any)?.email ?? null 
      : null;
    
    const privacyPolicySignal = businessSignals.find(s => s.type === 'PRIVACY_POLICY');
    const privacyPolicyUrl = privacyPolicySignal?.status === 'FOUND' ? privacyPolicySignal.url ?? null : null;
    
    const privacyContactSignal = businessSignals.find(s => s.type === 'CONTACT');
    const privacyContact = privacyContactSignal?.status === 'FOUND' ? privacyContactSignal.url ?? null : null;

    const policyContact: PolicyContactEvidence = {
      privacyPolicyUrl,
      privacyContact,
      businessEmail,
      mentionsCookies: false,
      mentionsThirdParties: false,
      mentionsDataCollected: false,
      mentionsPurposes: false,
      mentionsVisitorRights: false,
      language: 'en',
    };

    // Technologies from trackers
    const technologies: TechnologyClassification[] = scan.trackers.map(t => ({
      provider: t.tracker.provider,
      product: t.tracker.product,
      category: t.tracker.category ?? 'UNKNOWN',
      necessity: Necessity.NON_ESSENTIAL, // Would be enhanced with proper classification
      purposeCategory: t.tracker.category ?? 'UNKNOWN',
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidence: Confidence.HIGH,
    }));

    return {
      scanId: scan.id,
      websiteId: scan.websiteId,
      observedAt: scan.createdAt.toISOString(),
      phasesRun,
      scannerVersion: '1.0.0',
      resources,
      cookies,
      technologies,
      banner,
      forms,
      piiIndicators,
      policyContact,
    };
  }

  private determinePhase(event: { type: string; occurredAt: Date; relativeTimeMs: number | null; metadata: unknown }, consentEvents: Array<{ state: string; occurredAt: Date }>): 'A' | 'B' | 'C' {
    const grantedEvent = consentEvents.find(e => e.state === 'GRANTED');
    const rejectedEvent = consentEvents.find(e => e.state === 'REJECTED');

    if (!grantedEvent && !rejectedEvent) return 'A';

    const eventTime = event.occurredAt.getTime();
    
    if (grantedEvent && eventTime < grantedEvent.occurredAt.getTime()) return 'A';
    if (rejectedEvent && eventTime < rejectedEvent.occurredAt.getTime()) return 'A';
    
    if (rejectedEvent && eventTime >= rejectedEvent.occurredAt.getTime()) return 'B';
    if (grantedEvent && eventTime >= grantedEvent.occurredAt.getTime()) return 'C';
    
    return 'A';
  }

  private classifyTechnology(hostname: string, path: string, options: {
    scannedDomain?: string;
    knownTrackerDomains?: Set<string>;
    cookiesSetByDomain?: Map<string, Set<string>>;
  } = {}): TechnologyClassification {
    const classification = this.trackerClassifier.classify(hostname, path, options);
    return {
      provider: classification.provider,
      product: classification.product,
      category: classification.category,
      necessity: classification.necessity,
      purposeCategory: classification.purposeCategory,
      classificationBasis: classification.classificationBasis,
      confidence: classification.confidenceLevel,
    };
  }
}

export type { EvaluationInput } from './evidence-evaluation.types';