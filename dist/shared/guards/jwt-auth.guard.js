"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "JwtAuthGuard", {
    enumerable: true,
    get: function() {
        return JwtAuthGuard;
    }
});
const _common = require("@nestjs/common");
const _core = require("@nestjs/core");
const _authservice = require("../../modules/auth/auth.service");
const _requireauthdecorator = require("../decorators/require-auth.decorator");
const _domainexceptions = require("../exceptions/domain.exceptions");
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
function extractBearerToken(authHeader) {
    if (!authHeader) return undefined;
    const [scheme, token] = authHeader.split(' ');
    return scheme?.toLowerCase() === 'bearer' && token ? token : undefined;
}
let JwtAuthGuard = class JwtAuthGuard {
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const token = extractBearerToken(request.headers?.authorization);
        if (token) {
            try {
                request.user = await this.auth.getUserFromToken(token);
            } catch  {
                request.user = null;
            }
        } else {
            request.user = null;
        }
        const requiresAuth = this.reflector.getAllAndOverride(_requireauthdecorator.REQUIRE_AUTH_KEY, [
            context.getHandler(),
            context.getClass()
        ]);
        if (requiresAuth && !request.user) {
            throw new _domainexceptions.UnauthorizedDomainException('Authentication required');
        }
        return true;
    }
    constructor(reflector, auth){
        this.reflector = reflector;
        this.auth = auth;
        this.logger = new _common.Logger(JwtAuthGuard.name);
    }
};
JwtAuthGuard = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _core.Reflector === "undefined" ? Object : _core.Reflector,
        typeof _authservice.AuthService === "undefined" ? Object : _authservice.AuthService
    ])
], JwtAuthGuard);

//# sourceMappingURL=jwt-auth.guard.js.map