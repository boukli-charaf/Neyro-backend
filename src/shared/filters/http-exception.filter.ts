import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { ApiErrorResponse } from '../dto/api-response.dto';
import { DomainException } from '../exceptions/domain.exceptions';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId =
      (request.headers['x-request-id'] as string) ?? randomUUID();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = 'An unexpected error occurred';
    let details: unknown;

    if (exception instanceof DomainException) {
      status = exception.getStatus();
      code = exception.code;
      const body = exception.getResponse() as any;
      message = body.message ?? exception.message;
      details = body.details;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      code = HttpStatus[status] ?? 'HTTP_ERROR';
      const body = exception.getResponse();
      message =
        typeof body === 'string'
          ? body
          : ((body as any)?.message ?? exception.message);
      // class-validator returns message arrays
      if (Array.isArray(message)) {
        details = message;
        message = 'Request validation failed';
        code = 'VALIDATION_ERROR';
      }
    } else {
      this.logger.error(
        exception instanceof Error ? exception.stack : exception,
      );
      if (exception instanceof Error) {
        console.error('[HttpExceptionFilter]', exception.stack);
      } else {
        console.error('[HttpExceptionFilter]', exception);
      }
    }

    const payload = new ApiErrorResponse({ code, message, details }, requestId);
    response.status(status).json(payload);
  }
}
