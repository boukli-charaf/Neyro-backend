"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "AuthService", {
    enumerable: true,
    get: function() {
        return AuthService;
    }
});
const _common = require("@nestjs/common");
const _config = require("@nestjs/config");
const _bcryptjs = /*#__PURE__*/ _interop_require_wildcard(require("bcryptjs"));
const _prismaservice = require("../../shared/prisma/prisma.service");
const _domainexceptions = require("../../shared/exceptions/domain.exceptions");
const _jwtutil = require("./jwt.util");
function _getRequireWildcardCache(nodeInterop) {
    if (typeof WeakMap !== "function") return null;
    var cacheBabelInterop = new WeakMap();
    var cacheNodeInterop = new WeakMap();
    return (_getRequireWildcardCache = function(nodeInterop) {
        return nodeInterop ? cacheNodeInterop : cacheBabelInterop;
    })(nodeInterop);
}
function _interop_require_wildcard(obj, nodeInterop) {
    if (!nodeInterop && obj && obj.__esModule) return obj;
    if (obj === null || typeof obj !== "object" && typeof obj !== "function") return {
        default: obj
    };
    var cache = _getRequireWildcardCache(nodeInterop);
    if (cache && cache.has(obj)) return cache.get(obj);
    var newObj = {
        __proto__: null
    };
    var hasPropertyDescriptor = Object.defineProperty && Object.getOwnPropertyDescriptor;
    for(var key in obj){
        if (key !== "default" && Object.prototype.hasOwnProperty.call(obj, key)) {
            var desc = hasPropertyDescriptor ? Object.getOwnPropertyDescriptor(obj, key) : null;
            if (desc && (desc.get || desc.set)) Object.defineProperty(newObj, key, desc);
            else newObj[key] = obj[key];
        }
    }
    newObj.default = obj;
    if (cache) cache.set(obj, newObj);
    return newObj;
}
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
let AuthService = class AuthService {
    toAuthUser(user) {
        return {
            id: user.id,
            name: user.name,
            email: user.email
        };
    }
    async signup(name, email, password) {
        const normalized = email.trim().toLowerCase();
        const existing = await this.prisma.user.findUnique({
            where: {
                email: normalized
            }
        });
        if (existing) {
            throw new _domainexceptions.ConflictDomainException('An account with this email already exists');
        }
        const passwordHash = await _bcryptjs.hash(password, 10);
        const user = await this.prisma.user.create({
            data: {
                name,
                email: normalized,
                passwordHash
            }
        });
        const token = (0, _jwtutil.signJwt)({
            sub: user.id,
            email: user.email
        }, this.config);
        return {
            user: this.toAuthUser(user),
            token
        };
    }
    async login(email, password) {
        const normalized = email.trim().toLowerCase();
        const user = await this.prisma.user.findUnique({
            where: {
                email: normalized
            }
        });
        if (!user) {
            throw new _domainexceptions.UnauthorizedDomainException('Invalid email or password');
        }
        const ok = await _bcryptjs.compare(password, user.passwordHash);
        if (!ok) {
            throw new _domainexceptions.UnauthorizedDomainException('Invalid email or password');
        }
        const token = (0, _jwtutil.signJwt)({
            sub: user.id,
            email: user.email
        }, this.config);
        return {
            user: this.toAuthUser(user),
            token
        };
    }
    async getUserFromToken(token) {
        if (!token) throw new _domainexceptions.UnauthorizedDomainException();
        let payload;
        try {
            payload = (0, _jwtutil.verifyJwt)(token, this.config);
        } catch  {
            throw new _domainexceptions.UnauthorizedDomainException('Session expired or invalid');
        }
        const user = await this.prisma.user.findUnique({
            where: {
                id: payload.sub
            }
        });
        if (!user) throw new _domainexceptions.UnauthorizedDomainException();
        return this.toAuthUser(user);
    }
    constructor(prisma, config){
        this.prisma = prisma;
        this.config = config;
    }
};
AuthService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _config.ConfigService === "undefined" ? Object : _config.ConfigService
    ])
], AuthService);

//# sourceMappingURL=auth.service.js.map