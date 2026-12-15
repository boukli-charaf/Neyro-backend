/**
 * Banned phrase test utility for compliance language.
 * Ensures no legal verdict language appears in UI, API, reports, or notifications.
 */ "use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
function _export(target, all) {
    for(var name in all)Object.defineProperty(target, name, {
        enumerable: true,
        get: Object.getOwnPropertyDescriptor(all, name).get
    });
}
_export(exports, {
    get ALLOWED_PHRASES () {
        return ALLOWED_PHRASES;
    },
    get BANNED_PHRASES () {
        return BANNED_PHRASES;
    },
    get SCAN_PATTERNS () {
        return SCAN_PATTERNS;
    },
    get runBannedPhraseTest () {
        return runBannedPhraseTest;
    },
    get scanFileForBannedPhrases () {
        return scanFileForBannedPhrases;
    },
    get scanFilesForBannedPhrases () {
        return scanFilesForBannedPhrases;
    },
    get scanForBannedPhrases () {
        return scanForBannedPhrases;
    }
});
const _fs = /*#__PURE__*/ _interop_require_wildcard(require("fs"));
const _glob = require("glob");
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
const BANNED_PHRASES = [
    // Legal verdicts
    {
        phrase: 'violation',
        context: 'unqualified legal verdict',
        severity: 'error'
    },
    {
        phrase: 'illegal',
        context: 'legal conclusion',
        severity: 'error'
    },
    {
        phrase: 'unlawful',
        context: 'legal conclusion',
        severity: 'error'
    },
    {
        phrase: 'non-compliant',
        context: 'legal conclusion',
        severity: 'error'
    },
    {
        phrase: 'non compliant',
        context: 'legal conclusion',
        severity: 'error'
    },
    {
        phrase: 'compliant',
        context: 'absolute claim without qualification',
        severity: 'error'
    },
    {
        phrase: 'fully compliant',
        context: 'absolute claim',
        severity: 'error'
    },
    {
        phrase: 'gdpr compliant',
        context: 'absolute claim',
        severity: 'error'
    },
    {
        phrase: 'compliant with algerian law',
        context: 'absolute claim',
        severity: 'error'
    },
    {
        phrase: 'compliant with law',
        context: 'absolute claim',
        severity: 'error'
    },
    {
        phrase: 'breaks the law',
        context: 'legal verdict',
        severity: 'error'
    },
    {
        phrase: 'breaking the law',
        context: 'legal verdict',
        severity: 'error'
    },
    {
        phrase: 'legal violation',
        context: 'legal verdict',
        severity: 'error'
    },
    {
        phrase: 'regulatory violation',
        context: 'legal verdict',
        severity: 'error'
    },
    {
        phrase: 'fines',
        context: 'threat-based language',
        severity: 'warning'
    },
    {
        phrase: 'penalty',
        context: 'threat-based language',
        severity: 'warning'
    },
    {
        phrase: 'prosecution',
        context: 'threat-based language',
        severity: 'warning'
    },
    // Consent-specific verdicts (old enum values)
    {
        phrase: 'respects consent',
        context: 'verdict label',
        severity: 'error'
    },
    {
        phrase: 'ignores consent',
        context: 'verdict label',
        severity: 'error'
    },
    {
        phrase: 'partial consent',
        context: 'verdict label',
        severity: 'error'
    },
    {
        phrase: 'no cookie banner',
        context: 'verdict label (without qualification)',
        severity: 'warning'
    },
    {
        phrase: 'couldn\'t determine',
        context: 'verdict label',
        severity: 'warning'
    },
    {
        phrase: 'undetermined',
        context: 'verdict label',
        severity: 'warning'
    },
    // Alarmist language
    {
        phrase: 'critical violation',
        context: 'alarmist',
        severity: 'error'
    },
    {
        phrase: 'high risk violation',
        context: 'alarmist',
        severity: 'error'
    },
    {
        phrase: 'severe violation',
        context: 'alarmist',
        severity: 'error'
    }
];
const ALLOWED_PHRASES = [
    // These are explicitly allowed when used in proper context
    'potential concern',
    'potential non-compliance',
    'review recommended',
    'observed',
    'needs legal validation',
    'not legal advice',
    'automated assessment',
    'technical observation',
    'evidence suggests',
    'may involve',
    'may require',
    'should review',
    'recommended'
];
function scanForBannedPhrases(text, location) {
    const matches = [];
    const lowerText = text.toLowerCase();
    for (const banned of BANNED_PHRASES){
        const phraseLower = banned.phrase.toLowerCase();
        let index = lowerText.indexOf(phraseLower);
        while(index !== -1){
            // Check if this occurrence is in an allowed context
            const surrounding = lowerText.substring(Math.max(0, index - 50), index + phraseLower.length + 50);
            const isAllowed = ALLOWED_PHRASES.some((allowed)=>surrounding.includes(allowed.toLowerCase()));
            if (!isAllowed) {
                // Calculate line number
                const linesBefore = text.substring(0, index).split('\n').length;
                matches.push({
                    phrase: banned.phrase,
                    context: banned.context,
                    severity: banned.severity,
                    location,
                    line: linesBefore
                });
            }
            index = lowerText.indexOf(phraseLower, index + 1);
        }
    }
    return matches;
}
function scanFileForBannedPhrases(filePath, content) {
    return scanForBannedPhrases(content, filePath);
}
function scanFilesForBannedPhrases(files) {
    const allMatches = [];
    for (const [filePath, content] of files){
        const matches = scanFileForBannedPhrases(filePath, content);
        allMatches.push(...matches);
    }
    return allMatches;
}
const SCAN_PATTERNS = [
    '**/*.tsx',
    '**/*.ts',
    '**/*.json',
    '**/*.md',
    '**/*.txt'
];
async function runBannedPhraseTest(rootDir) {
    const allMatches = [];
    for (const pattern of SCAN_PATTERNS){
        const files = await (0, _glob.glob)(pattern, {
            cwd: rootDir,
            absolute: true
        });
        for (const file of files){
            try {
                const content = _fs.readFileSync(file, 'utf-8');
                const matches = scanFileForBannedPhrases(file, content);
                allMatches.push(...matches);
            } catch (err) {
            // Skip unreadable files
            }
        }
    }
    const errorCount = allMatches.filter((m)=>m.severity === 'error').length;
    const warningCount = allMatches.filter((m)=>m.severity === 'warning').length;
    return {
        passed: errorCount === 0,
        matches: allMatches,
        errorCount,
        warningCount
    };
}

//# sourceMappingURL=banned-phrase-test.js.map