"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _keywordspecificityservice = require("./keyword-specificity.service");
describe('KeywordSpecificityService', ()=>{
    const service = new _keywordspecificityservice.KeywordSpecificityService();
    it('scores a single-word head term as TOO_GENERAL', ()=>{
        const result = service.compute('shoes');
        expect(result.level).toBe('TOO_GENERAL');
        expect(result.score).toBeLessThanOrEqual(20);
        expect(result.isLongTail).toBe(false);
    });
    it('scores a two-word phrase as GENERAL or TOO_GENERAL', ()=>{
        const result = service.compute('running shoes');
        expect([
            'TOO_GENERAL',
            'GENERAL'
        ]).toContain(result.level);
        expect(result.wordCount).toBe(2);
    });
    it('scores a longer specific phrase higher', ()=>{
        const broad = service.compute('shoes');
        const specific = service.compute('best waterproof running shoes for women');
        expect(specific.score).toBeGreaterThan(broad.score);
        expect([
            'SPECIFIC',
            'VERY_SPECIFIC'
        ]).toContain(specific.level);
        expect(specific.isLongTail).toBe(true);
    });
    it('identifies long-tail keywords with modifiers', ()=>{
        const result = service.compute('buy cheap running shoes online alger');
        expect([
            'SPECIFIC',
            'VERY_SPECIFIC'
        ]).toContain(result.level);
        expect(result.isLongTail).toBe(true);
        expect(result.wordCount).toBeGreaterThanOrEqual(3);
    });
    it('boosts score for location modifiers (local SEO)', ()=>{
        const withoutLoc = service.compute('running shoes');
        const withLoc = service.compute('running shoes alger');
        expect(withLoc.score).toBeGreaterThanOrEqual(withoutLoc.score);
    });
    it('boosts score for transactional intent', ()=>{
        const informational = service.compute('what are running shoes');
        const transactional = service.compute('buy running shoes online');
        expect(transactional.score).toBeGreaterThanOrEqual(informational.score);
    });
    it('returns SPECIFIC or VERY_SPECIFIC for high-scoring long phrases', ()=>{
        const result = service.compute('best waterproof trail running shoes for wide feet under $150');
        expect([
            'SPECIFIC',
            'VERY_SPECIFIC'
        ]).toContain(result.level);
        expect(result.isLongTail).toBe(true);
    });
    it('rankBySpecificity sorts descending by specificity', ()=>{
        const keywords = [
            'shoes',
            'buy running shoes',
            'best waterproof running shoes for women alger'
        ];
        const ranked = service.rankBySpecificity(keywords);
        expect(ranked.length).toBeGreaterThan(0);
        for(let i = 1; i < ranked.length; i++){
            expect(ranked[i - 1].result.score).toBeGreaterThanOrEqual(ranked[i].result.score);
        }
    });
    it('rankBySpecificity filters by minLevel', ()=>{
        const keywords = [
            'shoes',
            'buy running shoes alger'
        ];
        const ranked = service.rankBySpecificity(keywords, {
            minLevel: 'SPECIFIC'
        });
        for (const item of ranked){
            expect([
                'SPECIFIC',
                'VERY_SPECIFIC'
            ]).toContain(item.result.level);
        }
    });
    it('levelLabel returns a string for each level', ()=>{
        expect(service.levelLabel('TOO_GENERAL')).toBe('Too general');
        expect(service.levelLabel('VERY_SPECIFIC')).toBe('Very specific (long-tail)');
    });
    it('levelExplanation returns a non-empty string', ()=>{
        const explanation = service.levelExplanation('TOO_GENERAL');
        expect(typeof explanation).toBe('string');
        expect(explanation.length).toBeGreaterThan(0);
    });
    it('handles empty string gracefully', ()=>{
        const result = service.compute('');
        expect(result.score).toBe(0);
        expect(result.level).toBe('TOO_GENERAL');
    });
    it('score is always between 0 and 100', ()=>{
        const cases = [
            'a',
            'seo',
            'best seo agency alger',
            'buy cheap running shoes online alger delivery'
        ];
        for (const c of cases){
            const r = service.compute(c);
            expect(r.score).toBeGreaterThanOrEqual(0);
            expect(r.score).toBeLessThanOrEqual(100);
        }
    });
});

//# sourceMappingURL=keyword-specificity.service.spec.js.map