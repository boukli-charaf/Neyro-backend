import { Injectable } from '@nestjs/common';

export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

export interface PillarScore {
  score: number | null;
  checked: boolean;
  weight: number;
  label: string;
  details?: Record<string, unknown>;
}

export interface CompositeScoreInput {
  trust: PillarScore;
  seo: PillarScore;
  tracking: PillarScore;
  privacyConsent: PillarScore;
}

export interface CompositeScoreOutput {
  overallScore: number;
  overallGrade: Grade;
  scoreVersion: string;
  pillarBreakdown: {
    trust: PillarScore & { weightedScore: number };
    seo: PillarScore & { weightedScore: number };
    tracking: PillarScore & { weightedScore: number };
    privacyConsent: PillarScore & { weightedScore: number };
  };
  weightRedistribution: {
    originalWeights: number;
    effectiveWeights: number;
    redistributed: boolean;
    weightDetails: Record<string, { original: number; effective: number; checked: boolean }>;
  };
  penaltyBreakdown: Array<{
    pillar: string;
    penalty: number;
    reason: string;
  }>;
  formula: {
    description: string;
    weights: Record<string, number>;
    note: string;
  };
}

const DEFAULT_WEIGHTS = {
  trust: 25,           // Legal pages, contact info, HTTPS, business signals
  seo: 15,             // Technical SEO, content, structure
  tracking: 20,        // Third-party exposure, tracker count, categories
  privacyConsent: 40,  // Consent banner, pre-consent tracking, cookie compliance
} as const;

// Calibrated against the Chapter 5 eval (20 real sites): clean sites reach
// ~90, typical small-business sites with light tracking land in C/D, and F is
// reserved for heavy unconsented tracking.
const GRADE_BANDS: Array<{ min: number; grade: Grade }> = [
  { min: 90, grade: 'A' },
  { min: 75, grade: 'B' },
  { min: 60, grade: 'C' },
  { min: 45, grade: 'D' },
  { min: 0, grade: 'F' },
];

