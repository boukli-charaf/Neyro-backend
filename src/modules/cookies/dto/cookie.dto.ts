import {
  CookieConsentRelation,
  CookieObservation,
  CookieSameSite,
  CookieType,
} from '../entities/cookie-observation.entity';

export class CookieDto {
  id: string;
  name: string;
  domain: string;
  path?: string;
  type: CookieType;
  firstParty: boolean;
  attributes: {
    secure: boolean;
    httpOnly: boolean;
    sameSite?: CookieSameSite;
  };
  timing: {
    firstObservedAt: string;
    firstObservedRelativeMs?: number;
  };
  consent: {
    state: CookieConsentRelation;
  };

  static fromEntity(entity: CookieObservation): CookieDto {
    const dto = new CookieDto();
    dto.id = entity.id;
    dto.name = entity.name;
    dto.domain = entity.domain;
    dto.path = entity.path;
    dto.type = entity.type;
    dto.firstParty = entity.firstParty;
    dto.attributes = {
      secure: entity.secure,
      httpOnly: entity.httpOnly,
      sameSite: entity.sameSite ?? CookieSameSite.UNKNOWN,
    };
    dto.timing = {
      firstObservedAt: entity.detectedAt.toISOString(),
      firstObservedRelativeMs: entity.firstObservedRelativeMs,
    };
    dto.consent = {
      state: entity.consentRelation ?? CookieConsentRelation.CONSENT_UNKNOWN,
    };
    return dto;
  }
}
