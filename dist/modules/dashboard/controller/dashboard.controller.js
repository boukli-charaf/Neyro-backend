"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "DashboardController", {
    enumerable: true,
    get: function() {
        return DashboardController;
    }
});
const _common = require("@nestjs/common");
const _dashboardservice = require("../services/dashboard.service");
const _dashboardquerydto = require("../dto/dashboard-query.dto");
const _startscandto = require("../dto/start-scan.dto");
const _resolvewebsitedto = require("../../websites/dto/resolve-website.dto");
const _currentuserdecorator = require("../../../shared/decorators/current-user.decorator");
const _requireauthdecorator = require("../../../shared/decorators/require-auth.decorator");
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
let DashboardController = class DashboardController {
    startScan(dto, userId) {
        return this.service.startScan(dto, userId);
    }
    addWebsite(dto, userId) {
        return this.service.addWebsite(dto.url, userId);
    }
    listWebsites(userId) {
        return this.service.listWebsites(userId);
    }
    getWebsite(userId, hostname) {
        return this.service.getWebsiteDashboard(hostname, userId);
    }
    listScans(userId, hostname, query) {
        return this.service.listScans(hostname, userId, query.page, query.limit);
    }
    getHealth(userId, hostname) {
        return this.service.getSiteHealth(hostname, userId);
    }
    getTrust(userId, hostname) {
        return this.service.getTrust(hostname, userId);
    }
    getScan(userId, scanId) {
        return this.service.getScanDetail(scanId, userId);
    }
    getScanProgress(userId, scanId) {
        return this.service.getScanProgress(scanId, userId);
    }
    getSubscription() {
        return this.service.getSubscription();
    }
    getQuota(userId) {
        return this.service.getQuota(userId);
    }
    claimScan(userId, scanId) {
        return this.service.claimScan(scanId, userId);
    }
    constructor(service){
        this.service = service;
    }
};
_ts_decorate([
    (0, _common.Post)('scans'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _common.Body)()),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _startscandto.StartScanDto === "undefined" ? Object : _startscandto.StartScanDto,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], DashboardController.prototype, "startScan", null);
_ts_decorate([
    (0, _common.Post)('websites'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _common.Body)()),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _resolvewebsitedto.ResolveWebsiteDto === "undefined" ? Object : _resolvewebsitedto.ResolveWebsiteDto,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], DashboardController.prototype, "addWebsite", null);
_ts_decorate([
    (0, _common.Get)('websites'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], DashboardController.prototype, "listWebsites", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], DashboardController.prototype, "getWebsite", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/scans'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_param(2, (0, _common.Query)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        typeof _dashboardquerydto.DashboardQueryDto === "undefined" ? Object : _dashboardquerydto.DashboardQueryDto
    ]),
    _ts_metadata("design:returntype", void 0)
], DashboardController.prototype, "listScans", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/health'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], DashboardController.prototype, "getHealth", null);
_ts_decorate([
    (0, _common.Get)('websites/:hostname/trust'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], DashboardController.prototype, "getTrust", null);
_ts_decorate([
    (0, _common.Get)('scans/:scanId'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('scanId', _common.ParseUUIDPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], DashboardController.prototype, "getScan", null);
_ts_decorate([
    (0, _common.Get)('scans/:scanId/progress'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('scanId', _common.ParseUUIDPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], DashboardController.prototype, "getScanProgress", null);
_ts_decorate([
    (0, _common.Get)('subscription'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", []),
    _ts_metadata("design:returntype", void 0)
], DashboardController.prototype, "getSubscription", null);
_ts_decorate([
    (0, _common.Get)('quota'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], DashboardController.prototype, "getQuota", null);
_ts_decorate([
    (0, _common.Post)('scans/:scanId/claim'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('scanId', _common.ParseUUIDPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", void 0)
], DashboardController.prototype, "claimScan", null);
DashboardController = _ts_decorate([
    (0, _common.Controller)({
        path: 'dashboard',
        version: '1'
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _dashboardservice.DashboardService === "undefined" ? Object : _dashboardservice.DashboardService
    ])
], DashboardController);

//# sourceMappingURL=dashboard.controller.js.map