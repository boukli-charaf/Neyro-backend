"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "CookieController", {
    enumerable: true,
    get: function() {
        return CookieController;
    }
});
const _common = require("@nestjs/common");
const _cookiequerydto = require("../dto/cookie-query.dto");
const _cookiedto = require("../dto/cookie.dto");
const _cookieservice = require("../services/cookie.service");
const _currentuserdecorator = require("../../../shared/decorators/current-user.decorator");
const _scanrepository = require("../../scans/repositories/scan.repository");
const _domainexceptions = require("../../../shared/exceptions/domain.exceptions");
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
let CookieController = class CookieController {
    async findAll(scanId, query, userId) {
        const scan = await this.scanRepository.findByIdAndOwner(scanId, userId);
        if (!scan) {
            throw new _domainexceptions.NotFoundDomainException('Scan', scanId);
        }
        const [items, total] = await Promise.all([
            this.cookieService.findByScanId(scanId, query.page, query.limit, query),
            this.cookieService.countByScan(scanId, query)
        ]);
        return {
            items: items.map((c)=>_cookiedto.CookieDto.fromEntity(c)),
            pagination: {
                page: query.page,
                limit: query.limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / query.limit))
            }
        };
    }
    constructor(cookieService, scanRepository){
        this.cookieService = cookieService;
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
        typeof _cookiequerydto.CookieQueryDto === "undefined" ? Object : _cookiequerydto.CookieQueryDto,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], CookieController.prototype, "findAll", null);
CookieController = _ts_decorate([
    (0, _common.Controller)('extension/scans/:scanId/cookies'),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _cookieservice.CookieService === "undefined" ? Object : _cookieservice.CookieService,
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository
    ])
], CookieController);

//# sourceMappingURL=cookie.controller.js.map