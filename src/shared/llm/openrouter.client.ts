import { Injectable, Logger } from '@nestjs/common';
import {
  LlmClient,
  LlmEvidence,
  LlmKeywordResult,
} from './llm-client';

const SYSTEM_PROMPT = `You are an SEO assistant. Choose exactly ONE specific long-tail keyword (2-6 words) for the given page that matches REAL search behavior shown in the evidence. It must fit the page topic. Prefer the phrase real people type or the question people ask over a generic term. Do NOT invent search volumes. The keyword MUST be copied verbatim from searchPhrases or questions — never shorten, complete, translate, or invent words (e.g. do not turn "algérie" into "alg"). Use ONLY the evidence provided. If currentTitleQuality is "excellent", keep the existing title as suggestedTitle (only tweak if the keyword is missing); same for suggestedMetaDescription when currentMetaQuality is "excellent". Output JSON only with keys: keyword, reason, basedOn (array of evidence phrases you used), suggestedTitle (<=60 chars, contains the keyword unless the current title is already excellent), suggestedMetaDescription (<=155 chars).`;

/**
 * OpenRouter-backed LLM client. Server-side only: the key is read from env and
 * never sent to the client. One retry, low temperature, JSON-only.
 */
@Injectable()
export class OpenRouterLlmClient implements LlmClient {
  private readonly logger = new Logger(OpenRouterLlmClient.name);

  async chooseKeyword(evidence: LlmEvidence): Promise<LlmKeywordResult> {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) throw new Error('OPENROUTER_API_KEY not configured');
    const model = process.env.OPENROUTER_MODEL ?? 'openai/gpt-4o-mini';

    const userMessage = JSON.stringify({
      pageTitle: evidence.title,
      h1: evidence.h1,
      metaDescription: evidence.metaDescription,
      bodyExcerpt: evidence.bodyExcerpt,
      lang: evidence.lang,
      country: evidence.country,
      searchPhrases: evidence.searchPhrases,
      questions: evidence.questions,
      currentTitleQuality: evidence.titleQuality ?? 'unknown',
      currentMetaQuality: evidence.metaQuality ?? 'unknown',
    });

    let lastErr: unknown;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await this.call(apiKey, model, userMessage);
        return this.parse(res);
      } catch (err) {
        lastErr = err;
        this.logger.debug(`OpenRouter attempt ${attempt} failed: ${(err as Error).message}`);
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error('OpenRouter failed');
  }

  private async call(apiKey: string, model: string, userMessage: string): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': process.env.OPENROUTER_REFERER ?? 'https://neyro.com',
          'X-Title': process.env.OPENROUTER_TITLE ?? 'Neyro',
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userMessage },
          ],
        }),
      });
      if (!res.ok) throw new Error(`OpenRouter HTTP ${res.status}`);
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return json.choices?.[0]?.message?.content ?? '';
    } finally {
      clearTimeout(timer);
    }
  }

  private parse(raw: string): LlmKeywordResult {
    const cleaned = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const obj = JSON.parse(cleaned) as Partial<LlmKeywordResult>;
    if (!obj.keyword || typeof obj.keyword !== 'string') {
      throw new Error('missing keyword');
    }
    return {
      keyword: obj.keyword,
      reason: obj.reason ?? '',
      basedOn: Array.isArray(obj.basedOn) ? obj.basedOn.filter((x) => typeof x === 'string') : [],
      suggestedTitle: obj.suggestedTitle ?? '',
      suggestedMetaDescription: obj.suggestedMetaDescription ?? '',
    };
  }
}