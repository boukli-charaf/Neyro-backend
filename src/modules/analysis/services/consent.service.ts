import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { ConsentState, ConsentVerdict } from 'src/modules/scans/utils/scan.constants';

interface ScanEventLike {
  type: string;
  occurredAt: Date;
  relativeTimeMs: number;
  metadata: Record<string, unknown> | null;
}

interface ConsentAnalysis {
  initialState: ConsentState;
  finalState: ConsentState;
  grantedAt?: Date;
  bannerDetected: boolean;
}

@Injectable()
export class ConsentService {
  private readonly logger = new Logger(ConsentService.name);

  constructor(private readonly prisma: PrismaService) {}

  async analyze(
    scanId: string,
    events: ScanEventLike[],
  ): Promise<ConsentAnalysis> {
    const consentEvents = events
      .filter(
        (e) => e.type === 'CONSENT_DETECTED' || e.type === 'CONSENT_CHANGED',
      )
      .map((e) => {
        const data = e.metadata ?? {};
        const state = (
          typeof data.state === 'string' ? data.state : 'UNKNOWN'
        ) as ConsentState;
        return {
          occurredAt: e.occurredAt,
          state,
          provider: data.provider,
          source: data.source,
        };
      })
      .sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());

    // Idempotent: clear any prior run before persisting.
    await this.prisma.consentEvent.deleteMany({ where: { scanId } });

    if (consentEvents.length > 0) {
      await this.prisma.consentEvent.createMany({
        data: consentEvents.map((e) => ({
          scanId,
          eventType:
            e.state === 'GRANTED' || e.state === 'REJECTED'
              ? 'STATE_CHANGED'
              : 'BANNER_DETECTED',
          occurredAt: e.occurredAt,
          state: e.state,
          provider: typeof e.provider === 'string' ? e.provider : undefined,
          source: typeof e.source === 'string' ? e.source : undefined,
        })),
      });
    }

    const bannerDetected = consentEvents.some(
      (e) => e.state !== 'GRANTED' && e.state !== 'REJECTED',
    );
    const granted = consentEvents.find((e) => e.state === 'GRANTED');
    // No consent events at all means the page presented no consent UI — that is a
    // definite "not given" state, not an unknown one.
    const initialState: ConsentState = consentEvents.length
      ? consentEvents[0].state
      : 'NOT_GIVEN';
    const finalState: ConsentState = consentEvents.length
      ? consentEvents[consentEvents.length - 1].state
      : 'NOT_GIVEN';

    return {
      initialState,
      finalState,
      grantedAt: granted?.occurredAt,
      bannerDetected,
    };
  }

  /**
   * Derive one trustworthy verdict from the 3-phase clean-room observation.
   * - No banner + observations  -> NO_BANNER (tracking with no choice offered)
   * - Trackers before consent    -> IGNORES_CONSENT
   * - Banner + nothing before    -> RESPECTS_CONSENT (choice was honoured)
   * - Ambiguous (unknown timing) -> PARTIAL / UNDETERMINED (never guessed)
   */
  computeVerdict(input: {
    bannerDetected: boolean;
    trackersBeforeConsent: number;
    trackersUnknown: number;
    finalState: ConsentState;
    hasObservations: boolean;
  }): ConsentVerdict {
    const {
      bannerDetected,
      trackersBeforeConsent,
      trackersUnknown,
      finalState,
      hasObservations,
    } = input;

    if (!bannerDetected) {
      return hasObservations ? 'NO_BANNER' : 'UNDETERMINED';
    }
    if (trackersBeforeConsent > 0) return 'IGNORES_CONSENT';
    if (trackersUnknown > 0 && finalState !== 'GRANTED') return 'PARTIAL';
    if (finalState === 'GRANTED' || finalState === 'REJECTED') {
      return 'RESPECTS_CONSENT';
    }
    return 'UNDETERMINED';
  }
}
