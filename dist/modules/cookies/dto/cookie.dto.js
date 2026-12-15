"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CookieDto", {
    enumerable: true,
    get: function() {
        return CookieDto;
    }
});
const _cookieobservationentity = require("../entities/cookie-observation.entity");
let CookieDto = class CookieDto {
    static fromEntity(entity) {
        const dto = new CookieDto();
        dto.id = entity.id;
        dto.name = entity.name;
        dto.domain = entity.domain;
        dto.path = entity.path;
        dto.type = entity.type;
        dto.firstParty = entity.firstParty;
        dto.attributes = {
            secure: entity.secure,
            httpOnly: entity.httpOnly,
            sameSite: entity.sameSite ?? _cookieobservationentity.CookieSameSite.UNKNOWN
        };
        dto.timing = {
            firstObservedAt: entity.detectedAt.toISOString(),
            firstObservedRelativeMs: entity.firstObservedRelativeMs
        };
        dto.consent = {
            state: entity.consentRelation ?? _cookieobservationentity.CookieConsentRelation.CONSENT_UNKNOWN
        };
        return dto;
    }
};

//# sourceMappingURL=cookie.dto.js.map