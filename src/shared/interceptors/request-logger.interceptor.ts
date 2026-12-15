import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Logger } from '@nestjs/common';

@Injectable()
export class RequestLoggerInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const start = Date.now();
    const method = req.method;
    const url = req.originalUrl ?? req.url;
    const requestId = req.headers['x-request-id'] as string | undefined;
    const userAgent = req.headers['user-agent'] ?? '-';
    const ip = req.ip ?? req.connection?.remoteAddress ?? '-';

    return next.handle().pipe(
      tap({
        next: (data) => {
          const status = res.statusCode;
          this.logger.log(
            `${method} ${url} ${status} ${Date.now() - start}ms reqId=${requestId ?? '-'} ip=${ip} ua=${userAgent}`,
          );
        },
        error: (err) => {
          const status = err.status ?? res.statusCode ?? 500;
          this.logger.error(
            `${method} ${url} ${status} ${Date.now() - start}ms reqId=${requestId ?? '-'} ip=${ip} ua=${userAgent} error=${err.message}`,
          );
        },
      }),
    );
  }
}
