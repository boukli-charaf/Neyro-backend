"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ThirdPartiesController", {
    enumerable: true,
    get: function() {
        return ThirdPartiesController;
    }
});
const _common = require("@nestjs/common");
const _thirdpartyinventoryservice = require("../services/third-party-inventory.service");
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
let ThirdPartiesController = class ThirdPartiesController {
    async findByScan(userId, scanId, category) {
        const scan = await this.scans.findByIdAndOwner(scanId, userId);
        if (!scan) {
            throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        }
        if (category) {
            return this.inventory.getByCategory(scanId, category);
        }
        return this.inventory.getInventory(scanId);
    }
    constructor(inventory, scans){
        this.inventory = inventory;
        this.scans = scans;
    }
};
_ts_decorate([
    (0, _common.Get)(':scanId'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('scanId')),
    _ts_param(2, (0, _common.Query)('category')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object,
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], ThirdPartiesController.prototype, "findByScan", null);
ThirdPartiesController = _ts_decorate([
    (0, _common.Controller)({
        path: 'third-parties',
        version: '1'
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _thirdpartyinventoryservice.ThirdPartyInventoryService === "undefined" ? Object : _thirdpartyinventoryservice.ThirdPartyInventoryService,
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository
    ])
], ThirdPartiesController);

//# sourceMappingURL=third-parties.controller.js.map