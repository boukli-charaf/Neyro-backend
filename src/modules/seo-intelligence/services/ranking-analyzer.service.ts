import { Injectable, Logger } from '@nestjs/common';
import { RankingHistoryEntry, RankingChange } from '../types/keyword.types';

@Injectable()
export class RankingAnalyzerService {
  private readonly logger = new Logger(RankingAnalyzerService.name);

  /**
   * Compare current ranking with previous to determine change.
   * Lower position = better ranking.
   */
  analyzeChange(
    previous: RankingHistoryEntry | null,
    current: { position?: number; rankingUrl?: string; found: boolean },
  ): RankingChange {
    if (!previous) {
      if (current.found && current.position) {
        return {
          type: 'NEW',
          currentPosition: current.position,
          currentUrl: current.rankingUrl,
          change: 0,
        };
      }
      return { type: 'LOST', change: 0 };
    }

    if (!current.found && previous.found) {
      return {
        type: 'LOST',
        previousPosition: previous.position,
        change: previous.position ? -previous.position : 0,
      };
    }

    if (current.found && !previous.found) {
      return {
        type: 'NEW',
        currentPosition: current.position,
        currentUrl: current.rankingUrl,
        change: 0,
      };
    }

    if (!current.found && !previous.found) {
      return { type: 'UNCHANGED', change: 0 };
    }

    const prevPos = previous.position ?? 0;
    const currPos = current.position ?? 0;
    const diff = prevPos - currPos;

    if (diff > 0) {
      return {
        type: 'IMPROVED',
        previousPosition: prevPos,
        currentPosition: currPos,
        change: diff,
      };
    } else if (diff < 0) {
      return {
        type: 'DECLINED',
        previousPosition: prevPos,
        currentPosition: currPos,
        change: -diff,
      };
    }
    return {
      type: 'UNCHANGED',
      previousPosition: prevPos,
      currentPosition: currPos,
      change: 0,
    };
  }

  /**
   * Calculate aggregate statistics from a list of ranking snapshots.
   */
  computeHistoryStats(snapshots: RankingHistoryEntry[]): {
    currentPosition: number | null;
    previousPosition: number | null;
    bestPosition: number | null;
    worstPosition: number | null;
    firstObserved: Date | null;
    lastObserved: Date | null;
  } {
    const withPosition = snapshots.filter(
      (s) => s.found && s.position && s.position > 0,
    );

    if (withPosition.length === 0) {
      return {
        currentPosition: null,
        previousPosition: null,
        bestPosition: null,
        worstPosition: null,
        firstObserved: null,
        lastObserved: null,
      };
    }

    const positions = withPosition.map((s) => s.position!);
    const sorted = [...positions].sort((a, b) => a - b);
    const sortedDates = [...snapshots].sort(
      (a, b) =>
        new Date(a.checkedAt).getTime() - new Date(b.checkedAt).getTime(),
    );

    return {
      currentPosition: positions[positions.length - 1],
      previousPosition:
        positions.length >= 2 ? positions[positions.length - 2] : null,
      bestPosition: sorted[0],
      worstPosition: sorted[sorted.length - 1],
      firstObserved: new Date(sortedDates[0].checkedAt),
      lastObserved: new Date(sortedDates[sortedDates.length - 1].checkedAt),
    };
  }

  /**
   * Group rankings by keyword and compute change for each.
   */
  computeAllChanges(
    snapshots: Array<{
      keyword: string;
      position?: number;
      rankingUrl?: string;
      found: boolean;
      checkedAt: Date;
    }>,
  ): Map<string, RankingChange> {
    const byKeyword = new Map<string, RankingHistoryEntry[]>();
    for (const snap of snapshots) {
      const existing = byKeyword.get(snap.keyword) ?? [];
      existing.push({
        checkedAt: snap.checkedAt,
        position: snap.position,
        rankingUrl: snap.rankingUrl,
        found: snap.found,
      });
      byKeyword.set(snap.keyword, existing);
    }

    const changes = new Map<string, RankingChange>();
    for (const [keyword, history] of byKeyword) {
      const sorted = history.sort(
        (a, b) =>
          new Date(a.checkedAt).getTime() - new Date(b.checkedAt).getTime(),
      );
      const current = sorted[sorted.length - 1];
      const previous = sorted.length >= 2 ? sorted[sorted.length - 2] : null;
      changes.set(keyword, this.analyzeChange(previous, current));
    }
    return changes;
  }
}
