import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

function getSecret(config: ConfigService): string {
  const secret = config.get<string>('JWT_SECRET');
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  return secret;
}

export interface JwtPayload {
  sub: string;
  email: string;
  iat?: number;
  exp?: number;
}

function service(config: ConfigService): JwtService {
  return new JwtService({
    secret: getSecret(config),
    signOptions: { algorithm: 'HS256' },
  });
}

export function signJwt(
  payload: JwtPayload,
  config: ConfigService,
  expiresInSeconds = 60 * 60 * 24 * 7,
): string {
  return service(config).sign(
    { sub: payload.sub, email: payload.email },
    { expiresIn: expiresInSeconds },
  );
}

export function verifyJwt(token: string, config: ConfigService): JwtPayload {
  return service(config).verify<JwtPayload>(token);
}