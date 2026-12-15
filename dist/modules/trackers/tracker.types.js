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
    get ClassificationBasis () {
        return ClassificationBasis;
    },
    get Confidence () {
        return Confidence;
    },
    get Necessity () {
        return Necessity;
    },
    get TrackerCategory () {
        return TrackerCategory;
    }
});
var TrackerCategory = /*#__PURE__*/ function(TrackerCategory) {
    TrackerCategory["ANALYTICS"] = "ANALYTICS";
    TrackerCategory["ADVERTISING"] = "ADVERTISING";
    TrackerCategory["SOCIAL"] = "SOCIAL";
    TrackerCategory["FUNCTIONAL"] = "FUNCTIONAL";
    TrackerCategory["OTHER"] = "OTHER";
    TrackerCategory["UNKNOWN"] = "UNKNOWN";
    // Essential categories for services that don't require consent
    TrackerCategory["SECURITY"] = "SECURITY";
    TrackerCategory["AUTH_SESSION"] = "AUTH_SESSION";
    TrackerCategory["PAYMENT"] = "PAYMENT";
    TrackerCategory["FRAUD_PROTECTION"] = "FRAUD_PROTECTION";
    TrackerCategory["CDN"] = "CDN";
    TrackerCategory["FONTS"] = "FONTS";
    TrackerCategory["MAPS"] = "MAPS";
    TrackerCategory["CHAT_WIDGET"] = "CHAT_WIDGET";
    TrackerCategory["LOAD_BALANCING"] = "LOAD_BALANCING";
    TrackerCategory["CRM"] = "CRM";
    TrackerCategory["CDP"] = "CDP";
    TrackerCategory["VIDEO"] = "VIDEO";
    // Infrastructure: third-party services that are not tracking (CDN, security, fonts)
    // These are listed for transparency but don't produce HIGH severity findings
    TrackerCategory["INFRASTRUCTURE"] = "INFRASTRUCTURE";
    // First-party: requests to the scanned site's own domain (including subdomains)
    // These are never tracking and never require consent
    TrackerCategory["FIRST_PARTY"] = "FIRST_PARTY";
    return TrackerCategory;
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

//# sourceMappingURL=tracker.types.js.map