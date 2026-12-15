import { Injectable, Logger } from '@nestjs/common';
import { CookieClassifierService } from './cookie-classifier.service';
import { CookieRepository } from '../repositories/cookie.repository';
import { CookieQueryDto } from '../dto/cookie-query.dto';
import {
  CookieConsentRelation,
  CookieObservation,
  CookieType,
} from '../entities/cookie-observation.entity';

@Injectable()
export class CookieService {
  private readonly logger = new Logger(CookieService.name);

  constructor(
    private readonly cookies: CookieRepository,
    private readonly classifier: CookieClassifierService,
  ) {}

  async findByScanId(
    scanId: string,
    page: number,
    limit: number,
    query: CookieQueryDto,
  ): Promise<CookieObservation[]> {
    const observations = await this.cookies.findByScanId(scanId, page, limit, {
      type: query.type,
      domain: query.domain,
      consentRelation: query.consentState,
    });

    return observations.map((obs) => this.applyClassification(obs));
  }

  async countByScan(scanId: string, query: CookieQueryDto): Promise<number> {
    return this.cookies.countByScan(scanId, {
      type: query.type,
      domain: query.domain,
      consentRelation: query.consentState,
    });
  }

  async ingestObservation(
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
    const entity = await this.cookies.upsertFromObservation(scanId, input);
    return this.applyClassification(entity);
  }

  private applyClassification(entity: CookieObservation): CookieObservation {
    const classifiedType = this.classifier.classify(entity);
    if (classifiedType !== CookieType.UNKNOWN) {
      entity.type = classifiedType;
    }
    return entity;
  }
}
