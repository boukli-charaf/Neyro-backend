import { NestFactory } from '@nestjs/core';
import { Server } from 'http';
import { AppModule } from './app.module';
import { VersioningType, ValidationPipe } from '@nestjs/common';
import { WinstonModule } from 'nest-winston';
import { transports, format } from 'winston';
import { HttpExceptionFilter } from './shared/filters/http-exception.filter';
import { ResponseInterceptor } from './shared/interceptors/response.interceptor';
import { RequestLoggerInterceptor } from './shared/interceptors/request-logger.interceptor';

async function bootstrap() {
  const logger = WinstonModule.createLogger({
    transports: [
      new transports.Console({
        format: format.combine(
          format.timestamp(),
          format.printf(
            ({ level, message, timestamp, context, requestId }) =>
              `${timestamp} [${level}]${context ? ` [${context}]` : ''}${requestId ? ` (${requestId})` : ''} ${message}`,
          ),
        ),
      }),
    ],
  });
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug', 'verbose'],
  });
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalInterceptors(new RequestLoggerInterceptor());
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: false,
    }),
  );
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });
  // CORS: lock to the dashboard + extension origins via CORS_ORIGINS
  // (comma-separated). Falls back to reflecting the request origin in dev
  // when CORS_ORIGINS is unset; empty (deny cross-origin) in production.
  const configuredOrigins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const corsOrigin =
    configuredOrigins.length > 0
      ? configuredOrigins
      : process.env.NODE_ENV === 'production'
        ? []
        : true;
  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });
  await app.listen(process.env.PORT ?? 3001);
  const server = app.getHttpServer() as Server;
  // SEO analysis is a long-running browser crawl that can exceed Node's
  // default socket/request timeouts (~2 minutes). Without bumping these, an
  // in-flight scan gets terminated and the client surfaces a "timeout".
  server.setTimeout(10 * 60 * 1000);
  server.requestTimeout = 10 * 60 * 1000;
  server.headersTimeout = 10 * 60 * 1000;
  logger.log(`Application is running on: ${await app.getUrl()}`);
}
void bootstrap();
