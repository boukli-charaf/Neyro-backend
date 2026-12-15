"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CookieQueryDto", {
    enumerable: true,
    get: function() {
        return CookieQueryDto;
    }
});
const _classvalidator = require("class-validator");
const _paginatedquerydto = require("../../../shared/dto/paginated-query.dto");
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
let CookieQueryDto = class CookieQueryDto extends _paginatedquerydto.PaginationQueryDto {
};
_ts_decorate([
    (0, _classvalidator.IsOptional)(),
    (0, _classvalidator.IsEnum)(_cookieobservationentity.CookieType),
    _ts_metadata("design:type", typeof _cookieobservationentity.CookieType === "undefined" ? Object : _cookieobservationentity.CookieType)
], CookieQueryDto.prototype, "type", void 0);
_ts_decorate([
    (0, _classvalidator.IsOptional)(),
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.MaxLength)(253),
    _ts_metadata("design:type", String)
], CookieQueryDto.prototype, "domain", void 0);
_ts_decorate([
    (0, _classvalidator.IsOptional)(),
    (0, _classvalidator.IsEnum)(_cookieobservationentity.CookieConsentRelation),
    _ts_metadata("design:type", typeof _cookieobservationentity.CookieConsentRelation === "undefined" ? Object : _cookieobservationentity.CookieConsentRelation)
], CookieQueryDto.prototype, "consentState", void 0);

//# sourceMappingURL=cookie-query.dto.js.map