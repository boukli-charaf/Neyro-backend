import { Injectable } from '@nestjs/common';

export type Grade = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface ScoreInput {
  findings: Array<{ severity: string }>;
  trackersBeforeConsent: number;
}

const SEVERITY_PENALTY: Record<string, number> = {
  CRITICAL: 25,
  HIGH: 15,
  MEDIUM: 8,
  LOW: 3,
  INFO: 0,
};

@Injectable()
export class ScoringService {
  compute(input: ScoreInput): { score: number; grade: Grade } {
    let penalty = 0;
    for (const f of input.findings) {
      penalty += SEVERITY_PENALTY[f.severity] ?? 0;
    }
    if (input.trackersBeforeConsent > 0) {
      penalty += 10;
    }

    const score = Math.max(0, Math.min(100, 100 - penalty));
    return { score, grade: this.grade(score) };
  }

  private grade(score: number): Grade {
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 55) return 'D';
    if (score >= 40) return 'E';
    return 'F';
  }
}
