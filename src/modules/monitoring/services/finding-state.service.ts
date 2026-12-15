import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { PrismaService } from 'src/shared/prisma/prisma.service';

export interface FindingLike {
  id: string;
  type: string;
  severity: string;
  relatedTrackerId?: string | null;
  relatedCookieId?: string | null;
  relatedEventId?: string | null;
}

/**
 * Stable finding identity: a finding keeps the same fingerprint across scans so
 * "what changed" is possible (findings themselves are deleted/rebuilt on every
 * analysis). Fingerprint = hash(websiteId + type + normalizedTarget).
 */
@Injectable()
export class FindingStateService {
  constructor(private readonly prisma: PrismaService) {}

  fingerprint(websiteId: string, finding: FindingLike): string {
    const target =
      finding.relatedTrackerId ??
      finding.relatedCookieId ??
      finding.relatedEventId ??
      '';
    return createHash('sha1')
      .update(`${websiteId}|${finding.type}|${target}`)
      .digest('hex');
  }

  /** Reconcile FindingState rows after a completed scan. */
  async syncAfterScan(
    websiteId: string,
    scanId: string,
    findings: FindingLike[],
  ): Promise<void> {
    const now = new Date();
    const seen = new Set<string>();

    for (const finding of findings) {
      const fp = this.fingerprint(websiteId, finding);
      seen.add(fp);
      const existing = await this.prisma.findingState.findUnique({
        where: { websiteId_fingerprint: { websiteId, fingerprint: fp } },
      });
      if (!existing) {
        await this.prisma.findingState.create({
          data: {
            websiteId,
            fingerprint: fp,
            type: finding.type,
            status: 'OPEN',
            firstSeenAt: now,
            lastSeenAt: now,
          },
        });
      } else {
        await this.prisma.findingState.update({
          where: { id: existing.id },
          data: {
            lastSeenAt: now,
            resolvedAt: null,
            status: existing.status === 'RESOLVED' ? 'REGRESSED' : 'OPEN',
          },
        });
      }
    }

    // Any OPEN/REGRESSED state not seen this scan is now resolved.
    const openStates = await this.prisma.findingState.findMany({
      where: { websiteId, status: { in: ['OPEN', 'REGRESSED'] } },
    });
    for (const state of openStates) {
      if (seen.has(state.fingerprint)) continue;
      await this.prisma.findingState.update({
        where: { id: state.id },
        data: { status: 'RESOLVED', resolvedAt: now },
      });
    }
  }

  async listForWebsite(websiteId: string) {
    return this.prisma.findingState.findMany({
      where: { websiteId },
      orderBy: [{ status: 'asc' }, { lastSeenAt: 'desc' }],
    });
  }
}