"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ScoringService", {
    enumerable: true,
    get: function() {
        return ScoringService;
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
const SEVERITY_PENALTY = {
    CRITICAL: 25,
    HIGH: 15,
    MEDIUM: 8,
    LOW: 3,
    INFO: 0
};
let ScoringService = class ScoringService {
    compute(input) {
        let penalty = 0;
        for (const f of input.findings){
            penalty += SEVERITY_PENALTY[f.severity] ?? 0;
        }
        if (input.trackersBeforeConsent > 0) {
            penalty += 10;
        }
        const score = Math.max(0, Math.min(100, 100 - penalty));
        return {
            score,
            grade: this.grade(score)
        };
    }
    grade(score) {
        if (score >= 90) return 'A';
        if (score >= 80) return 'B';
        if (score >= 70) return 'C';
        if (score >= 55) return 'D';
        if (score >= 40) return 'E';
        return 'F';
    }
};
ScoringService = _ts_decorate([
    (0, _common.Injectable)()
], ScoringService);

//# sourceMappingURL=scoring.service.js.map