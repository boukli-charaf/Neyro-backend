"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "HttpExceptionFilter", {
    enumerable: true,
    get: function() {
        return HttpExceptionFilter;
    }
});
const _common = require("@nestjs/common");
const _crypto = require("crypto");
const _apiresponsedto = require("../dto/api-response.dto");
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
let HttpExceptionFilter = class HttpExceptionFilter {
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const request = ctx.getRequest();
        const requestId = request.headers['x-request-id'] ?? (0, _crypto.randomUUID)();
        let status = _common.HttpStatus.INTERNAL_SERVER_ERROR;
        let code = 'INTERNAL_ERROR';
        let message = 'An unexpected error occurred';
        let details;
        if (exception instanceof _domainexceptions.DomainException) {
            status = exception.getStatus();
            code = exception.code;
            const body = exception.getResponse();
            message = body.message ?? exception.message;
            details = body.details;
        } else if (exception instanceof _common.HttpException) {
            status = exception.getStatus();
            code = _common.HttpStatus[status] ?? 'HTTP_ERROR';
            const body = exception.getResponse();
            message = typeof body === 'string' ? body : body?.message ?? exception.message;
            // class-validator returns message arrays
            if (Array.isArray(message)) {
                details = message;
                message = 'Request validation failed';
                code = 'VALIDATION_ERROR';
            }
        } else {
            this.logger.error(exception instanceof Error ? exception.stack : exception);
            if (exception instanceof Error) {
                console.error('[HttpExceptionFilter]', exception.stack);
            } else {
                console.error('[HttpExceptionFilter]', exception);
            }
        }
        const payload = new _apiresponsedto.ApiErrorResponse({
            code,
            message,
            details
        }, requestId);
        response.status(status).json(payload);
    }
    constructor(){
        this.logger = new _common.Logger(HttpExceptionFilter.name);
    }
};
HttpExceptionFilter = _ts_decorate([
    (0, _common.Catch)()
], HttpExceptionFilter);

//# sourceMappingURL=http-exception.filter.js.map