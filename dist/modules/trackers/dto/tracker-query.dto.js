"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TrackerQueryDto", {
    enumerable: true,
    get: function() {
        return TrackerQueryDto;
    }
});
const _classvalidator = require("class-validator");
const _paginatedquerydto = require("../../../shared/dto/paginated-query.dto");
const _trackertypes = require("../tracker.types");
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
let TrackerQueryDto = class TrackerQueryDto extends _paginatedquerydto.PaginationQueryDto {
};
_ts_decorate([
    (0, _classvalidator.IsOptional)(),
    (0, _classvalidator.IsEnum)(_trackertypes.TrackerCategory),
    _ts_metadata("design:type", typeof _trackertypes.TrackerCategory === "undefined" ? Object : _trackertypes.TrackerCategory)
], TrackerQueryDto.prototype, "category", void 0);
_ts_decorate([
    (0, _classvalidator.IsOptional)(),
    (0, _classvalidator.IsEnum)([
        'BEFORE_CONSENT',
        'AFTER_CONSENT',
        'CONSENT_UNKNOWN'
    ]),
    _ts_metadata("design:type", String)
], TrackerQueryDto.prototype, "consentState", void 0);
_ts_decorate([
    (0, _classvalidator.IsOptional)(),
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.MaxLength)(128),
    _ts_metadata("design:type", String)
], TrackerQueryDto.prototype, "provider", void 0);

//# sourceMappingURL=tracker-query.dto.js.map