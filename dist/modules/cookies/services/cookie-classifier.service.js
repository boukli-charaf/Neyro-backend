"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CookieClassifierService", {
    enumerable: true,
    get: function() {
        return CookieClassifierService;
    }
});
const _common = require("@nestjs/common");
const _cookieobservationentity = require("../entities/cookie-observation.entity");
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
let CookieClassifierService = class CookieClassifierService {
    classify(cookie) {
        for (const rule of this.rules){
            if (rule.match(cookie)) {
                return rule.type;
            }
        }
        if (cookie.firstParty) {
            return _cookieobservationentity.CookieType.NECESSARY;
        }
        return _cookieobservationentity.CookieType.UNKNOWN;
    }
    classifyConsentRelation(cookie, consentGrantedAt) {
        if (!consentGrantedAt) {
            return _cookieobservationentity.CookieConsentRelation.CONSENT_UNKNOWN;
        }
        const cookieTime = cookie.detectedAt.getTime();
        const consentTime = consentGrantedAt.getTime();
        if (cookieTime < consentTime) {
            return _cookieobservationentity.CookieConsentRelation.BEFORE_CONSENT;
        }
        return _cookieobservationentity.CookieConsentRelation.AFTER_CONSENT;
    }
    constructor(){
        this.logger = new _common.Logger(CookieClassifierService.name);
        this.rules = [
            {
                match: (c)=>c.name === '_ga' || c.name === '_gid' || c.name === '_gat' || c.name === '_gac_' || /^_utm[a-z]?$/.test(c.name),
                type: _cookieobservationentity.CookieType.ANALYTICS
            },
            {
                match: (c)=>c.name === '_fbp' || c.name === '_fbc' || c.name.startsWith('_fbq') || c.name === 'muc_ads' || c.name === 'muc_uid',
                type: _cookieobservationentity.CookieType.ADVERTISING
            },
            {
                match: (c)=>c.name.startsWith('_pin_') || c.name === '_pinterest_sess' || c.name === 'pinterest_sec_id',
                type: _cookieobservationentity.CookieType.ADVERTISING
            },
            {
                match: (c)=>c.name === 'NID' || c.name.startsWith('_gcl_') || c.name === 'ads_prefs' || c.name === 'attn_',
                type: _cookieobservationentity.CookieType.ADVERTISING
            },
            {
                match: (c)=>c.name.startsWith('__stripe') || c.name === 'csrf' || c.name.startsWith('csrf_') || c.name === 'sessionid' || c.name === 'sid' || c.name === 'PHPSESSID',
                type: _cookieobservationentity.CookieType.NECESSARY
            },
            {
                match: (c)=>c.name.startsWith('lang') || c.name.startsWith('locale') || c.name.startsWith('theme') || c.name === 'tz',
                type: _cookieobservationentity.CookieType.FUNCTIONAL
            }
        ];
    }
};
CookieClassifierService = _ts_decorate([
    (0, _common.Injectable)()
], CookieClassifierService);

//# sourceMappingURL=cookie-classifier.service.js.map