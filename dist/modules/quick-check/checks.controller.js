"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ChecksController", {
    enumerable: true,
    get: function() {
        return ChecksController;
    }
});
const _common = require("@nestjs/common");
const _throttler = require("@nestjs/throttler");
const _prismaservice = require("../../shared/prisma/prisma.service");
const _requireauthdecorator = require("../../shared/decorators/require-auth.decorator");
const _currentuserdecorator = require("../../shared/decorators/current-user.decorator");
const _checkrunservice = require("./services/check-run.service");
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
let ChecksController = class ChecksController {
    async start(userId, id, body) {
        const website = await this.prisma.website.findUnique({
            where: {
                id
            }
        });
        if (!website) throw new _common.NotFoundException('Website not found');
        if (website.ownerId !== userId) throw new _common.ForbiddenException();
        const type = (body?.type ?? 'FULL').toUpperCase();
        if (![
            'FULL',
            'TRACKING',
            'TRUST',
            'SEO'
        ].includes(type)) {
            throw new _common.NotFoundException('Invalid check type');
        }
        return this.service.start(id, type, userId);
    }
    constructor(prisma, service){
        this.prisma = prisma;
        this.service = service;
    }
};
_ts_decorate([
    (0, _throttler.Throttle)({
        default: {
            limit: 10,
            ttl: 60_000
        }
    }),
    (0, _common.Post)('websites/:id/checks'),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('id')),
    _ts_param(2, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], ChecksController.prototype, "start", null);
ChecksController = _ts_decorate([
    (0, _common.Controller)({
        path: 'dashboard',
        version: '1'
    }),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _checkrunservice.CheckRunService === "undefined" ? Object : _checkrunservice.CheckRunService
    ])
], ChecksController);

//# sourceMappingURL=checks.controller.js.map