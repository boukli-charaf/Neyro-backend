"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "WebsitesController", {
    enumerable: true,
    get: function() {
        return WebsitesController;
    }
});
const _common = require("@nestjs/common");
const _websiteservice = require("../services/website.service");
const _resolvewebsitedto = require("../dto/resolve-website.dto");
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
let WebsitesController = class WebsitesController {
    resolve(dto) {
        return this.websiteService.resolve(dto);
    }
    constructor(websiteService){
        this.websiteService = websiteService;
    }
};
_ts_decorate([
    (0, _common.Post)('resolve'),
    _ts_param(0, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _resolvewebsitedto.ResolveWebsiteDto === "undefined" ? Object : _resolvewebsitedto.ResolveWebsiteDto
    ]),
    _ts_metadata("design:returntype", void 0)
], WebsitesController.prototype, "resolve", null);
WebsitesController = _ts_decorate([
    (0, _common.Controller)({
        path: '/extension/websites',
        version: '1'
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _websiteservice.WebsiteService === "undefined" ? Object : _websiteservice.WebsiteService
    ])
], WebsitesController);

//# sourceMappingURL=websites.controller.js.map