@Injectable()
export class CompositeScoringService {
  compute(input: CompositeScoreInput): CompositeScoreOutput {
    const pillars = {
      trust: { ...input.trust, weight: input.trust.weight ?? DEFAULT_WEIGHTS.trust },
      seo: { ...input.seo, weight: input.seo.weight ?? DEFAULT_WEIGHTS.seo },
      tracking: { ...input.tracking, weight: input.tracking.weight ?? DEFAULT_WEIGHTS.tracking },
      privacyConsent: { ...input.privacyConsent, weight: input.privacyConsent.weight ?? DEFAULT_WEIGHTS.privacyConsent },
    };

    // Identify checked vs unchecked pillars
    const checkedPillars = Object.entries(pillars).filter(([, p]) => p.checked);
    const uncheckedPillars = Object.entries(pillars).filter(([, p]) => !p.checked);

    // Redistribute weights from unchecked pillars proportionally among checked ones
    const totalCheckedWeight = checkedPillars.reduce((sum, [, p]) => sum + p.weight, 0);
    const totalOriginalWeight = Object.values(pillars).reduce((sum, p) => sum + p.weight, 0);

    let redistributed = false;
    const effectiveWeights: Record<string, number> = {};
    const weightDetails: Record<string, { original: number; effective: number; checked: boolean }> = {};

    for (const [key, pillar] of Object.entries(pillars)) {
      weightDetails[key] = {
        original: pillar.weight,
        effective: 0,
        checked: pillar.checked,
      };
      if (pillar.checked && totalCheckedWeight > 0) {
        if (uncheckedPillars.length > 0) {
          // Proportionally redistribute only when some pillars are unchecked
          effectiveWeights[key] = (pillar.weight / totalCheckedWeight) * 100;
          redistributed = true;
        } else {
          // All pillars checked - use original weights
          effectiveWeights[key] = pillar.weight;
        }
        weightDetails[key].effective = effectiveWeights[key];
      } else if (pillar.checked) {
        effectiveWeights[key] = pillar.weight;
        weightDetails[key].effective = effectiveWeights[key];
      } else {
        effectiveWeights[key] = 0;
        weightDetails[key].effective = 0;
      }
    }

    // Compute weighted score
    let weightedSum = 0;
    let totalEffectiveWeight = 0;
    const penaltyBreakdown: Array<{ pillar: string; penalty: number; reason: string }> = [];

    // For score calculation, use proportional weights (normalized to 100)
    // For output, totalEffectiveWeight = sum of original weights of checked pillars
    const outputTotalWeight = checkedPillars.reduce((sum, [, p]) => sum + p.weight, 0);

    for (const [key, pillar] of Object.entries(pillars)) {
      const proportionalWeight = effectiveWeights[key];
      if (!pillar.checked || pillar.score === null) {
        // Unchecked pillar - no contribution to score, no penalty
        continue;
      }

      const pillarScore = Math.max(0, Math.min(100, pillar.score));
      const pillarPenalty = 100 - pillarScore;
      weightedSum += pillarScore * proportionalWeight;
      totalEffectiveWeight += proportionalWeight;

      if (pillarPenalty > 0) {
        penaltyBreakdown.push({
          pillar: pillar.label,
          penalty: Math.round(pillarPenalty * (proportionalWeight / 100)),
          reason: this.getPenaltyReason(key, pillarPenalty, pillar.details),
        });
      }
    }

    const overallScore = totalEffectiveWeight > 0
      ? Math.round(weightedSum / totalEffectiveWeight)
      : 0;

    const overallGrade = this.grade(overallScore);

    // Build pillar breakdown with weighted scores
    const pillarBreakdown = {
      trust: { ...pillars.trust, weightedScore: Math.round((pillars.trust.score ?? 0) * effectiveWeights.trust / 100) },
      seo: { ...pillars.seo, weightedScore: Math.round((pillars.seo.score ?? 0) * effectiveWeights.seo / 100) },
      tracking: { ...pillars.tracking, weightedScore: Math.round((pillars.tracking.score ?? 0) * effectiveWeights.tracking / 100) },
      privacyConsent: { ...pillars.privacyConsent, weightedScore: Math.round((pillars.privacyConsent.score ?? 0) * effectiveWeights.privacyConsent / 100) },
    };

    return {
      overallScore,
      overallGrade,
      scoreVersion: '3.1.0',
      pillarBreakdown,
      weightRedistribution: {
        originalWeights: totalOriginalWeight,
        effectiveWeights: outputTotalWeight,
        redistributed,
        weightDetails,
      },
      penaltyBreakdown,
      formula: {
        description: 'Composite score is a weighted average of four pillars. Weights are redistributed proportionally when a pillar is unavailable.',
        weights: DEFAULT_WEIGHTS,
        note: redistributed 
          ? `Weights redistributed: ${Object.entries(weightDetails).filter(([,d]) => !d.checked).map(([k])=>k).join(', ')} unavailable. Effective weights: ${Object.entries(weightDetails).filter(([,d]) => d.checked).map(([k,d])=> `${k}=${Math.round(d.effective)}`).join(', ')}`
          : 'All pillars available, using default weights.',
      },
    };
  }

  private grade(score: number): Grade {
    for (const band of GRADE_BANDS) {
      if (score >= band.min) return band.grade;
    }
    return 'F';
  }

  private getPenaltyReason(pillar: string, penalty: number, details?: Record<string, unknown>): string {
    if (penalty >= 40) return 'Critical issues found';
    if (penalty >= 25) return 'Multiple high-severity issues';
    if (penalty >= 15) return 'Several medium-severity issues';
    if (penalty >= 5) return 'Minor issues detected';
    return 'Good';
  }

  // Helper to create pillar input from raw scores
  static createPillar(
    label: string,
    weight: number,
    score: number | null,
    checked: boolean,
    details?: Record<string, unknown>
  ): PillarScore {
    return { label, weight, score, checked, details };
  }
}