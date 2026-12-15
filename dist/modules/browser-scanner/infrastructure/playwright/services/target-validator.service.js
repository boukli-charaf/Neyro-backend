"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "TargetValidatorService", {
    enumerable: true,
    get: function() {
        return TargetValidatorService;
    }
});
const _common = require("@nestjs/common");
const _promises = require("node:dns/promises");
const _net = require("net");
const _domainexceptions = require("../../../../../shared/exceptions/domain.exceptions");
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
const BLOCKED_HOSTNAMES = new Set([
    'localhost'
]);
let TargetValidatorService = class TargetValidatorService {
    async assertSafeTarget(rawUrl) {
        const url = new URL(rawUrl);
        if (![
            'http:',
            'https:'
        ].includes(url.protocol)) {
            throw new _domainexceptions.UnsafeTargetException('Unsupported protocol for scan target');
        }
        let hostname = url.hostname.toLowerCase();
        // Strip IPv6 brackets so isIP() recognises the address.
        if (hostname.startsWith('[') && hostname.endsWith(']')) {
            hostname = hostname.slice(1, -1);
        }
        if (BLOCKED_HOSTNAMES.has(hostname)) {
            throw new _domainexceptions.UnsafeTargetException('Target hostname is not allowed');
        }
        if ((0, _net.isIP)(hostname)) {
            this.assertPublicIp(hostname);
            return;
        }
        const records = await (0, _promises.lookup)(hostname, {
            all: true
        });
        for (const record of records){
            this.assertPublicIp(record.address);
        }
    }
    assertPublicIp(ip) {
        if (this.isPrivateOrReserved(ip)) {
            throw new _domainexceptions.UnsafeTargetException('Target resolves to a private/reserved network');
        }
    }
    isPrivateOrReserved(ip) {
        const privateRanges = [
            /^127\./,
            /^10\./,
            /^169\.254\./,
            /^192\.168\./,
            /^172\.(1[6-9]|2\d|3[0-1])\./,
            /^0\./,
            /^::1$/,
            /^fc00:/i,
            /^fe80:/i,
            /^100\.64\./,
            /^169\.254\.169\.254$/
        ];
        return privateRanges.some((re)=>re.test(ip));
    }
    /** Redirects must be re-validated — the final destination may differ from the input URL. */ async assertSafeRedirectChain(urls) {
        for (const url of urls){
            await this.assertSafeTarget(url);
        }
    }
};
TargetValidatorService = _ts_decorate([
    (0, _common.Injectable)()
], TargetValidatorService);

//# sourceMappingURL=target-validator.service.js.map