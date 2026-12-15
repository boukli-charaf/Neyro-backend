"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CreateScanDto", {
    enumerable: true,
    get: function() {
        return CreateScanDto;
    }
});
const _classtransformer = require("class-transformer");
const _classvalidator = require("class-validator");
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
let BrowserInfoDto = class BrowserInfoDto {
};
_ts_decorate([
    (0, _classvalidator.IsOptional)(),
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.MaxLength)(64),
    _ts_metadata("design:type", String)
], BrowserInfoDto.prototype, "name", void 0);
_ts_decorate([
    (0, _classvalidator.IsOptional)(),
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.MaxLength)(32),
    _ts_metadata("design:type", String)
], BrowserInfoDto.prototype, "version", void 0);
let CreateScanDto = class CreateScanDto {
};
_ts_decorate([
    (0, _classvalidator.IsUUID)(),
    _ts_metadata("design:type", String)
], CreateScanDto.prototype, "websiteId", void 0);
_ts_decorate([
    (0, _classvalidator.IsUrl)({
        protocols: [
            'http',
            'https'
        ],
        require_protocol: true
    }),
    (0, _classvalidator.MaxLength)(2048),
    _ts_metadata("design:type", String)
], CreateScanDto.prototype, "url", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.MaxLength)(512),
    _ts_metadata("design:type", String)
], CreateScanDto.prototype, "origin", void 0);
_ts_decorate([
    (0, _classvalidator.IsOptional)(),
    (0, _classvalidator.ValidateNested)(),
    (0, _classtransformer.Type)(()=>BrowserInfoDto),
    _ts_metadata("design:type", typeof BrowserInfoDto === "undefined" ? Object : BrowserInfoDto)
], CreateScanDto.prototype, "browser", void 0);
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.MaxLength)(32),
    _ts_metadata("design:type", String)
], CreateScanDto.prototype, "extensionVersion", void 0);

//# sourceMappingURL=create-scan.dto.js.map