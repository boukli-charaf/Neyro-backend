"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "LegalPagesController", {
    enumerable: true,
    get: function() {
        return LegalPagesController;
    }
});
const _common = require("@nestjs/common");
const _legalpagediscoveryservice = require("../services/legal-page-discovery.service");
const _currentuserdecorator = require("../../../shared/decorators/current-user.decorator");
const _requireauthdecorator = require("../../../shared/decorators/require-auth.decorator");
const _scanrepository = require("../../scans/repositories/scan.repository");
const _domainexceptions = require("../../../shared/exceptions/domain.exceptions");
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
let LegalPagesController = class LegalPagesController {
    async findByScan(userId, scanId) {
        const scan = await this.scans.findByIdAndOwner(scanId, userId);
        if (!scan) {
            throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        }
        await this.discovery.discoverFromScan(scanId);
        return this.discovery.findByScanId(scanId);
    }
    constructor(discovery, scans){
        this.discovery = discovery;
        this.scans = scans;
    }
};
_ts_decorate([
    (0, _common.Get)(':scanId'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('scanId')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], LegalPagesController.prototype, "findByScan", null);
LegalPagesController = _ts_decorate([
    (0, _common.Controller)({
        path: 'legal-pages',
        version: '1'
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _legalpagediscoveryservice.LegalPageDiscoveryService === "undefined" ? Object : _legalpagediscoveryservice.LegalPageDiscoveryService,
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository
    ])
], LegalPagesController);

//# sourceMappingURL=legal-pages.controller.js.map