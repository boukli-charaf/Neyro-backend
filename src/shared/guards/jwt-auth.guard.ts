import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from 'src/modules/auth/auth.service';
import { REQUIRE_AUTH_KEY } from '../decorators/require-auth.decorator';
import { UnauthorizedDomainException } from '../exceptions/domain.exceptions';

function extractBearerToken(authHeader?: string): string | undefined {
  if (!authHeader) return undefined;
  const [scheme, token] = authHeader.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : undefined;
}

interface RequestWithUser {
  headers: { authorization?: string };
  user: { id: string; email: string; name: string } | null;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(JwtAuthGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const token = extractBearerToken(request.headers?.authorization);

    if (token) {
      try {
        request.user = await this.auth.getUserFromToken(token);
      } catch {
        request.user = null;
      }
    } else {
      request.user = null;
    }

    const requiresAuth = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_AUTH_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requiresAuth && !request.user) {
      throw new UnauthorizedDomainException('Authentication required');
    }

    return true;
  }
}
