import { HttpException, HttpStatus } from '@nestjs/common';

export abstract class DomainException extends HttpException {
  abstract readonly code: string;

  protected constructor(
    message: string,
    status: HttpStatus,
    details?: unknown,
  ) {
    super({ code: '', message, details }, status);
  }
}

export class NotFoundDomainException extends DomainException {
  readonly code = 'RESOURCE_NOT_FOUND';
  constructor(resource: string, id: string) {
    super(`${resource} '${id}' was not found`, HttpStatus.NOT_FOUND);
  }
}

export class ForbiddenDomainException extends DomainException {
  readonly code = 'FORBIDDEN';
  constructor(message = 'Access to this resource is forbidden') {
    super(message, HttpStatus.FORBIDDEN);
  }
}

export class ValidationDomainException extends DomainException {
  readonly code = 'VALIDATION_ERROR';
  constructor(message: string, details?: unknown) {
    super(message, HttpStatus.UNPROCESSABLE_ENTITY, details);
  }
}

export class UnsafeTargetException extends DomainException {
  readonly code = 'UNSAFE_TARGET';
  constructor(message = 'The requested target is not an allowed scan target') {
    super(message, HttpStatus.FORBIDDEN);
  }
}

export class ScanStateConflictException extends DomainException {
  readonly code = 'SCAN_STATE_CONFLICT';
  constructor(message: string) {
    super(message, HttpStatus.CONFLICT);
  }
}

export class RateLimitedException extends DomainException {
  readonly code = 'RATE_LIMITED';
  constructor(message = 'Too many requests') {
    super(message, HttpStatus.TOO_MANY_REQUESTS);
  }
}

export class UnauthorizedDomainException extends DomainException {
  readonly code = 'UNAUTHORIZED';
  constructor(message = 'Authentication required') {
    super(message, HttpStatus.UNAUTHORIZED);
  }
}

export class ConflictDomainException extends DomainException {
  readonly code = 'CONFLICT';
  constructor(message: string) {
    super(message, HttpStatus.CONFLICT);
  }
}

export class QuotaExceededException extends DomainException {
  readonly code = 'QUOTA_EXCEEDED';
  constructor(
    message = 'Free scan quota for this website has been used. Upgrade or open the dashboard to continue.',
  ) {
    super(message, HttpStatus.PAYMENT_REQUIRED);
  }
}
