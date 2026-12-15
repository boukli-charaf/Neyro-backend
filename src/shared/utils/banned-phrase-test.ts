/**
 * Banned phrase test utility for compliance language.
 * Ensures no legal verdict language appears in UI, API, reports, or notifications.
 */

import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';

export const BANNED_PHRASES: Array<{ phrase: string; context: string; severity: 'error' | 'warning' }> = [
  // Legal verdicts
  { phrase: 'violation', context: 'unqualified legal verdict', severity: 'error' },
  { phrase: 'illegal', context: 'legal conclusion', severity: 'error' },
  { phrase: 'unlawful', context: 'legal conclusion', severity: 'error' },
  { phrase: 'non-compliant', context: 'legal conclusion', severity: 'error' },
  { phrase: 'non compliant', context: 'legal conclusion', severity: 'error' },
  { phrase: 'compliant', context: 'absolute claim without qualification', severity: 'error' },
  { phrase: 'fully compliant', context: 'absolute claim', severity: 'error' },
  { phrase: 'gdpr compliant', context: 'absolute claim', severity: 'error' },
  { phrase: 'compliant with algerian law', context: 'absolute claim', severity: 'error' },
  { phrase: 'compliant with law', context: 'absolute claim', severity: 'error' },
  { phrase: 'breaks the law', context: 'legal verdict', severity: 'error' },
  { phrase: 'breaking the law', context: 'legal verdict', severity: 'error' },
  { phrase: 'legal violation', context: 'legal verdict', severity: 'error' },
  { phrase: 'regulatory violation', context: 'legal verdict', severity: 'error' },
  { phrase: 'fines', context: 'threat-based language', severity: 'warning' },
  { phrase: 'penalty', context: 'threat-based language', severity: 'warning' },
  { phrase: 'prosecution', context: 'threat-based language', severity: 'warning' },
  
  // Consent-specific verdicts (old enum values)
  { phrase: 'respects consent', context: 'verdict label', severity: 'error' },
  { phrase: 'ignores consent', context: 'verdict label', severity: 'error' },
  { phrase: 'partial consent', context: 'verdict label', severity: 'error' },
  { phrase: 'no cookie banner', context: 'verdict label (without qualification)', severity: 'warning' },
  { phrase: 'couldn\'t determine', context: 'verdict label', severity: 'warning' },
  { phrase: 'undetermined', context: 'verdict label', severity: 'warning' },
  
  // Alarmist language
  { phrase: 'critical violation', context: 'alarmist', severity: 'error' },
  { phrase: 'high risk violation', context: 'alarmist', severity: 'error' },
  { phrase: 'severe violation', context: 'alarmist', severity: 'error' },
];

export const ALLOWED_PHRASES = [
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
  'recommended',
];

export interface BannedPhraseMatch {
  phrase: string;
  context: string;
  severity: 'error' | 'warning';
  location: string;
  line?: number;
}

export function scanForBannedPhrases(
  text: string,
  location: string
): BannedPhraseMatch[] {
  const matches: BannedPhraseMatch[] = [];
  const lowerText = text.toLowerCase();
  
  for (const banned of BANNED_PHRASES) {
    const phraseLower = banned.phrase.toLowerCase();
    let index = lowerText.indexOf(phraseLower);
    
    while (index !== -1) {
      // Check if this occurrence is in an allowed context
      const surrounding = lowerText.substring(Math.max(0, index - 50), index + phraseLower.length + 50);
      const isAllowed = ALLOWED_PHRASES.some(allowed => surrounding.includes(allowed.toLowerCase()));
      
      if (!isAllowed) {
        // Calculate line number
        const linesBefore = text.substring(0, index).split('\n').length;
        matches.push({
          phrase: banned.phrase,
          context: banned.context,
          severity: banned.severity,
          location,
          line: linesBefore,
        });
      }
      
      index = lowerText.indexOf(phraseLower, index + 1);
    }
  }
  
  return matches;
}

export function scanFileForBannedPhrases(filePath: string, content: string): BannedPhraseMatch[] {
  return scanForBannedPhrases(content, filePath);
}

export function scanFilesForBannedPhrases(files: Map<string, string>): BannedPhraseMatch[] {
  const allMatches: BannedPhraseMatch[] = [];
  for (const [filePath, content] of files) {
    const matches = scanFileForBannedPhrases(filePath, content);
    allMatches.push(...matches);
  }
  return allMatches;
}

// Common file patterns to scan
export const SCAN_PATTERNS = [
  '**/*.tsx',
  '**/*.ts',
  '**/*.json',
  '**/*.md',
  '**/*.txt',
];

export async function runBannedPhraseTest(rootDir: string): Promise<{
  passed: boolean;
  matches: BannedPhraseMatch[];
  errorCount: number;
  warningCount: number;
}> {
  const allMatches: BannedPhraseMatch[] = [];
  
  for (const pattern of SCAN_PATTERNS) {
    const files = await glob(pattern, { cwd: rootDir, absolute: true });
    for (const file of files) {
      try {
        const content = fs.readFileSync(file, 'utf-8');
        const matches = scanFileForBannedPhrases(file, content);
        allMatches.push(...matches);
      } catch (err) {
        // Skip unreadable files
      }
    }
  }
  
  const errorCount = allMatches.filter(m => m.severity === 'error').length;
  const warningCount = allMatches.filter(m => m.severity === 'warning').length;
  
  return {
    passed: errorCount === 0,
    matches: allMatches,
    errorCount,
    warningCount,
  };
}