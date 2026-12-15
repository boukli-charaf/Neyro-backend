"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CompositeScoringService", {
    enumerable: true,
    get: function() {
        return CompositeScoringService;
    }
});
const _common = require("@nestjs/common");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
const DEFAULT_WEIGHTS = {
    trust: 25,
    seo: 15,
    tracking: 20,
    privacyConsent: 40
};
// Calibrated against the Chapter 5 eval (20 real sites): clean sites reach
// ~90, typical small-business sites with light tracking land in C/D, and F is
// reserved for heavy unconsented tracking.
const GRADE_BANDS = [
    {
        min: 90,
        grade: 'A'
    },
    {
        min: 75,
        grade: 'B'
    },
    {
        min: 60,
        grade: 'C'
    },
    {
        min: 45,
        grade: 'D'
    },
    {
        min: 0,
        grade: 'F'
    }
];
let CompositeScoringService = class CompositeScoringService {
    compute(input) {
        const pillars = {
            trust: {
                ...input.trust,
                weight: input.trust.weight ?? DEFAULT_WEIGHTS.trust
            },
            seo: {
                ...input.seo,
                weight: input.seo.weight ?? DEFAULT_WEIGHTS.seo
            },
            tracking: {
                ...input.tracking,
                weight: input.tracking.weight ?? DEFAULT_WEIGHTS.tracking
            },
            privacyConsent: {
                ...input.privacyConsent,
                weight: input.privacyConsent.weight ?? DEFAULT_WEIGHTS.privacyConsent
            }
        };
        // Identify checked vs unchecked pillars
        const checkedPillars = Object.entries(pillars).filter(([, p])=>p.checked);
        const uncheckedPillars = Object.entries(pillars).filter(([, p])=>!p.checked);
        // Redistribute weights from unchecked pillars proportionally among checked ones
        const totalCheckedWeight = checkedPillars.reduce((sum, [, p])=>sum + p.weight, 0);
        const totalOriginalWeight = Object.values(pillars).reduce((sum, p)=>sum + p.weight, 0);
        let redistributed = false;
        const effectiveWeights = {};
        const weightDetails = {};
        for (const [key, pillar] of Object.entries(pillars)){
            weightDetails[key] = {
                original: pillar.weight,
                effective: 0,
                checked: pillar.checked
            };
            if (pillar.checked && totalCheckedWeight > 0) {
                if (uncheckedPillars.length > 0) {
                    // Proportionally redistribute only when some pillars are unchecked
                    effectiveWeights[key] = pillar.weight / totalCheckedWeight * 100;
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
        const penaltyBreakdown = [];
        // For score calculation, use proportional weights (normalized to 100)
        // For output, totalEffectiveWeight = sum of original weights of checked pillars
        const outputTotalWeight = checkedPillars.reduce((sum, [, p])=>sum + p.weight, 0);
        for (const [key, pillar] of Object.entries(pillars)){
            const proportionalWeight = effectiveWeights[key];
            if (!pillar.checked || pillar.score === null) {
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
                    reason: this.getPenaltyReason(key, pillarPenalty, pillar.details)
                });
            }
        }
        const overallScore = totalEffectiveWeight > 0 ? Math.round(weightedSum / totalEffectiveWeight) : 0;
        const overallGrade = this.grade(overallScore);
        // Build pillar breakdown with weighted scores
        const pillarBreakdown = {
            trust: {
                ...pillars.trust,
                weightedScore: Math.round((pillars.trust.score ?? 0) * effectiveWeights.trust / 100)
            },
            seo: {
                ...pillars.seo,
                weightedScore: Math.round((pillars.seo.score ?? 0) * effectiveWeights.seo / 100)
            },
            tracking: {
                ...pillars.tracking,
                weightedScore: Math.round((pillars.tracking.score ?? 0) * effectiveWeights.tracking / 100)
            },
            privacyConsent: {
                ...pillars.privacyConsent,
                weightedScore: Math.round((pillars.privacyConsent.score ?? 0) * effectiveWeights.privacyConsent / 100)
            }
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
                weightDetails
            },
            penaltyBreakdown,
            formula: {
                description: 'Composite score is a weighted average of four pillars. Weights are redistributed proportionally when a pillar is unavailable.',
                weights: DEFAULT_WEIGHTS,
                note: redistributed ? `Weights redistributed: ${Object.entries(weightDetails).filter(([, d])=>!d.checked).map(([k])=>k).join(', ')} unavailable. Effective weights: ${Object.entries(weightDetails).filter(([, d])=>d.checked).map(([k, d])=>`${k}=${Math.round(d.effective)}`).join(', ')}` : 'All pillars available, using default weights.'
            }
        };
    }
    grade(score) {
        for (const band of GRADE_BANDS){
            if (score >= band.min) return band.grade;
        }
        return 'F';
    }
    getPenaltyReason(pillar, penalty, details) {
        if (penalty >= 40) return 'Critical issues found';
        if (penalty >= 25) return 'Multiple high-severity issues';
        if (penalty >= 15) return 'Several medium-severity issues';
        if (penalty >= 5) return 'Minor issues detected';
        return 'Good';
    }
    // Helper to create pillar input from raw scores
    static createPillar(label, weight, score, checked, details) {
        return {
            label,
            weight,
            score,
            checked,
            details
        };
    }
};
CompositeScoringService = _ts_decorate([
    (0, _common.Injectable)()
], CompositeScoringService);

//# sourceMappingURL=composite-scoring.service.js.map