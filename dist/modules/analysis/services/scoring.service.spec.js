"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _scoringservice = require("./scoring.service");
describe('ScoringService', ()=>{
    const service = new _scoringservice.ScoringService();
    it('returns A for score >= 90 with no findings', ()=>{
        const result = service.compute({
            findings: [],
            trackersBeforeConsent: 0
        });
        expect(result.score).toBe(100);
        expect(result.grade).toBe('A');
    });
    it('deducts penalty per severity', ()=>{
        const result = service.compute({
            findings: [
                {
                    severity: 'CRITICAL'
                },
                {
                    severity: 'HIGH'
                },
                {
                    severity: 'MEDIUM'
                },
                {
                    severity: 'LOW'
                }
            ],
            trackersBeforeConsent: 0
        });
        expect(result.score).toBe(100 - (25 + 15 + 8 + 3));
        expect(result.grade).toBe('E');
    });
    it('adds extra penalty for trackers before consent', ()=>{
        const result = service.compute({
            findings: [
                {
                    severity: 'HIGH'
                }
            ],
            trackersBeforeConsent: 1
        });
        expect(result.score).toBe(100 - 15 - 10);
        expect(result.grade).toBe('C');
    });
    it('clamps score to 0 minimum', ()=>{
        const result = service.compute({
            findings: [
                {
                    severity: 'CRITICAL'
                },
                {
                    severity: 'CRITICAL'
                },
                {
                    severity: 'CRITICAL'
                },
                {
                    severity: 'CRITICAL'
                },
                {
                    severity: 'CRITICAL'
                }
            ],
            trackersBeforeConsent: 10
        });
        expect(result.score).toBe(0);
        expect(result.grade).toBe('F');
    });
    it('returns F for score below 40', ()=>{
        const result = service.compute({
            findings: [
                {
                    severity: 'HIGH'
                },
                {
                    severity: 'HIGH'
                }
            ],
            trackersBeforeConsent: 0
        });
        expect(result.score).toBe(70);
        expect(result.grade).toBe('C');
    });
});

//# sourceMappingURL=scoring.service.spec.js.map