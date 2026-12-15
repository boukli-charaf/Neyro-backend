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
    get ConflictDomainException () {
        return ConflictDomainException;
    },
    get DomainException () {
        return DomainException;
    },
    get ForbiddenDomainException () {
        return ForbiddenDomainException;
    },
    get NotFoundDomainException () {
        return NotFoundDomainException;
    },
    get QuotaExceededException () {
        return QuotaExceededException;
    },
    get RateLimitedException () {
        return RateLimitedException;
    },
    get ScanStateConflictException () {
        return ScanStateConflictException;
    },
    get UnauthorizedDomainException () {
        return UnauthorizedDomainException;
    },
    get UnsafeTargetException () {
        return UnsafeTargetException;
    },
    get ValidationDomainException () {
        return ValidationDomainException;
    }
});
const _common = require("@nestjs/common");
let DomainException = class DomainException extends _common.HttpException {
    constructor(message, status, details){
        super({
            code: '',
            message,
            details
        }, status);
    }
};
let NotFoundDomainException = class NotFoundDomainException extends DomainException {
    constructor(resource, id){
        super(`${resource} '${id}' was not found`, _common.HttpStatus.NOT_FOUND), this.code = 'RESOURCE_NOT_FOUND';
    }
};
let ForbiddenDomainException = class ForbiddenDomainException extends DomainException {
    constructor(message = 'Access to this resource is forbidden'){
        super(message, _common.HttpStatus.FORBIDDEN), this.code = 'FORBIDDEN';
    }
};
let ValidationDomainException = class ValidationDomainException extends DomainException {
    constructor(message, details){
        super(message, _common.HttpStatus.UNPROCESSABLE_ENTITY, details), this.code = 'VALIDATION_ERROR';
    }
};
let UnsafeTargetException = class UnsafeTargetException extends DomainException {
    constructor(message = 'The requested target is not an allowed scan target'){
        super(message, _common.HttpStatus.FORBIDDEN), this.code = 'UNSAFE_TARGET';
    }
};
let ScanStateConflictException = class ScanStateConflictException extends DomainException {
    constructor(message){
        super(message, _common.HttpStatus.CONFLICT), this.code = 'SCAN_STATE_CONFLICT';
    }
};
let RateLimitedException = class RateLimitedException extends DomainException {
    constructor(message = 'Too many requests'){
        super(message, _common.HttpStatus.TOO_MANY_REQUESTS), this.code = 'RATE_LIMITED';
    }
};
let UnauthorizedDomainException = class UnauthorizedDomainException extends DomainException {
    constructor(message = 'Authentication required'){
        super(message, _common.HttpStatus.UNAUTHORIZED), this.code = 'UNAUTHORIZED';
    }
};
let ConflictDomainException = class ConflictDomainException extends DomainException {
    constructor(message){
        super(message, _common.HttpStatus.CONFLICT), this.code = 'CONFLICT';
    }
};
let QuotaExceededException = class QuotaExceededException extends DomainException {
    constructor(message = 'Free scan quota for this website has been used. Upgrade or open the dashboard to continue.'){
        super(message, _common.HttpStatus.PAYMENT_REQUIRED), this.code = 'QUOTA_EXCEEDED';
    }
};

//# sourceMappingURL=domain.exceptions.js.map