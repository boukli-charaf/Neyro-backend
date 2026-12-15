"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "QuickCheckController", {
    enumerable: true,
    get: function() {
        return QuickCheckController;
    }
});
const _common = require("@nestjs/common");
const _currentuserdecorator = require("../../shared/decorators/current-user.decorator");
const _quickcheckservice = require("./services/quick-check.service");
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
function _ts_param(paramIndex, decorator) {
    return function(target, key) {
        decorator(target, key, paramIndex);
    };
}
let QuickCheckController = class QuickCheckController {
    key(userId, ip) {
        return userId ? `user:${userId}` : `ip:${ip}`;
    }
    async quickCheck(userId, ip, body) {
        if (!body?.url) {
            throw new _common.HttpException('url is required', _common.HttpStatus.BAD_REQUEST);
        }
        return this.service.run(body.url, this.key(userId, ip), userId);
    }
    async summary(userId, ip, scanId) {
        return this.service.summary(scanId, this.key(userId, ip));
    }
    constructor(service){
        this.service = service;
    }
};
_ts_decorate([
    (0, _common.Post)('quick-check'),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Ip)()),
    _ts_param(2, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], QuickCheckController.prototype, "quickCheck", null);
_ts_decorate([
    (0, _common.Get)('scans/:scanId/summary'),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Ip)()),
    _ts_param(2, (0, _common.Param)('scanId')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object,
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], QuickCheckController.prototype, "summary", null);
QuickCheckController = _ts_decorate([
    (0, _common.Controller)({
        path: 'extension',
        version: '1'
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _quickcheckservice.QuickCheckService === "undefined" ? Object : _quickcheckservice.QuickCheckService
    ])
], QuickCheckController);

//# sourceMappingURL=quick-check.controller.js.map