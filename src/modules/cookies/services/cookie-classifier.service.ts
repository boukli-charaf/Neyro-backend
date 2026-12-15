import { Injectable, Logger } from '@nestjs/common';
import {
  CookieObservation,
  CookieConsentRelation,
  CookieType,
} from '../entities/cookie-observation.entity';

interface ClassificationRule {
  match: (cookie: CookieObservation) => boolean;
  type: CookieType;
}

@Injectable()
export class CookieClassifierService {
  private readonly logger = new Logger(CookieClassifierService.name);
  private readonly rules: ClassificationRule[] = [
    {
      match: (c) =>
        c.name === '_ga' ||
        c.name === '_gid' ||
        c.name === '_gat' ||
        c.name === '_gac_' ||
        /^_utm[a-z]?$/.test(c.name),
      type: CookieType.ANALYTICS,
    },
    {
      match: (c) =>
        c.name === '_fbp' ||
        c.name === '_fbc' ||
        c.name.startsWith('_fbq') ||
        c.name === 'muc_ads' ||
        c.name === 'muc_uid',
      type: CookieType.ADVERTISING,
    },
    {
      match: (c) =>
        c.name.startsWith('_pin_') ||
        c.name === '_pinterest_sess' ||
        c.name === 'pinterest_sec_id',
      type: CookieType.ADVERTISING,
    },
    {
      match: (c) =>
        c.name === 'NID' ||
        c.name.startsWith('_gcl_') ||
        c.name === 'ads_prefs' ||
        c.name === 'attn_',
      type: CookieType.ADVERTISING,
    },
    {
      match: (c) =>
        c.name.startsWith('__stripe') ||
        c.name === 'csrf' ||
        c.name.startsWith('csrf_') ||
        c.name === 'sessionid' ||
        c.name === 'sid' ||
        c.name === 'PHPSESSID',
      type: CookieType.NECESSARY,
    },
    {
      match: (c) =>
        c.name.startsWith('lang') ||
        c.name.startsWith('locale') ||
        c.name.startsWith('theme') ||
        c.name === 'tz',
      type: CookieType.FUNCTIONAL,
    },
  ];

  classify(cookie: CookieObservation): CookieType {
    for (const rule of this.rules) {
      if (rule.match(cookie)) {
        return rule.type;
      }
    }

    if (cookie.firstParty) {
      return CookieType.NECESSARY;
    }

    return CookieType.UNKNOWN;
  }

  classifyConsentRelation(
    cookie: CookieObservation,
    consentGrantedAt?: Date,
  ): CookieConsentRelation {
    if (!consentGrantedAt) {
      return CookieConsentRelation.CONSENT_UNKNOWN;
    }

    const cookieTime = cookie.detectedAt.getTime();
    const consentTime = consentGrantedAt.getTime();

    if (cookieTime < consentTime) {
      return CookieConsentRelation.BEFORE_CONSENT;
    }

    return CookieConsentRelation.AFTER_CONSENT;
  }
}
