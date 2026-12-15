"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TrackerController", {
    enumerable: true,
    get: function() {
        return TrackerController;
    }
});
const _common = require("@nestjs/common");
const _trackerservice = require("../services/tracker.service");
const _trackerquerydto = require("../dto/tracker-query.dto");
const _scanrepository = require("../../scans/repositories/scan.repository");
const _domainexceptions = require("../../../shared/exceptions/domain.exceptions");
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
let TrackerController = class TrackerController {
    async findAll(scanId, query, userId) {
        const scan = await this.scanRepository.findByIdAndOwner(scanId, userId);
        if (!scan) {
            throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        }
        return this.trackerService.findForScan(scanId, query);
    }
    constructor(trackerService, scanRepository){
        this.trackerService = trackerService;
        this.scanRepository = scanRepository;
    }
};
_ts_decorate([
    (0, _common.Get)(),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _common.Param)('scanId', _common.ParseUUIDPipe)),
    _ts_param(1, (0, _common.Query)()),
    _ts_param(2, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        typeof _trackerquerydto.TrackerQueryDto === "undefined" ? Object : _trackerquerydto.TrackerQueryDto,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], TrackerController.prototype, "findAll", null);
TrackerController = _ts_decorate([
    (0, _common.Controller)('extension/scans/:scanId/trackers'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _trackerservice.TrackerService === "undefined" ? Object : _trackerservice.TrackerService,
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository
    ])
], TrackerController);

//# sourceMappingURL=tracker.controller.js.map