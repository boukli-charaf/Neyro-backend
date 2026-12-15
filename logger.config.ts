/* eslint-disable @typescript-eslint/restrict-template-expressions */
import * as winston from 'winston';
import 'winston-daily-rotate-file';

export const loggerConfig = {
  transports: [
    // 1. Console transport for real-time monitoring
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.ms(),
        winston.format.colorize(),
        winston.format.printf(({ level, message, timestamp, context, ms }) => {
          // eslint-disable-next-line @typescript-eslint/no-base-to-string
          return `[${timestamp}] ${level}: [${context || 'App'}] ${message} ${ms}`;
        }),
      ),
    }),
    // 2. Rotating file transport for persistence
    new winston.transports.DailyRotateFile({
      filename: 'logs/application-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '14d',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json(), // JSON is a must for log parsers
      ),
    }),
  ],
};
