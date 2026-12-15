import { ConsentState } from 'src/modules/scans/utils/scan.constants';

export enum AssessmentProfile {
  GDPR_EU = 'GDPR_EU',
  ALGERIA = 'ALGERIA',
}

export enum FindingStatus {
  OBSERVED = 'OBSERVED',
  REVIEW_RECOMMENDED = 'REVIEW_RECOMMENDED',
  POTENTIAL_CONCERN = 'POTENTIAL_CONCERN',
  POTENTIAL_NON_COMPLIANCE = 'POTENTIAL_NON_COMPLIANCE',
}

export enum Necessity {
  ESSENTIAL = 'ESSENTIAL',
  NON_ESSENTIAL = 'NON_ESSENTIAL',
  UNKNOWN = 'UNKNOWN',
}

export enum Confidence {
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
}

export enum ClassificationBasis {
  CATALOG_MATCH = 'CATALOG_MATCH',
  NAME_PATTERN = 'NAME_PATTERN',
  HEURISTIC = 'HEURISTIC',
}

export interface ResourceEvidence {
  url: string;
  domain: string;
  resourceType: string | null;
  initiator: string | null;
  thirdParty: boolean;
  status: number;
  timestampOffsetMs: number;
  phase: 'A' | 'B' | 'C';
  classification?: TechnologyClassification;
}

export interface CookieEvidence {
  name: string;
  domain: string;
  party: 'FIRST' | 'THIRD';
  lifetime: 'SESSION' | 'PERSISTENT';
  expiresAt: string | null;
  secure: boolean;
  httpOnly: boolean;
  sameSite: string | null;
  howSet: 'HTTP_HEADER' | 'JAVASCRIPT' | 'UNKNOWN';
  firstPhaseSeen: 'A' | 'B' | 'C';
  classification: TechnologyClassification;
}

export interface TechnologyClassification {
  provider: string;
  product: string;
  category: string;
  necessity: Necessity;
  purposeCategory: string;
  classificationBasis: ClassificationBasis;
  confidence: Confidence;
}

export interface BannerEvidence {
  detected: boolean;
  cmpVendor: string | null;
  acceptButtonFound: boolean;
  rejectButtonFound: boolean;
  settingsButtonFound: boolean;
  rejectOnFirstLayer: boolean;
}

export interface FormEvidence {
  pageUrl: string;
  actionHost: string;
  method: string;
  https: boolean;
  fields: Array<{ type: string; name: string }>;
  thirdPartyAction: boolean;
}

export interface PiiIndicator {
  pattern: 'EMAIL' | 'PHONE' | 'UNKNOWN';
  location: 'URL' | 'THIRD_PARTY_PARAM';
  redactedSample: string;
  confidence: Confidence;
}

export interface PolicyContactEvidence {
  privacyPolicyUrl: string | null;
  privacyContact: string | null;
  businessEmail: string | null;
  mentionsCookies: boolean;
  mentionsThirdParties: boolean;
  mentionsDataCollected: boolean;
  mentionsPurposes: boolean;
  mentionsVisitorRights: boolean;
  language: string;
}

export interface ScanEvidence {
  scanId: string;
  websiteId: string;
  observedAt: string;
  phasesRun: ('A' | 'B' | 'C')[];
  scannerVersion: string;
  resources: ResourceEvidence[];
  cookies: CookieEvidence[];
  technologies: TechnologyClassification[];
  banner: BannerEvidence;
  forms: FormEvidence[];
  piiIndicators: PiiIndicator[];
  policyContact: PolicyContactEvidence;
}

export interface Criterion {
  id: string;
  profile: AssessmentProfile;
  title: string;
  category: string;
  appliesWhen: (evidence: ScanEvidence) => boolean;
  evaluate: (evidence: ScanEvidence) => CriterionResult;
  explanation: string;
  whyItMatters: string;
  recommendation: string;
  legalRef: { law: string; article: string | null; sourceUrl: string | null };
  legalReviewStatus: 'UNREVIEWED' | 'REVIEWED';
  needsLegalValidation: boolean;
  automationConfidence: Confidence;
}

export interface CriterionResult {
  status: FindingStatus;
  affectedResources: Array<{ type: string; identifier: string }>;
  evidence: Record<string, unknown>;
}

export interface EvaluatedFinding {
  criterionId: string;
  profile: AssessmentProfile;
  status: FindingStatus;
  title: string;
  description: string;
  affectedResources: Array<{ type: string; identifier: string }>;
  evidence: Record<string, unknown>;
  explanation: string;
  whyItMatters: string;
  recommendation: string;
  legalRef: { law: string; article: string | null; sourceUrl: string | null };
  legalReviewStatus: 'UNREVIEWED' | 'REVIEWED';
  needsLegalValidation: boolean;
  classificationConfidence: Confidence;
  observedAt: string;
}

export interface LegacyFindingAdapter {
  mapLegacyFinding: (legacy: LegacyFinding) => EvaluatedFinding;
}

export interface LegacyFinding {
  type: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  title: string;
  description: string;
  detectedAt: Date;
  relatedTrackerId?: string;
  relatedCookieId?: string;
}

export interface EvaluationInput {
  evidence: ScanEvidence;
  profile: AssessmentProfile;
}

export interface EvaluationOutput {
  findings: EvaluatedFinding[];
  profile: AssessmentProfile;
  evaluatedAt: string;
}