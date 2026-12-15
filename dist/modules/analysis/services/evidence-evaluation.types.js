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
    get AssessmentProfile () {
        return AssessmentProfile;
    },
    get ClassificationBasis () {
        return ClassificationBasis;
    },
    get Confidence () {
        return Confidence;
    },
    get FindingStatus () {
        return FindingStatus;
    },
    get Necessity () {
        return Necessity;
    }
});
var AssessmentProfile = /*#__PURE__*/ function(AssessmentProfile) {
    AssessmentProfile["GDPR_EU"] = "GDPR_EU";
    AssessmentProfile["ALGERIA"] = "ALGERIA";
    return AssessmentProfile;
}({});
var FindingStatus = /*#__PURE__*/ function(FindingStatus) {
    FindingStatus["OBSERVED"] = "OBSERVED";
    FindingStatus["REVIEW_RECOMMENDED"] = "REVIEW_RECOMMENDED";
    FindingStatus["POTENTIAL_CONCERN"] = "POTENTIAL_CONCERN";
    FindingStatus["POTENTIAL_NON_COMPLIANCE"] = "POTENTIAL_NON_COMPLIANCE";
    return FindingStatus;
}({});
var Necessity = /*#__PURE__*/ function(Necessity) {
    Necessity["ESSENTIAL"] = "ESSENTIAL";
    Necessity["NON_ESSENTIAL"] = "NON_ESSENTIAL";
    Necessity["UNKNOWN"] = "UNKNOWN";
    return Necessity;
}({});
var Confidence = /*#__PURE__*/ function(Confidence) {
    Confidence["HIGH"] = "HIGH";
    Confidence["MEDIUM"] = "MEDIUM";
    Confidence["LOW"] = "LOW";
    return Confidence;
}({});
var ClassificationBasis = /*#__PURE__*/ function(ClassificationBasis) {
    ClassificationBasis["CATALOG_MATCH"] = "CATALOG_MATCH";
    ClassificationBasis["NAME_PATTERN"] = "NAME_PATTERN";
    ClassificationBasis["HEURISTIC"] = "HEURISTIC";
    return ClassificationBasis;
}({});

//# sourceMappingURL=evidence-evaluation.types.js.map