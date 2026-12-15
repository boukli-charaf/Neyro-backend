import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import {
  UnauthorizedDomainException,
  ConflictDomainException,
} from 'src/shared/exceptions/domain.exceptions';
import { signJwt, verifyJwt, JwtPayload } from './jwt.util';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private toAuthUser(user: {
    id: string;
    name: string;
    email: string;
  }): AuthUser {
    return { id: user.id, name: user.name, email: user.email };
  }

  async signup(
    name: string,
    email: string,
    password: string,
  ): Promise<{ user: AuthUser; token: string }> {
    const normalized = email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalized },
    });
    if (existing) {
      throw new ConflictDomainException(
        'An account with this email already exists',
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.prisma.user.create({
      data: { name, email: normalized, passwordHash },
    });

    const token = signJwt({ sub: user.id, email: user.email }, this.config);
    return { user: this.toAuthUser(user), token };
  }

  async login(
    email: string,
    password: string,
  ): Promise<{ user: AuthUser; token: string }> {
    const normalized = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalized },
    });
    if (!user) {
      throw new UnauthorizedDomainException('Invalid email or password');
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedDomainException('Invalid email or password');
    }

    const token = signJwt({ sub: user.id, email: user.email }, this.config);
    return { user: this.toAuthUser(user), token };
  }

  async getUserFromToken(token?: string): Promise<AuthUser> {
    if (!token) throw new UnauthorizedDomainException();
    let payload: JwtPayload;
    try {
      payload = verifyJwt(token, this.config);
    } catch {
      throw new UnauthorizedDomainException('Session expired or invalid');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user) throw new UnauthorizedDomainException();
    return this.toAuthUser(user);
  }
}
