"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _bannedphrasetest = require("./banned-phrase-test");
const _fs = /*#__PURE__*/ _interop_require_wildcard(require("fs"));
const _path = /*#__PURE__*/ _interop_require_wildcard(require("path"));
const _os = /*#__PURE__*/ _interop_require_wildcard(require("os"));
function _getRequireWildcardCache(nodeInterop) {
    if (typeof WeakMap !== "function") return null;
    var cacheBabelInterop = new WeakMap();
    var cacheNodeInterop = new WeakMap();
    return (_getRequireWildcardCache = function(nodeInterop) {
        return nodeInterop ? cacheNodeInterop : cacheBabelInterop;
    })(nodeInterop);
}
function _interop_require_wildcard(obj, nodeInterop) {
    if (!nodeInterop && obj && obj.__esModule) return obj;
    if (obj === null || typeof obj !== "object" && typeof obj !== "function") return {
        default: obj
    };
    var cache = _getRequireWildcardCache(nodeInterop);
    if (cache && cache.has(obj)) return cache.get(obj);
    var newObj = {
        __proto__: null
    };
    var hasPropertyDescriptor = Object.defineProperty && Object.getOwnPropertyDescriptor;
    for(var key in obj){
        if (key !== "default" && Object.prototype.hasOwnProperty.call(obj, key)) {
            var desc = hasPropertyDescriptor ? Object.getOwnPropertyDescriptor(obj, key) : null;
            if (desc && (desc.get || desc.set)) Object.defineProperty(newObj, key, desc);
            else newObj[key] = obj[key];
        }
    }
    newObj.default = obj;
    if (cache) cache.set(obj, newObj);
    return newObj;
}
describe('Banned Phrase Test', ()=>{
    describe('scanForBannedPhrases', ()=>{
        it('should detect "violation" as banned', ()=>{
            const text = 'This is a violation of the law';
            const matches = (0, _bannedphrasetest.scanForBannedPhrases)(text, 'test.ts');
            expect(matches.length).toBeGreaterThan(0);
            expect(matches[0].phrase).toBe('violation');
            expect(matches[0].severity).toBe('error');
        });
        it('should detect "illegal" as banned', ()=>{
            const text = 'This practice is illegal under GDPR';
            const matches = (0, _bannedphrasetest.scanForBannedPhrases)(text, 'test.ts');
            expect(matches.length).toBeGreaterThan(0);
            expect(matches[0].phrase).toBe('illegal');
        });
        it('should detect "respects consent" as banned', ()=>{
            const text = 'The site respects consent';
            const matches = (0, _bannedphrasetest.scanForBannedPhrases)(text, 'test.ts');
            expect(matches.length).toBeGreaterThan(0);
            expect(matches[0].phrase).toBe('respects consent');
        });
        it('should detect "ignores consent" as banned', ()=>{
            const text = 'The site ignores consent';
            const matches = (0, _bannedphrasetest.scanForBannedPhrases)(text, 'test.ts');
            expect(matches.length).toBeGreaterThan(0);
            expect(matches[0].phrase).toBe('ignores consent');
        });
        it('should detect "no cookie banner" as warning', ()=>{
            const text = 'No cookie banner detected';
            const matches = (0, _bannedphrasetest.scanForBannedPhrases)(text, 'test.ts');
            expect(matches.length).toBeGreaterThan(0);
            expect(matches[0].severity).toBe('warning');
        });
        it('should allow "potential concern" in context', ()=>{
            const text = 'This is a potential concern that needs review';
            const matches = (0, _bannedphrasetest.scanForBannedPhrases)(text, 'test.ts');
            // Should not flag because "potential concern" is in allowed list
            const violationMatches = matches.filter((m)=>m.phrase === 'violation');
            expect(violationMatches.length).toBe(0);
        });
        it('should allow "needs legal validation" in context', ()=>{
            const text = 'This finding needs legal validation';
            const matches = (0, _bannedphrasetest.scanForBannedPhrases)(text, 'test.ts');
            const violationMatches = matches.filter((m)=>m.phrase === 'violation');
            expect(violationMatches.length).toBe(0);
        });
        it('should detect "compliant" as absolute claim', ()=>{
            const text = 'The site is fully compliant with GDPR';
            const matches = (0, _bannedphrasetest.scanForBannedPhrases)(text, 'test.ts');
            expect(matches.some((m)=>m.phrase === 'compliant')).toBe(true);
        });
        it('should detect "breaks the law" as banned', ()=>{
            const text = 'Your site breaks the law';
            const matches = (0, _bannedphrasetest.scanForBannedPhrases)(text, 'test.ts');
            expect(matches.length).toBeGreaterThan(0);
        });
        it('should detect "non-compliant" as banned', ()=>{
            const text = 'This is non-compliant with regulations';
            const matches = (0, _bannedphrasetest.scanForBannedPhrases)(text, 'test.ts');
            expect(matches.length).toBeGreaterThan(0);
        });
        it('should provide line numbers', ()=>{
            const text = 'Line 1\nLine 2\nThis is a violation\nLine 4';
            const matches = (0, _bannedphrasetest.scanForBannedPhrases)(text, 'test.ts');
            expect(matches[0].line).toBe(3);
        });
        it('should not flag banned phrases in allowed context', ()=>{
            const text = 'This is a potential concern that needs review recommended';
            const matches = (0, _bannedphrasetest.scanForBannedPhrases)(text, 'test.ts');
            const errorMatches = matches.filter((m)=>m.severity === 'error');
            expect(errorMatches.length).toBe(0);
        });
    });
    describe('runBannedPhraseTest', ()=>{
        it('should scan multiple files', async ()=>{
            const tempDir = _fs.mkdtempSync(_path.join(_os.tmpdir(), 'banned-test-'));
            _fs.writeFileSync(_path.join(tempDir, 'file1.ts'), 'const x = "violation";');
            _fs.writeFileSync(_path.join(tempDir, 'file2.ts'), 'const y = "potential concern";');
            _fs.writeFileSync(_path.join(tempDir, 'file3.md'), '# Report\nNo violations found.');
            try {
                const result = await (0, _bannedphrasetest.runBannedPhraseTest)(tempDir);
                expect(result.errorCount).toBeGreaterThan(0);
                expect(result.warningCount).toBeGreaterThanOrEqual(0);
            } finally{
                // Cleanup
                _fs.rmSync(tempDir, {
                    recursive: true
                });
            }
        });
    });
});

//# sourceMappingURL=banned-phrase-test.spec.js.map