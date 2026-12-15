"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TrustController", {
    enumerable: true,
    get: function() {
        return TrustController;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../shared/prisma/prisma.service");
const _scanservice = require("../scans/services/scan.service");
const _requireauthdecorator = require("../../shared/decorators/require-auth.decorator");
const _currentuserdecorator = require("../../shared/decorators/current-user.decorator");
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
let TrustController = class TrustController {
    /** Trust signals (policies, phone, address, business email, HTTPS) for a scan. */ async getTrust(userId, scanId) {
        await this.scans.getOwnedScanOrThrow(scanId, userId);
        const signals = await this.prisma.businessSignal.findMany({
            where: {
                scanId
            },
            orderBy: [
                {
                    type: 'asc'
                }
            ]
        });
        return {
            scanId,
            signals: signals.map((s)=>({
                    type: s.type,
                    status: s.status,
                    url: s.url,
                    evidence: s.evidence
                }))
        };
    }
    constructor(prisma, scans){
        this.prisma = prisma;
        this.scans = scans;
    }
};
_ts_decorate([
    (0, _common.Get)(':scanId'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('scanId', _common.ParseUUIDPipe)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String
    ]),
    _ts_metadata("design:returntype", Promise)
], TrustController.prototype, "getTrust", null);
TrustController = _ts_decorate([
    (0, _common.Controller)({
        path: 'trust',
        version: '1'
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _scanservice.ScanService === "undefined" ? Object : _scanservice.ScanService
    ])
], TrustController);

//# sourceMappingURL=trust.controller.js.map