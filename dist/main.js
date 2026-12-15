"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _core = require("@nestjs/core");
const _appmodule = require("./app.module");
const _common = require("@nestjs/common");
const _nestwinston = require("nest-winston");
const _winston = require("winston");
const _httpexceptionfilter = require("./shared/filters/http-exception.filter");
const _responseinterceptor = require("./shared/interceptors/response.interceptor");
const _requestloggerinterceptor = require("./shared/interceptors/request-logger.interceptor");
async function bootstrap() {
    const logger = _nestwinston.WinstonModule.createLogger({
        transports: [
            new _winston.transports.Console({
                format: _winston.format.combine(_winston.format.timestamp(), _winston.format.printf(({ level, message, timestamp, context, requestId })=>`${timestamp} [${level}]${context ? ` [${context}]` : ''}${requestId ? ` (${requestId})` : ''} ${message}`))
            })
        ]
    });
    const app = await _core.NestFactory.create(_appmodule.AppModule, {
        logger: [
            'error',
            'warn',
            'log',
            'debug',
            'verbose'
        ]
    });
    app.useGlobalFilters(new _httpexceptionfilter.HttpExceptionFilter());
    app.useGlobalInterceptors(new _responseinterceptor.ResponseInterceptor());
    app.useGlobalInterceptors(new _requestloggerinterceptor.RequestLoggerInterceptor());
    app.useGlobalPipes(new _common.ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: false
    }));
    app.setGlobalPrefix('api');
    app.enableVersioning({
        type: _common.VersioningType.URI,
        defaultVersion: '1'
    });
    // CORS: lock to the dashboard + extension origins via CORS_ORIGINS
    // (comma-separated). Falls back to reflecting the request origin in dev
    // when CORS_ORIGINS is unset; empty (deny cross-origin) in production.
    const configuredOrigins = (process.env.CORS_ORIGINS ?? '').split(',').map((o)=>o.trim()).filter(Boolean);
    const corsOrigin = configuredOrigins.length > 0 ? configuredOrigins : process.env.NODE_ENV === 'production' ? [] : true;
    app.enableCors({
        origin: corsOrigin,
        credentials: true
    });
    await app.listen(process.env.PORT ?? 3001);
    const server = app.getHttpServer();
    // SEO analysis is a long-running browser crawl that can exceed Node's
    // default socket/request timeouts (~2 minutes). Without bumping these, an
    // in-flight scan gets terminated and the client surfaces a "timeout".
    server.setTimeout(10 * 60 * 1000);
    server.requestTimeout = 10 * 60 * 1000;
    server.headersTimeout = 10 * 60 * 1000;
    logger.log(`Application is running on: ${await app.getUrl()}`);
}
void bootstrap();

//# sourceMappingURL=main.js.map