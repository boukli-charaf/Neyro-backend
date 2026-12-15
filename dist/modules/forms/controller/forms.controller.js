"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "FormsController", {
    enumerable: true,
    get: function() {
        return FormsController;
    }
});
const _common = require("@nestjs/common");
const _formanalysisservice = require("../services/form-analysis.service");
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
let FormsController = class FormsController {
    async findByScan(userId, scanId) {
        const scan = await this.scans.findByIdAndOwner(scanId, userId);
        if (!scan) {
            throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        }
        return this.formAnalysis.getFormsForScan(scanId);
    }
    constructor(formAnalysis, scans){
        this.formAnalysis = formAnalysis;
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
], FormsController.prototype, "findByScan", null);
FormsController = _ts_decorate([
    (0, _common.Controller)({
        path: 'forms',
        version: '1'
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _formanalysisservice.FormAnalysisService === "undefined" ? Object : _formanalysisservice.FormAnalysisService,
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository
    ])
], FormsController);

//# sourceMappingURL=forms.controller.js.map