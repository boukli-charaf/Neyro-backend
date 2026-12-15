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
    get EventBatchDto () {
        return EventBatchDto;
    },
    get ExtensionScanEventDto () {
        return ExtensionScanEventDto;
    }
});
const _classtransformer = require("class-transformer");
const _classvalidator = require("class-validator");
const _scanconstants = require("../../utils/scan.constants");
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
let ExtensionScanEventDto = class ExtensionScanEventDto {
};
_ts_decorate([
    (0, _classvalidator.IsString)(),
    (0, _classvalidator.MaxLength)(128),
    _ts_metadata("design:type", String)
], ExtensionScanEventDto.prototype, "clientEventId", void 0);
_ts_decorate([
    (0, _classvalidator.IsEnum)(_scanconstants.ExtensionEventType),
    _ts_metadata("design:type", typeof _scanconstants.ExtensionEventType === "undefined" ? Object : _scanconstants.ExtensionEventType)
], ExtensionScanEventDto.prototype, "type", void 0);
_ts_decorate([
    (0, _classvalidator.IsDateString)(),
    _ts_metadata("design:type", String)
], ExtensionScanEventDto.prototype, "timestamp", void 0);
_ts_decorate([
    (0, _classvalidator.IsOptional)(),
    (0, _classvalidator.IsInt)(),
    _ts_metadata("design:type", Number)
], ExtensionScanEventDto.prototype, "relativeTimeMs", void 0);
_ts_decorate([
    (0, _classvalidator.IsObject)(),
    _ts_metadata("design:type", typeof Record === "undefined" ? Object : Record)
], ExtensionScanEventDto.prototype, "data", void 0);
let EventBatchDto = class EventBatchDto {
};
_ts_decorate([
    (0, _classvalidator.ValidateNested)({
        each: true
    }),
    (0, _classtransformer.Type)(()=>ExtensionScanEventDto),
    (0, _classvalidator.ArrayMinSize)(1),
    (0, _classvalidator.ArrayMaxSize)(_scanconstants.MAX_EVENT_BATCH_SIZE),
    _ts_metadata("design:type", Array)
], EventBatchDto.prototype, "events", void 0);

//# sourceMappingURL=event-batch.dto.js.map