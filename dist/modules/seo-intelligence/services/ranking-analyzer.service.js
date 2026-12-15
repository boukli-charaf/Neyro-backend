"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "RankingAnalyzerService", {
    enumerable: true,
    get: function() {
        return RankingAnalyzerService;
    }
});
const _common = require("@nestjs/common");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") {
        r = Reflect.decorate(decorators, target, key, desc);
    } else {
        for(var i = decorators.length - 1; i >= 0; i--){
            if (d = decorators[i]) {
                r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
            }
        }
    }
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
let RankingAnalyzerService = class RankingAnalyzerService {
    /**
   * Compare current ranking with previous to determine change.
   * Lower position = better ranking.
   */ analyzeChange(previous, current) {
        if (!previous) {
            if (current.found && current.position) {
                return {
                    type: 'NEW',
                    currentPosition: current.position,
                    currentUrl: current.rankingUrl,
                    change: 0
                };
            }
            return {
                type: 'LOST',
                change: 0
            };
        }
        if (!current.found && previous.found) {
            return {
                type: 'LOST',
                previousPosition: previous.position,
                change: previous.position ? -previous.position : 0
            };
        }
        if (current.found && !previous.found) {
            return {
                type: 'NEW',
                currentPosition: current.position,
                currentUrl: current.rankingUrl,
                change: 0
            };
        }
        if (!current.found && !previous.found) {
            return {
                type: 'UNCHANGED',
                change: 0
            };
        }
        const prevPos = previous.position ?? 0;
        const currPos = current.position ?? 0;
        const diff = prevPos - currPos;
        if (diff > 0) {
            return {
                type: 'IMPROVED',
                previousPosition: prevPos,
                currentPosition: currPos,
                change: diff
            };
        } else if (diff < 0) {
            return {
                type: 'DECLINED',
                previousPosition: prevPos,
                currentPosition: currPos,
                change: -diff
            };
        }
        return {
            type: 'UNCHANGED',
            previousPosition: prevPos,
            currentPosition: currPos,
            change: 0
        };
    }
    /**
   * Calculate aggregate statistics from a list of ranking snapshots.
   */ computeHistoryStats(snapshots) {
        const withPosition = snapshots.filter((s)=>s.found && s.position && s.position > 0);
        if (withPosition.length === 0) {
            return {
                currentPosition: null,
                previousPosition: null,
                bestPosition: null,
                worstPosition: null,
                firstObserved: null,
                lastObserved: null
            };
        }
        const positions = withPosition.map((s)=>s.position);
        const sorted = [
            ...positions
        ].sort((a, b)=>a - b);
        const sortedDates = [
            ...snapshots
        ].sort((a, b)=>new Date(a.checkedAt).getTime() - new Date(b.checkedAt).getTime());
        return {
            currentPosition: positions[positions.length - 1],
            previousPosition: positions.length >= 2 ? positions[positions.length - 2] : null,
            bestPosition: sorted[0],
            worstPosition: sorted[sorted.length - 1],
            firstObserved: new Date(sortedDates[0].checkedAt),
            lastObserved: new Date(sortedDates[sortedDates.length - 1].checkedAt)
        };
    }
    /**
   * Group rankings by keyword and compute change for each.
   */ computeAllChanges(snapshots) {
        const byKeyword = new Map();
        for (const snap of snapshots){
            const existing = byKeyword.get(snap.keyword) ?? [];
            existing.push({
                checkedAt: snap.checkedAt,
                position: snap.position,
                rankingUrl: snap.rankingUrl,
                found: snap.found
            });
            byKeyword.set(snap.keyword, existing);
        }
        const changes = new Map();
        for (const [keyword, history] of byKeyword){
            const sorted = history.sort((a, b)=>new Date(a.checkedAt).getTime() - new Date(b.checkedAt).getTime());
            const current = sorted[sorted.length - 1];
            const previous = sorted.length >= 2 ? sorted[sorted.length - 2] : null;
            changes.set(keyword, this.analyzeChange(previous, current));
        }
        return changes;
    }
    constructor(){
        this.logger = new _common.Logger(RankingAnalyzerService.name);
    }
};
RankingAnalyzerService = _ts_decorate([
    (0, _common.Injectable)()
], RankingAnalyzerService);

//# sourceMappingURL=ranking-analyzer.service.js.map