"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
function _export(target, all) {
    for(var name in all)Object.defineProperty(target, name, {
        enumerable: true,
        get: Object.getOwnPropertyDescriptor(all, name).get
    });
}
_export(exports, {
    get signJwt () {
        return signJwt;
    },
    get verifyJwt () {
        return verifyJwt;
    }
});
const _jwt = require("@nestjs/jwt");
function getSecret(config) {
    const secret = config.get('JWT_SECRET');
    if (!secret) {
        throw new Error('JWT_SECRET environment variable is required');
    }
    return secret;
}
function service(config) {
    return new _jwt.JwtService({
        secret: getSecret(config),
        signOptions: {
            algorithm: 'HS256'
        }
    });
}
function signJwt(payload, config, expiresInSeconds = 60 * 60 * 24 * 7) {
    return service(config).sign({
        sub: payload.sub,
        email: payload.email
    }, {
        expiresIn: expiresInSeconds
    });
}
function verifyJwt(token, config) {
    return service(config).verify(token);
}

//# sourceMappingURL=jwt.util.js.map