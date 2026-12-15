"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _testing = require("@nestjs/testing");
const _compositescoringservice = require("./composite-scoring.service");
describe('CompositeScoringService', ()=>{
    let service;
    beforeEach(async ()=>{
        const module = await _testing.Test.createTestingModule({
            providers: [
                _compositescoringservice.CompositeScoringService
            ]
        }).compile();
        service = module.get(_compositescoringservice.CompositeScoringService);
    });
    const createPillar = (label, weight, score, checked, details)=>({
            label,
            weight,
            score,
            checked,
            details
        });
    describe('Weight renormalization', ()=>{
        it('should use default weights when all pillars checked', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 80, true),
                seo: createPillar('SEO', 15, 70, true),
                tracking: createPillar('Tracking', 20, 60, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 90, true)
            });
            expect(result.weightRedistribution.redistributed).toBe(false);
            expect(result.weightRedistribution.originalWeights).toBe(100);
            expect(result.weightRedistribution.effectiveWeights).toBe(100);
            // Check effective weights match original
            expect(result.weightRedistribution.weightDetails.trust.effective).toBe(25);
            expect(result.weightRedistribution.weightDetails.seo.effective).toBe(15);
            expect(result.weightRedistribution.weightDetails.tracking.effective).toBe(20);
            expect(result.weightRedistribution.weightDetails.privacyConsent.effective).toBe(40);
        });
        it('should redistribute weights when one pillar unchecked', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 80, true),
                seo: createPillar('SEO', 15, null, false),
                tracking: createPillar('Tracking', 20, 60, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 90, true)
            });
            expect(result.weightRedistribution.redistributed).toBe(true);
            expect(result.weightRedistribution.effectiveWeights).toBe(85); // 25+20+40
            // Weights should be proportional: 25/85*100, 20/85*100, 40/85*100
            expect(result.weightRedistribution.weightDetails.trust.effective).toBeCloseTo(29.4, 1);
            expect(result.weightRedistribution.weightDetails.tracking.effective).toBeCloseTo(23.5, 1);
            expect(result.weightRedistribution.weightDetails.privacyConsent.effective).toBeCloseTo(47.1, 1);
            expect(result.weightRedistribution.weightDetails.seo.effective).toBe(0);
            expect(result.weightRedistribution.weightDetails.seo.checked).toBe(false);
        });
        it('should redistribute weights when two pillars unchecked', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 80, true),
                seo: createPillar('SEO', 15, null, false),
                tracking: createPillar('Tracking', 20, null, false),
                privacyConsent: createPillar('Privacy & Consent', 40, 90, true)
            });
            expect(result.weightRedistribution.redistributed).toBe(true);
            expect(result.weightRedistribution.effectiveWeights).toBe(65); // 25+40
            // Weights should be proportional: 25/65*100, 40/65*100
            expect(result.weightRedistribution.weightDetails.trust.effective).toBeCloseTo(38.5, 1);
            expect(result.weightRedistribution.weightDetails.privacyConsent.effective).toBeCloseTo(61.5, 1);
        });
        it('should handle only one pillar checked', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, null, false),
                seo: createPillar('SEO', 15, null, false),
                tracking: createPillar('Tracking', 20, null, false),
                privacyConsent: createPillar('Privacy & Consent', 40, 90, true)
            });
            expect(result.weightRedistribution.redistributed).toBe(true);
            expect(result.weightRedistribution.effectiveWeights).toBe(40);
            expect(result.weightRedistribution.weightDetails.privacyConsent.effective).toBe(100); // Gets all weight
            expect(result.overallScore).toBe(90); // Should equal the single pillar score
        });
        it('should handle no pillars checked', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, null, false),
                seo: createPillar('SEO', 15, null, false),
                tracking: createPillar('Tracking', 20, null, false),
                privacyConsent: createPillar('Privacy & Consent', 40, null, false)
            });
            expect(result.overallScore).toBe(0);
            expect(result.overallGrade).toBe('F');
            expect(result.weightRedistribution.effectiveWeights).toBe(0);
        });
    });
    describe('Score calculation', ()=>{
        it('should compute weighted average correctly', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 80, true),
                seo: createPillar('SEO', 15, 70, true),
                tracking: createPillar('Tracking', 20, 60, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 90, true)
            });
            // (80*25 + 70*15 + 60*20 + 90*40) / 100 = (2000 + 1050 + 1200 + 3600) / 100 = 7850/100 = 78.5 -> 79
            expect(result.overallScore).toBe(79);
            expect(result.overallGrade).toBe('B');
        });
        it('should compute weighted average with redistributed weights', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 80, true),
                seo: createPillar('SEO', 15, null, false),
                tracking: createPillar('Tracking', 20, 60, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 90, true)
            });
            // Effective weights: trust=25/85*100=29.4, tracking=20/85*100=23.5, consent=40/85*100=47.1
            // (80*29.4 + 60*23.5 + 90*47.1) / 100 = (2352 + 1410 + 4239) / 100 = 8001/100 = 80.01 -> 80
            expect(result.overallScore).toBe(80);
            expect(result.overallGrade).toBe('B');
        });
    });
    describe('Grade bands', ()=>{
        it('should return A for score >= 90', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 90, true),
                seo: createPillar('SEO', 15, 90, true),
                tracking: createPillar('Tracking', 20, 90, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 90, true)
            });
            expect(result.overallGrade).toBe('A');
        });
        it('should return B for score >= 80', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 80, true),
                seo: createPillar('SEO', 15, 80, true),
                tracking: createPillar('Tracking', 20, 80, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 80, true)
            });
            expect(result.overallGrade).toBe('B');
        });
        it('should return C for score >= 70', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 70, true),
                seo: createPillar('SEO', 15, 70, true),
                tracking: createPillar('Tracking', 20, 70, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 70, true)
            });
            expect(result.overallGrade).toBe('C');
        });
        it('should return D for score >= 45', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 50, true),
                seo: createPillar('SEO', 15, 50, true),
                tracking: createPillar('Tracking', 20, 50, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 50, true)
            });
            expect(result.overallGrade).toBe('D');
        });
        it('should return F for score < 45', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 40, true),
                seo: createPillar('SEO', 15, 40, true),
                tracking: createPillar('Tracking', 20, 40, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 40, true)
            });
            expect(result.overallGrade).toBe('F');
        });
    });
    describe('Penalty breakdown', ()=>{
        it('should include penalty breakdown for low-scoring pillars', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 60, true, {
                    issues: [
                        'missing_privacy_policy'
                    ]
                }),
                seo: createPillar('SEO', 15, 80, true),
                tracking: createPillar('Tracking', 20, 90, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 70, true)
            });
            expect(result.penaltyBreakdown.length).toBeGreaterThan(0);
            const trustPenalty = result.penaltyBreakdown.find((p)=>p.pillar === 'Trust');
            expect(trustPenalty).toBeDefined();
            expect(trustPenalty.penalty).toBeGreaterThan(0);
        });
        it('should not include penalty for perfect pillars', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 100, true),
                seo: createPillar('SEO', 15, 100, true),
                tracking: createPillar('Tracking', 20, 100, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 100, true)
            });
            expect(result.penaltyBreakdown.length).toBe(0);
        });
    });
    describe('Formula documentation', ()=>{
        it('should include formula description and weights in output', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 80, true),
                seo: createPillar('SEO', 15, 70, true),
                tracking: createPillar('Tracking', 20, 60, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 90, true)
            });
            expect(result.formula).toBeDefined();
            expect(result.formula.description).toContain('weighted average');
            expect(result.formula.weights).toEqual({
                trust: 25,
                seo: 15,
                tracking: 20,
                privacyConsent: 40
            });
            expect(result.formula.note).toContain('All pillars available');
        });
        it('should note weight redistribution in formula', ()=>{
            const result = service.compute({
                trust: createPillar('Trust', 25, 80, true),
                seo: createPillar('SEO', 15, null, false),
                tracking: createPillar('Tracking', 20, 60, true),
                privacyConsent: createPillar('Privacy & Consent', 40, 90, true)
            });
            expect(result.formula.note).toContain('redistributed');
            expect(result.formula.note).toContain('seo');
        });
    });
});

//# sourceMappingURL=composite-scoring.service.spec.js.map