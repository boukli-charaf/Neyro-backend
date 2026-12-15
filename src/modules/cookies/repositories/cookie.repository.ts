import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import {
  CookieConsentRelation,
  CookieObservation,
  CookieSameSite,
  CookieType,
} from '../entities/cookie-observation.entity';

@Injectable()
export class CookieRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByScanId(
    scanId: string,
    page: number,
    limit: number,
    filters?: {
      type?: CookieType;
      domain?: string;
      consentRelation?: CookieConsentRelation;
    },
  ): Promise<CookieObservation[]> {
    const safePage = page && page > 0 ? page : 1;
    const safeLimit = limit && limit > 0 ? limit : 50;
    const skip = (safePage - 1) * safeLimit;
    const where: Record<string, unknown> = { scanId };

    if (filters?.type) where.type = filters.type;
    if (filters?.domain)
      where.cookie = {
        domain: { contains: filters.domain, mode: 'insensitive' },
      };
    if (filters?.consentRelation)
      where.consentRelation = filters.consentRelation;

    const scanCookies = await this.prisma.scanCookie.findMany({
      where,
      skip,
      take: safeLimit,
      orderBy: { detectedAt: 'asc' },
      include: { cookie: true },
    });

    return scanCookies.map((sc) => this.mapToEntity(sc as any));
  }

  async countByScan(
    scanId: string,
    filters?: {
      type?: CookieType;
      domain?: string;
      consentRelation?: CookieConsentRelation;
    },
  ): Promise<number> {
    const where: Record<string, unknown> = { scanId };

    if (filters?.type) where.type = filters.type;
    if (filters?.domain)
      where.cookie = {
        domain: { contains: filters.domain, mode: 'insensitive' },
      };
    if (filters?.consentRelation)
      where.consentRelation = filters.consentRelation;

    return this.prisma.scanCookie.count({ where });
  }

  async findByIdAndScan(
    cookieId: string,
    scanId: string,
  ): Promise<CookieObservation | null> {
    const scanCookie = await this.prisma.scanCookie.findFirst({
      where: { cookieId, scanId },
      include: { cookie: true },
    });

    if (!scanCookie) return null;
    return this.mapToEntity(scanCookie as any);
  }

  async upsertFromObservation(
    scanId: string,
    input: {
      name: string;
      domain: string;
      path?: string;
      secure: boolean;
      httpOnly: boolean;
      sameSite?: string;
      expiration?: Date;
      firstParty: boolean;
      detectedAt: Date;
      firstObservedRelativeMs?: number;
      consentRelation?: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<CookieObservation> {
    const cookie = await this.prisma.cookie.upsert({
      where: {
        name_domain_path: {
          name: input.name,
          domain: input.domain,
          path: input.path ?? '',
        },
      },
      update: {},
      create: {
        name: input.name,
        domain: input.domain,
        path: input.path,
        secure: input.secure,
        httpOnly: input.httpOnly,
        sameSite: input.sameSite,
        expiration: input.expiration,
        firstParty: input.firstParty,
      },
    });

    const scanCookie = await this.prisma.scanCookie.upsert({
      where: { scanId_cookieId: { scanId, cookieId: cookie.id } },
      update: {
        secure: input.secure,
        httpOnly: input.httpOnly,
        sameSite: input.sameSite,
        expiration: input.expiration,
        firstParty: input.firstParty,
        detectedAt: input.detectedAt,
        consentRelation: input.consentRelation as any,
        metadata: {
          ...input.metadata,
          firstObservedRelativeMs: input.firstObservedRelativeMs,
        } as any,
      },
      create: {
        scanId,
        cookieId: cookie.id,
        secure: input.secure,
        httpOnly: input.httpOnly,
        sameSite: input.sameSite,
        expiration: input.expiration,
        firstParty: input.firstParty,
        detectedAt: input.detectedAt,
        consentRelation: input.consentRelation as any,
        metadata: {
          firstObservedRelativeMs: input.firstObservedRelativeMs,
        } as any,
      },
    });

    return this.mapToEntity(scanCookie as any);
  }

  private mapToEntity(sc: {
    id: string;
    scanId: string;
    cookieId: string;
    secure: boolean;
    httpOnly: boolean;
    sameSite: string | null | undefined;
    expiration: Date | null;
    firstParty: boolean;
    detectedAt: Date;
    consentRelation: string | null;
    metadata: Record<string, unknown> | null;
    cookie?: {
      name: string;
      domain: string;
      path: string | null;
      classification: string | null;
    };
  }): CookieObservation {
    const entity = new CookieObservation();
    entity.id = sc.id;
    entity.scanId = sc.scanId;
    entity.cookieId = sc.cookieId;
    entity.name = sc.cookie?.name ?? '';
    entity.domain = sc.cookie?.domain ?? '';
    entity.path = sc.cookie?.path ?? undefined;
    entity.type = this.mapClassification(sc.cookie?.classification);
    entity.secure = sc.secure;
    entity.httpOnly = sc.httpOnly;
    entity.sameSite = this.mapSameSite(sc.sameSite);
    entity.expiration = sc.expiration ?? undefined;
    entity.firstParty = sc.firstParty;
    entity.detectedAt = sc.detectedAt;
    entity.firstObservedRelativeMs =
      (sc.metadata?.firstObservedRelativeMs as number | undefined) ?? undefined;
    entity.consentRelation = this.mapConsentRelation(sc.consentRelation);
    entity.metadata = sc.metadata ?? undefined;
    return entity;
  }

  private mapClassification(
    classification: string | null | undefined,
  ): CookieType {
    if (!classification) return CookieType.UNKNOWN;
    switch (classification) {
      case 'NECESSARY':
        return CookieType.NECESSARY;
      case 'ANALYTICS':
        return CookieType.ANALYTICS;
      case 'ADVERTISING':
        return CookieType.ADVERTISING;
      case 'FUNCTIONAL':
        return CookieType.FUNCTIONAL;
      default:
        return CookieType.UNKNOWN;
    }
  }

  private mapSameSite(sameSite: string | null | undefined): CookieSameSite {
    if (!sameSite) return CookieSameSite.UNKNOWN;
    switch (sameSite) {
      case 'STRICT':
        return CookieSameSite.STRICT;
      case 'LAX':
        return CookieSameSite.LAX;
      case 'NONE':
        return CookieSameSite.NONE;
      default:
        return CookieSameSite.UNKNOWN;
    }
  }

  private mapConsentRelation(
    relation: string | null,
  ): CookieConsentRelation | undefined {
    if (!relation) return undefined;
    switch (relation) {
      case 'BEFORE_CONSENT':
        return CookieConsentRelation.BEFORE_CONSENT;
      case 'AFTER_CONSENT':
        return CookieConsentRelation.AFTER_CONSENT;
      case 'CONSENT_UNKNOWN':
        return CookieConsentRelation.CONSENT_UNKNOWN;
      default:
        return undefined;
    }
  }
}
