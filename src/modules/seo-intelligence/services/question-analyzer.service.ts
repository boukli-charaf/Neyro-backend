import { Injectable, Logger } from '@nestjs/common';
import {
  SearchQuestion,
  QuestionCoverageResult,
} from '../types/question.types';
import { ContentCoverageStatus } from '../types/common';

@Injectable()
export class QuestionAnalyzerService {
  private readonly logger = new Logger(QuestionAnalyzerService.name);

  /**
   * Compare a question against page content to determine coverage.
   * Uses keyword overlap and semantic matching heuristics.
   */
  assessCoverage(
    question: SearchQuestion,
    pageContent: {
      title: string;
      h1: string | null;
      headings: string[];
      bodyText: string;
      faqQuestions: string[];
      schemaTypes: string[];
    },
  ): {
    status: ContentCoverageStatus;
    confidence: number;
    matchReason: string;
  } {
    const questionLower = question.question.toLowerCase().trim();
    const questionWords = this.extractKeywords(questionLower);

    const titleMatch = this.overlaps(
      questionLower,
      pageContent.title.toLowerCase(),
    );
    const h1Match = pageContent.h1
      ? this.overlaps(questionLower, pageContent.h1.toLowerCase())
      : false;
    const headingMatch = pageContent.headings.some((h) =>
      this.overlaps(questionLower, h.toLowerCase()),
    );
    const bodyMatch = this.overlaps(
      questionLower,
      pageContent.bodyText.toLowerCase(),
    );
    const faqMatch = pageContent.faqQuestions.some((q) =>
      this.overlaps(questionLower, q.toLowerCase()),
    );

    const matches = [
      titleMatch,
      h1Match,
      headingMatch,
      bodyMatch,
      faqMatch,
    ].filter(Boolean).length;
    const keywordOverlap = this.computeKeywordOverlap(questionWords, [
      pageContent.title,
      pageContent.h1 ?? '',
      ...pageContent.headings,
      pageContent.bodyText,
    ]);

    if (matches >= 4 || keywordOverlap > 0.6) {
      return {
        status: 'COVERED',
        confidence: Math.min(0.95, 0.5 + keywordOverlap),
        matchReason: 'Strong content overlap detected.',
      };
    }
    if (matches >= 2 || keywordOverlap > 0.3) {
      return {
        status: 'PARTIALLY_COVERED',
        confidence: Math.min(0.7, 0.3 + keywordOverlap),
        matchReason: 'Partial content overlap detected.',
      };
    }
    if (matches === 1 || keywordOverlap > 0.1) {
      return {
        status: 'UNCERTAIN',
        confidence: 0.3,
        matchReason: 'Minimal content overlap; requires manual review.',
      };
    }
    return {
      status: 'NOT_DETECTED',
      confidence: 0.9,
      matchReason: 'No clear coverage detected in page content.',
    };
  }

  assessBatch(
    questions: SearchQuestion[],
    pages: Array<{
      url: string;
      title: string;
      h1: string | null;
      headings: string[];
      bodyText: string;
      faqQuestions: string[];
      schemaTypes: string[];
    }>,
  ): QuestionCoverageResult[] {
    const results: QuestionCoverageResult[] = [];

    for (const question of questions) {
      const coveredPages: Array<{
        url: string;
        coverageStatus: string;
        matchReason: string;
      }> = [];

      for (const page of pages) {
        const { status, confidence, matchReason } = this.assessCoverage(
          question,
          page,
        );
        if (status !== 'NOT_DETECTED') {
          coveredPages.push({
            url: page.url,
            coverageStatus: status,
            matchReason,
          });
        }
      }

      const overallStatus =
        coveredPages.length === 0
          ? 'NOT_DETECTED'
          : coveredPages.every((p) => p.coverageStatus === 'COVERED')
            ? 'COVERED'
            : 'PARTIALLY_COVERED';

      results.push({
        question,
        coveredPages,
        overallStatus,
        confidence:
          coveredPages.length > 0
            ? Math.max(
                ...coveredPages.map((p) =>
                  p.coverageStatus === 'COVERED' ? 0.8 : 0.5,
                ),
              )
            : 0.9,
      });
    }

    return results;
  }

  private extractKeywords(text: string): string[] {
    return text
      .replace(/[?!.,;:'"()\[\]{}]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .filter((w) => !this.isStopWord(w));
  }

  private isStopWord(word: string): boolean {
    const stopWords = new Set([
      'the',
      'and',
      'for',
      'are',
      'but',
      'not',
      'you',
      'all',
      'can',
      'her',
      'was',
      'one',
      'our',
      'out',
      'has',
      'have',
      'had',
      'been',
      'will',
      'would',
      'could',
      'should',
      'does',
      'did',
      'may',
      'might',
      'must',
      'shall',
      'this',
      'that',
      'with',
      'from',
      'they',
      'them',
      'their',
      'what',
      'when',
      'where',
      'which',
      'who',
      'whom',
      'why',
      'how',
      'each',
      'every',
      'many',
      'some',
      'any',
      'than',
      'then',
      'there',
      'these',
      'those',
      'more',
      'most',
      'less',
      'least',
      'also',
    ]);
    return stopWords.has(word);
  }

  private overlaps(a: string, b: string): boolean {
    const aWords = new Set(this.extractKeywords(a));
    const bWords = new Set(this.extractKeywords(b));
    let common = 0;
    for (const w of aWords) {
      if (bWords.has(w)) common++;
    }
    return common >= Math.min(2, Math.ceil(aWords.size / 3));
  }

  private computeKeywordOverlap(
    questionWords: string[],
    texts: string[],
  ): number {
    if (questionWords.length === 0) return 0;
    const combinedText = texts.join(' ').toLowerCase();
    let matches = 0;
    for (const w of questionWords) {
      if (combinedText.includes(w)) matches++;
    }
    return matches / questionWords.length;
  }
}
