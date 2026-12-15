"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ScanController", {
    enumerable: true,
    get: function() {
        return ScanController;
    }
});
const _common = require("@nestjs/common");
const _completescandto = require("../dto/complete-scan.dto");
const _createscandto = require("../dto/create-scan.dto");
const _eventbatchdto = require("../events/dto/event-batch.dto");
const _scanservice = require("../services/scan.service");
const _scanreadservice = require("../services/scan-read.service");
const _scananalysisservice = require("../../analysis/services/scan-analysis.service");
const _currentuserdecorator = require("../../../shared/decorators/current-user.decorator");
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
let ScanController = class ScanController {
    async create(dto, userId) {
        const scan = await this.scanService.createScan(dto, userId);
        return {
            scan: {
                id: scan.id,
                websiteId: scan.websiteId,
                status: scan.status,
                createdAt: scan.createdAt.toISOString()
            }
        };
    }
    async ingest(scanId, dto, userId) {
        const result = await this.scanService.ingestEvents(scanId, userId, dto);
        return result;
    }
    async status(scanId, userId) {
        return this.scanService.getStatus(scanId, userId);
    }
    async complete(scanId, dto, userId) {
        const scan = await this.scanService.completeScan(scanId, userId, dto);
        await this.analysis.analyze(scan.id);
        const finalized = await this.scanService.getOwnedScanOrThrow(scan.id, userId);
        return {
            scan: {
                id: finalized.id,
                status: finalized.status
            }
        };
    }
    async overview(scanId, userId) {
        return this.readService.getOverview(scanId, userId);
    }
    async timeline(scanId, userId) {
        return this.readService.getTimeline(scanId, userId);
    }
    async debug(scanId, userId) {
        return this.readService.getDebug(scanId, userId);
    }
    constructor(scanService, readService, analysis){
        this.scanService = scanService;
        this.readService = readService;
        this.analysis = analysis;
    }
};
_ts_decorate([
    (0, _common.Post)(),
    _ts_param(0, (0, _common.Body)()),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _createscandto.CreateScanDto === "undefined" ? Object : _createscandto.CreateScanDto,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], ScanController.prototype, "create", null);
_ts_decorate([
    (0, _common.Post)(':scanId/events'),
    _ts_param(0, (0, _common.Param)('scanId', _common.ParseUUIDPipe)),
    _ts_param(1, (0, _common.Body)()),
    _ts_param(2, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        typeof _eventbatchdto.EventBatchDto === "undefined" ? Object : _eventbatchdto.EventBatchDto,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], ScanController.prototype, "ingest", null);
_ts_decorate([
    (0, _common.Get)(':scanId/status'),
    _ts_param(0, (0, _common.Param)('scanId', _common.ParseUUIDPipe)),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], ScanController.prototype, "status", null);
_ts_decorate([
    (0, _common.Post)(':scanId/complete'),
    _ts_param(0, (0, _common.Param)('scanId', _common.ParseUUIDPipe)),
    _ts_param(1, (0, _common.Body)()),
    _ts_param(2, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        typeof _completescandto.CompleteScanDto === "undefined" ? Object : _completescandto.CompleteScanDto,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], ScanController.prototype, "complete", null);
_ts_decorate([
    (0, _common.Get)(':scanId/overview'),
    _ts_param(0, (0, _common.Param)('scanId', _common.ParseUUIDPipe)),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], ScanController.prototype, "overview", null);
_ts_decorate([
    (0, _common.Get)(':scanId/timeline'),
    _ts_param(0, (0, _common.Param)('scanId', _common.ParseUUIDPipe)),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], ScanController.prototype, "timeline", null);
_ts_decorate([
    (0, _common.Get)(':scanId/debug'),
    _ts_param(0, (0, _common.Param)('scanId', _common.ParseUUIDPipe)),
    _ts_param(1, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], ScanController.prototype, "debug", null);
ScanController = _ts_decorate([
    (0, _common.Controller)({
        path: '/extension/scans',
        version: '1'
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _scanservice.ScanService === "undefined" ? Object : _scanservice.ScanService,
        typeof _scanreadservice.ScanReadService === "undefined" ? Object : _scanreadservice.ScanReadService,
        typeof _scananalysisservice.ScanAnalysisService === "undefined" ? Object : _scananalysisservice.ScanAnalysisService
    ])
], ScanController);

//# sourceMappingURL=scan.controller.js.map