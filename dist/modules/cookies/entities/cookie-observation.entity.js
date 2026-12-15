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
    get CookieConsentRelation () {
        return CookieConsentRelation;
    },
    get CookieObservation () {
        return CookieObservation;
    },
    get CookieSameSite () {
        return CookieSameSite;
    },
    get CookieType () {
        return CookieType;
    }
});
let CookieObservation = class CookieObservation {
};
var CookieType = /*#__PURE__*/ function(CookieType) {
    CookieType["NECESSARY"] = "NECESSARY";
    CookieType["ANALYTICS"] = "ANALYTICS";
    CookieType["ADVERTISING"] = "ADVERTISING";
    CookieType["FUNCTIONAL"] = "FUNCTIONAL";
    CookieType["UNKNOWN"] = "UNKNOWN";
    return CookieType;
}({});
var CookieSameSite = /*#__PURE__*/ function(CookieSameSite) {
    CookieSameSite["STRICT"] = "STRICT";
    CookieSameSite["LAX"] = "LAX";
    CookieSameSite["NONE"] = "NONE";
    CookieSameSite["UNKNOWN"] = "UNKNOWN";
    return CookieSameSite;
}({});
var CookieConsentRelation = /*#__PURE__*/ function(CookieConsentRelation) {
    CookieConsentRelation["BEFORE_CONSENT"] = "BEFORE_CONSENT";
    CookieConsentRelation["AFTER_CONSENT"] = "AFTER_CONSENT";
    CookieConsentRelation["CONSENT_UNKNOWN"] = "CONSENT_UNKNOWN";
    return CookieConsentRelation;
}({});

//# sourceMappingURL=cookie-observation.entity.js.map