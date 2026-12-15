"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "RequestLoggerInterceptor", {
    enumerable: true,
    get: function() {
        return RequestLoggerInterceptor;
    }
});
const _common = require("@nestjs/common");
const _operators = require("rxjs/operators");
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
let RequestLoggerInterceptor = class RequestLoggerInterceptor {
    intercept(context, next) {
        const req = context.switchToHttp().getRequest();
        const res = context.switchToHttp().getResponse();
        const start = Date.now();
        const method = req.method;
        const url = req.originalUrl ?? req.url;
        const requestId = req.headers['x-request-id'];
        const userAgent = req.headers['user-agent'] ?? '-';
        const ip = req.ip ?? req.connection?.remoteAddress ?? '-';
        return next.handle().pipe((0, _operators.tap)({
            next: (data)=>{
                const status = res.statusCode;
                this.logger.log(`${method} ${url} ${status} ${Date.now() - start}ms reqId=${requestId ?? '-'} ip=${ip} ua=${userAgent}`);
            },
            error: (err)=>{
                const status = err.status ?? res.statusCode ?? 500;
                this.logger.error(`${method} ${url} ${status} ${Date.now() - start}ms reqId=${requestId ?? '-'} ip=${ip} ua=${userAgent} error=${err.message}`);
            }
        }));
    }
    constructor(){
        this.logger = new _common.Logger('HTTP');
    }
};
RequestLoggerInterceptor = _ts_decorate([
    (0, _common.Injectable)()
], RequestLoggerInterceptor);

//# sourceMappingURL=request-logger.interceptor.js.map