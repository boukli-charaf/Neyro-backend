"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CookieService", {
    enumerable: true,
    get: function() {
        return CookieService;
    }
});
const _common = require("@nestjs/common");
const _cookieclassifierservice = require("./cookie-classifier.service");
const _cookierepository = require("../repositories/cookie.repository");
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
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}
let CookieService = class CookieService {
    async findByScanId(scanId, page, limit, query) {
        const observations = await this.cookies.findByScanId(scanId, page, limit, {
            type: query.type,
            domain: query.domain,
            consentRelation: query.consentState
        });
        return observations.map((obs)=>this.applyClassification(obs));
    }
    async countByScan(scanId, query) {
        return this.cookies.countByScan(scanId, {
            type: query.type,
            domain: query.domain,
            consentRelation: query.consentState
        });
    }
    async ingestObservation(scanId, input) {
        const entity = await this.cookies.upsertFromObservation(scanId, input);
        return this.applyClassification(entity);
    }
    applyClassification(entity) {
        const classifiedType = this.classifier.classify(entity);
        if (classifiedType !== _cookieobservationentity.CookieType.UNKNOWN) {
            entity.type = classifiedType;
        }
        return entity;
    }
    constructor(cookies, classifier){
        this.cookies = cookies;
        this.classifier = classifier;
        this.logger = new _common.Logger(CookieService.name);
    }
};
CookieService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _cookierepository.CookieRepository === "undefined" ? Object : _cookierepository.CookieRepository,
        typeof _cookieclassifierservice.CookieClassifierService === "undefined" ? Object : _cookieclassifierservice.CookieClassifierService
    ])
], CookieService);

//# sourceMappingURL=cookie.service.js.map