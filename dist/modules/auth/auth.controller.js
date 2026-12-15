"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "AuthController", {
    enumerable: true,
    get: function() {
        return AuthController;
    }
});
const _common = require("@nestjs/common");
const _throttler = require("@nestjs/throttler");
const _authservice = require("./auth.service");
const _authdto = require("./dto/auth.dto");
const _currentuserdecorator = require("../../shared/decorators/current-user.decorator");
const _requireauthdecorator = require("../../shared/decorators/require-auth.decorator");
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
let AuthController = class AuthController {
    signup(dto) {
        return this.auth.signup(dto.name, dto.email, dto.password);
    }
    login(dto) {
        return this.auth.login(dto.email, dto.password);
    }
    me(user) {
        return {
            user
        };
    }
    constructor(auth){
        this.auth = auth;
    }
};
_ts_decorate([
    (0, _throttler.Throttle)({
        default: {
            limit: 10,
            ttl: 60_000
        }
    }),
    (0, _common.Post)('signup'),
    _ts_param(0, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _authdto.SignupDto === "undefined" ? Object : _authdto.SignupDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AuthController.prototype, "signup", null);
_ts_decorate([
    (0, _throttler.Throttle)({
        default: {
            limit: 10,
            ttl: 60_000
        }
    }),
    (0, _common.Post)('login'),
    _ts_param(0, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _authdto.LoginDto === "undefined" ? Object : _authdto.LoginDto
    ]),
    _ts_metadata("design:returntype", void 0)
], AuthController.prototype, "login", null);
_ts_decorate([
    (0, _common.Get)('me'),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        Object
    ]),
    _ts_metadata("design:returntype", void 0)
], AuthController.prototype, "me", null);
AuthController = _ts_decorate([
    (0, _common.Controller)({
        path: 'auth',
        version: '1'
    }),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _authservice.AuthService === "undefined" ? Object : _authservice.AuthService
    ])
], AuthController);

//# sourceMappingURL=auth.controller.js.map