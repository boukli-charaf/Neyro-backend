"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
function _export(target, all) {
    for(var name in all)Object.defineProperty(target, name, {
        enumerable: true,
        get: Object.getOwnPropertyDescriptor(all, name).get
    });
}
_export(exports, {
    get LegacyFindingAdapterService () {
        return LegacyFindingAdapterService;
    },
    get createLegacyAdapter () {
        return createLegacyAdapter;
    }
});
const _common = require("@nestjs/common");
const _evidenceevaluationtypes = require("./evidence-evaluation.types");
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
let LegacyFindingAdapterService = class LegacyFindingAdapterService {
    mapLegacyFinding(legacy, profile = _evidenceevaluationtypes.AssessmentProfile.GDPR_EU) {
        const status = this.mapSeverityToStatus(legacy.severity);
        const criterionId = this.mapTypeToCriterionId(legacy.type, profile);
        return {
            criterionId,
            profile,
            status,
            title: legacy.title,
            description: legacy.description,
            affectedResources: this.extractResources(legacy),
            evidence: {
                legacy: true,
                originalType: legacy.type,
                originalSeverity: legacy.severity
            },
            explanation: legacy.description,
            whyItMatters: this.getWhyItMatters(legacy.type),
            recommendation: this.getRecommendation(legacy.type),
            legalRef: {
                law: 'GDPR',
                article: 'Art. 6(1)(a), Art. 7',
                sourceUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679'
            },
            legalReviewStatus: 'REVIEWED',
            needsLegalValidation: false,
            classificationConfidence: _evidenceevaluationtypes.Confidence.HIGH,
            observedAt: legacy.detectedAt.toISOString()
        };
    }
    mapSeverityToStatus(severity) {
        switch(severity){
            case 'CRITICAL':
                return _evidenceevaluationtypes.FindingStatus.POTENTIAL_NON_COMPLIANCE;
            case 'HIGH':
                return _evidenceevaluationtypes.FindingStatus.POTENTIAL_CONCERN;
            case 'MEDIUM':
                return _evidenceevaluationtypes.FindingStatus.REVIEW_RECOMMENDED;
            case 'LOW':
                return _evidenceevaluationtypes.FindingStatus.REVIEW_RECOMMENDED;
            case 'INFO':
                return _evidenceevaluationtypes.FindingStatus.OBSERVED;
            default:
                return _evidenceevaluationtypes.FindingStatus.OBSERVED;
        }
    }
    mapTypeToCriterionId(type, profile) {
        if (profile === _evidenceevaluationtypes.AssessmentProfile.ALGERIA) {
            const mapping = {
                'NO_CONSENT_MECHANISM': 'AL-01',
                'TRACKING_WITHOUT_CONSENT': 'AL-01',
                'TRACKING_BEFORE_CONSENT': 'AL-02',
                'TRACKER_AFTER_REJECT': 'AL-01',
                'NO_CONSENT_BANNER': 'AL-01',
                'MISSING_COOKIE_POLICY': 'AL-07',
                'MISSING_PRIVACY_POLICY': 'AL-07',
                'MISSING_TERMS': 'AL-07',
                'MISSING_PHONE': 'AL-09',
                'MISSING_ADDRESS': 'AL-09'
            };
            return mapping[type] ?? 'AL-01';
        }
        const mapping = {
            'NO_CONSENT_MECHANISM': 'GDPR-03',
            'TRACKING_WITHOUT_CONSENT': 'GDPR-01',
            'TRACKING_BEFORE_CONSENT': 'GDPR-01',
            'TRACKER_AFTER_REJECT': 'GDPR-02',
            'NO_CONSENT_BANNER': 'GDPR-03',
            'BANNER_REJECT_NOT_FIRST_LAYER': 'GDPR-04',
            'BANNER_UNEQUAL_PROMINENCE': 'GDPR-05',
            'MISSING_COOKIE_POLICY': 'GDPR-01',
            'MISSING_PRIVACY_POLICY': 'GDPR-01',
            'MISSING_TERMS': 'GDPR-01',
            'MISSING_PHONE': 'GDPR-01',
            'MISSING_ADDRESS': 'GDPR-01'
        };
        return mapping[type] ?? 'GDPR-01';
    }
    extractResources(legacy) {
        const resources = [];
        if (legacy.relatedTrackerId) {
            resources.push({
                type: 'tracker',
                identifier: legacy.relatedTrackerId
            });
        }
        if (legacy.relatedCookieId) {
            resources.push({
                type: 'cookie',
                identifier: legacy.relatedCookieId
            });
        }
        return resources;
    }
    getWhyItMatters(type) {
        const messages = {
            'NO_CONSENT_MECHANISM': 'Visitors should have a choice before tracking begins.',
            'TRACKING_WITHOUT_CONSENT': 'Tracking without consent may violate privacy regulations.',
            'TRACKING_BEFORE_CONSENT': 'Tracking before consent undermines the consent mechanism.',
            'TRACKER_AFTER_REJECT': 'Continuing tracking after rejection violates the visitor\'s choice.',
            'NO_CONSENT_BANNER': 'No banner means visitors cannot make an informed choice.'
        };
        return messages[type] ?? 'This finding may affect visitor privacy and compliance.';
    }
    getRecommendation(type) {
        const recommendations = {
            'NO_CONSENT_MECHANISM': 'Add a consent banner that blocks non-essential tracking until consent.',
            'TRACKING_WITHOUT_CONSENT': 'Configure CMP to block non-essential scripts until consent.',
            'TRACKING_BEFORE_CONSENT': 'Use prior-blocking or consent mode features in your CMP.',
            'TRACKER_AFTER_REJECT': 'Ensure "Reject All" stops all non-essential scripts.',
            'NO_CONSENT_BANNER': 'Add a consent banner if you use non-essential tracking.'
        };
        return recommendations[type] ?? 'Review the finding details and take appropriate action.';
    }
};
LegacyFindingAdapterService = _ts_decorate([
    (0, _common.Injectable)()
], LegacyFindingAdapterService);
function createLegacyAdapter(profile) {
    return {
        mapLegacyFinding: (legacy)=>{
            const service = new LegacyFindingAdapterService();
            return service.mapLegacyFinding(legacy, profile);
        }
    };
}

//# sourceMappingURL=legacy-finding-adapter.service.js.map