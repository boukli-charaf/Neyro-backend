import { TrackerCategory, TrackerDetectionMethod } from '../tracker.types';

export class TrackerDto {
  id: string;
  provider: { name: string; domain?: string };
  product: { name: string };
  category: TrackerCategory;
  detection: { method: TrackerDetectionMethod; confidence?: number };
  timing: {
    firstSeenAt: string;
    firstSeenRelativeMs?: number;
    lastSeenAt?: string;
  };
  requests: { count: number };
  consent: { state: 'BEFORE_CONSENT' | 'AFTER_CONSENT' | 'CONSENT_UNKNOWN' };
  evidence: { hostname?: string; resourceType?: string; initiator?: string };

  static fromEntity(entity: {
    id: string;
    provider: string;
    product: string;
    category: string | null;
    confidence: number | null;
    firstSeenAt: Date | null;
    lastSeenAt: Date | null;
    requestCount: number;
    consentRelation: string | null;
    metadata: Record<string, unknown> | null;
  }): TrackerDto {
    const dto = new TrackerDto();
    dto.id = entity.id;
    dto.provider = { name: entity.provider };
    dto.product = { name: entity.product };
    dto.category = (entity.category as TrackerCategory) ?? 'UNKNOWN';

    const meta = (entity.metadata ?? {}) as {
      detectionMethod?: string;
      evidence?: {
        hostname?: string;
        resourceType?: string;
        initiator?: string;
      };
      firstSeenRelativeMs?: number;
      lastSeenRelativeMs?: number;
    };

    dto.detection = {
      method:
        (meta.detectionMethod as TrackerDetectionMethod) ?? 'NETWORK_REQUEST',
      confidence: entity.confidence ?? undefined,
    };
    dto.timing = {
      firstSeenAt:
        entity.firstSeenAt?.toISOString() ?? new Date(0).toISOString(),
      firstSeenRelativeMs: meta.firstSeenRelativeMs,
      lastSeenAt: entity.lastSeenAt?.toISOString() ?? new Date(0).toISOString(),
    };
    dto.requests = { count: entity.requestCount };
    dto.consent = {
      state:
        (entity.consentRelation as
          | 'BEFORE_CONSENT'
          | 'AFTER_CONSENT'
          | 'CONSENT_UNKNOWN') ?? 'CONSENT_UNKNOWN',
    };
    dto.evidence = meta.evidence ?? {};
    return dto;
  }
}
