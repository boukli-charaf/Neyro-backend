import { Injectable, Logger, Inject } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { LLM_CLIENT } from 'src/shared/llm/llm-client';
import type { LlmClient, LlmKeywordResult } from 'src/shared/llm/llm-client';
import { assertPublicUrl } from 'src/shared/utils/ssrf-guard';

export interface KeywordCandidate {
  keyword: string;
  position: number;
}

/** Data source behind an interface so a paid provider can be swapped in later. */
export interface KeywordSource {
  suggest(seed: string, locale: { hl: string; gl: string }): Promise<KeywordCandidate[]>;
}

export interface PageKeywordInput {
  pageUrl: string;
  title: string;
  h1?: string | null;
  metaDescription?: string | null;
  lang?: string | null;
}

export interface KeywordSuggestion {
  pageUrl: string;
  currentTitle: string;
  primary: { keyword: string };
  alternatives: Array<{ keyword: string }>;
  suggestedTitle: string;
  suggestedMetaDescription: string;
  source: 'autocomplete' | 'provider' | 'openrouter' | 'fallback';
  generatedAt: string;
  basedOn: string[];
  /** Quality of the page's CURRENT title/meta so callers know whether the
   * existing on-page SEO is already excellent and should be kept. */
  titleQuality?: 'excellent' | 'good' | 'poor' | 'missing';
  metaQuality?: 'excellent' | 'good' | 'poor' | 'missing';
}

const STOP_WORDS = new Set([
  'the','a','an','and','or','of','to','in','on','for','with','your','you','our','we','is','are','be','this','that','from','by','at','as','it','its','page','home','welcome',
]);

const MODIFIERS = ['best', 'for', 'price', 'near me', 'how to', 'vs', 'review', 'buy'];

const SUGGEST_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Google Autocomplete is unofficial: it can rate-limit or change. It must
 * degrade gracefully — never crash a scan. All calls are cached and time-boxed.
 */
@Injectable()
export class GoogleAutocompleteSource implements KeywordSource {
  private readonly logger = new Logger(GoogleAutocompleteSource.name);
  private readonly cache = new Map<
    string,
    { candidates: KeywordCandidate[]; ts: number }
  >();

  async suggest(
    seed: string,
    locale: { hl: string; gl: string },
  ): Promise<KeywordCandidate[]> {
    const key = `${seed.toLowerCase()}|${locale.hl}|${locale.gl}`;
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.ts < SUGGEST_CACHE_TTL_MS) {
      return cached.candidates;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=${encodeURIComponent(
        locale.hl,
      )}&gl=${encodeURIComponent(locale.gl)}&q=${encodeURIComponent(seed)}`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return [];
      const json = (await res.json()) as [string, string[]];
      const list = Array.isArray(json?.[1]) ? json[1] : [];
      const candidates = list
        .map((keyword, i) => ({ keyword, position: i }))
        .filter((c) => c.keyword.trim().length > 0);
      this.cache.set(key, { candidates, ts: Date.now() });
      return candidates;
    } catch (err) {
      this.logger.debug(`Autocomplete failed for "${seed}": ${(err as Error).message}`);
      return [];
    } finally {
      clearTimeout(timer);
    }
  }
}

@Injectable()
export class KeywordSuggestionService {
  private readonly logger = new Logger(KeywordSuggestionService.name);

  constructor(
    @Inject('KeywordSource') private readonly source: KeywordSource,
    private readonly prisma: PrismaService,
    @Inject(LLM_CLIENT) private readonly llm: LlmClient,
  ) {}

  private readonly cooldown = new Map<string, number>();
  private readonly dailyCount = new Map<string, { day: string; count: number }>();

  /** On-demand suggestion: evidence (searches + questions) → LLM → validate → save. */
  async suggestOnDemand(
    websiteId: string,
    input: PageKeywordInput,
    userId: string,
    dailyCap = 50,
  ): Promise<
    | { status: 'ok'; suggestion: KeywordSuggestion; source: 'openrouter' | 'fallback' }
    | { status: 'cooldown' }
    | { status: 'no_data' }
    | { status: 'quota' }
  > {
    // Per-page cooldown (3 min).
    const now = Date.now();
    const last = this.cooldown.get(input.pageUrl) ?? 0;
    if (now - last < 3 * 60_000) return { status: 'cooldown' };
    this.cooldown.set(input.pageUrl, now);

    // Per-user daily cap.
    const day = new Date().toISOString().slice(0, 10);
    const rec = this.dailyCount.get(userId);
    const count = rec && rec.day === day ? rec.count : 0;
    if (count >= dailyCap) return { status: 'quota' };
    this.dailyCount.set(userId, { day, count: count + 1 });

    const seed = this.seedFromTitle(input);
    const locale = this.localeFromLang(input.lang ?? this.detectLang(input));

    // Search phrases.
    const phrases = new Map<string, number>();
    let requests = 0;
    const trySeed = async (q: string) => {
      if (requests >= 12 || !q) return;
      requests++;
      const res = await this.source.suggest(q, locale);
      let i = 0;
      for (const c of res) {
        if (!phrases.has(c.keyword.toLowerCase())) phrases.set(c.keyword.toLowerCase(), i++);
      }
      await this.delay(100);
    };
    await trySeed(seed);
    for (const mod of MODIFIERS) {
      if (requests >= 12) break;
      await trySeed(`${seed} ${mod}`);
    }

    // Questions: question-style autocomplete + stored SearchQuestion data.
    const questions = new Set<string>();
    for (const q of ['how', 'what', 'why', 'can', 'is', 'does', 'best', 'vs']) {
      if (requests >= 20) break;
      requests++;
      const res = await this.source.suggest(`${q} ${seed}`, locale);
      for (const c of res) if (/\?/.test(c.keyword) || /^(how|what|why|can|is|does|best|vs)\b/i.test(c.keyword)) questions.add(c.keyword);
      await this.delay(80);
    }
    try {
      const stored = await this.prisma.searchQuestion.findMany({
        where: { websiteId },
        take: 50,
        select: { question: true },
      });
      const seedTokens = seed.split(' ');
      for (const s of stored) {
        if (seedTokens.some((t) => s.question.toLowerCase().includes(t))) {
          questions.add(s.question);
        }
      }
    } catch {
      // ignore
    }

    let evidencePhrases = [...phrases.keys()];
    let evidenceQuestions = [...questions];
    if (evidencePhrases.length === 0 && evidenceQuestions.length === 0) {
      // No autocomplete data available — fall back to the page seed rather than
      // returning an error. The suggestion is still useful and honest.
      phrases.set(seed, 0);
      evidencePhrases = [seed];
    }

    const bodyExcerpt = await this.fetchExcerpt(input.pageUrl);
    const titleQuality = this.assessTitle(input.title);
    const metaQuality = this.assessMeta(input.metaDescription);

    let llmResult: LlmKeywordResult | null = null;
    try {
      llmResult = await this.llm.chooseKeyword({
        title: input.title,
        h1: input.h1 ?? '',
        metaDescription: input.metaDescription ?? '',
        bodyExcerpt,
        lang: locale.hl,
        country: locale.gl,
        searchPhrases: evidencePhrases,
        questions: evidenceQuestions,
        titleQuality,
        metaQuality,
      });
    } catch (err) {
      this.logger.debug(`LLM chooseKeyword failed: ${(err as Error).message}`);
    }

    const evidenceList = [...evidencePhrases, ...evidenceQuestions];
    const evidenceSet = new Set(evidenceList.map((s) => s.toLowerCase()));
    let source: 'openrouter' | 'fallback' = 'openrouter';
    let chosen = llmResult;

    const valid =
      chosen &&
      this.isValidKeyword(chosen.keyword, input) &&
      chosen.basedOn.every((b) => evidenceSet.has(b.toLowerCase())) &&
      this.keywordSupportedByEvidence(chosen.keyword, evidenceList) &&
      chosen.suggestedTitle.length <= 60 &&
      chosen.suggestedMetaDescription.length <= 155;

    if (!valid) {
      source = 'fallback';
      const fallbackPhrase =
        evidencePhrases
          .filter((p) => this.specificity(p) >= 1)
          .sort((a, b) => (phrases.get(a) ?? 0) - (phrases.get(b) ?? 0))[0] ??
        evidencePhrases[0] ??
        seed;
      const kw = this.normalizeKeyword(fallbackPhrase);
      chosen = {
        keyword: kw,
        reason: `People actually search for “${kw}” — more specific than a single generic word, so it converts better.`,
        basedOn: [fallbackPhrase].filter((p) => evidenceSet.has(p.toLowerCase())),
        suggestedTitle: this.buildTitle(kw, input.title),
        suggestedMetaDescription: this.buildMeta(kw, input),
      };
    }

    const suggestion: KeywordSuggestion = {
      pageUrl: input.pageUrl,
      currentTitle: input.title,
      primary: { keyword: chosen!.keyword },
      alternatives: [],
      suggestedTitle: chosen!.suggestedTitle,
      suggestedMetaDescription: chosen!.suggestedMetaDescription,
      source,
      generatedAt: new Date().toISOString(),
      basedOn: chosen!.basedOn,
      titleQuality,
      metaQuality,
    };

    try {
      await this.prisma.seoExternalData.create({
        data: {
          websiteId,
          sourceType: 'KEYWORD_SUGGESTION',
          source,
          pageUrl: input.pageUrl,
          query: chosen!.keyword,
          normalizedData: {
            ...suggestion,
            basedOn: chosen!.basedOn,
          } as unknown as object,
          retrievedAt: new Date(),
        },
      });
    } catch (err) {
      this.logger.debug(`save suggestion failed: ${(err as Error).message}`);
    }

    return { status: 'ok', suggestion, source };
  }

  private isValidKeyword(kw: string, input?: PageKeywordInput): boolean {
    const words = kw.trim().split(/\s+/);
    if (words.length < 3 || words.length > 6) return false; // Must be 3-6 words (long-tail)
    
    // Reject generic head terms
    const genericHeadTerms = ['software', 'service', 'product', 'solution', 'platform', 'tool', 'app', 'company', 'business', 'brand', 'home', 'page', 'site', 'web', 'online', 'digital', 'best', 'top', 'review', 'guide'];
    if (genericHeadTerms.some(term => kw.toLowerCase().includes(term) && words.length <= 3)) return false;
    
    // Reject if mostly brand name (if we have input)
    if (input?.title) {
      const brand = input.title.split(/[|–—]/).pop()?.trim().toLowerCase();
      if (brand && kw.toLowerCase().includes(brand)) {
        const brandWords = brand.split(/\s+/);
        if (words.filter(w => brandWords.includes(w.toLowerCase())).length >= words.length * 0.5) {
          return false; // More than 50% brand words
        }
      }
    }
    
    return true;
  }

  /**
   * Heuristic quality of the CURRENT title. "excellent" = ideal length and
   * carries real content (not just a brand name) — the LLM should preserve it.
   */
  private assessTitle(title?: string | null): 'excellent' | 'good' | 'poor' | 'missing' {
    const t = (title ?? '').trim();
    if (!t) return 'missing';
    const len = t.length;
    if (len >= 30 && len <= 60) return 'excellent';
    if ((len >= 20 && len < 30) || (len > 60 && len <= 70)) return 'good';
    return 'poor';
  }

  /** Same for the meta description — ideal ~70–160 chars. */
  private assessMeta(desc?: string | null): 'excellent' | 'good' | 'poor' | 'missing' {
    const d = (desc ?? '').trim();
    if (!d) return 'missing';
    const len = d.length;
    if (len >= 70 && len <= 160) return 'excellent';
    if ((len >= 50 && len < 70) || (len > 160 && len <= 170)) return 'good';
    return 'poor';
  }

  /**
   * Every content token of the keyword must appear in the search evidence —
   * stops the LLM from inventing or truncating words ("en alg" for "en
   * algérie"). Tokens may be composed across different evidence phrases.
   */
  private keywordSupportedByEvidence(kw: string, evidence: string[]): boolean {
    // Normalize accents so \b works on ASCII ("algérie" → "algerie") and a
    // truncated token like "alg" can't match inside "algerie".
    const norm = (s: string) =>
      s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const tokens = norm(kw)
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1);
    if (tokens.length === 0) return false;
    const haystacks = evidence.map(norm);
    return tokens.every((t) =>
      haystacks.some((h) => new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(h)),
    );
  }

  /**
   * Best-effort language detection from the page's own text, used when no
   * explicit lang is stored — autocomplete evidence must match the page's
   * language or suggestions come back in the wrong locale.
   */
  private detectLang(input: PageKeywordInput): string {
    const text = `${input.title} ${input.h1 ?? ''} ${input.metaDescription ?? ''}`.toLowerCase();
    if (/[\u0600-\u06FF]/.test(text)) return 'ar';
    const score = (words: string[]) =>
      words.reduce((n, w) => n + (new RegExp(`\\b${w}\\b`, 'i').test(text) ? 1 : 0), 0);
    const fr = score(['le','la','les','des','une','pour','avec','votre','vous','est','sont','sur','pas','plus','en','du','au','aux','professionnel','disponible','recherche','algérie','algerie','service','gratuit','maintenant']);
    const en = score(['the','and','for','with','your','you','our','is','are','on','to','of','service','available','search','find','get','now','free','best']);
    const es = score(['el','la','los','las','de','para','con','su','es','en','servicio','disponible','buscar','gratis']);
    const de = score(['der','die','das','und','für','mit','sie','ist','sind','auf','zu','dienst','verfügbar','suche']);
    const best = Math.max(fr, en, es, de);
    if (best === 0 || fr === best) return fr > 0 ? 'fr' : 'en';
    if (en === best) return 'en';
    if (es === best) return 'es';
    return 'de';
  }

  private normalizeKeyword(p: string): string {
    const words = p.trim().split(/\s+/).slice(0, 6);
    return words.join(' ').toLowerCase();
  }

  private async fetchExcerpt(pageUrl: string): Promise<string> {
    try {
      await assertPublicUrl(pageUrl);
    } catch {
      return '';
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(pageUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 NeyroBot/1.0' },
      });
      const html = await res.text();
      const text = html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return text.slice(0, 1500);
    } catch {
      return '';
    } finally {
      clearTimeout(timer);
    }
  }

  /** Build a 1–4 word seed from the page title (brand stripped), else H1. */
  private seedFromTitle(input: PageKeywordInput): string {
    const stripBrand = (t: string) => t.split(/[|–—]/)[0].trim();
    let base = stripBrand(input.title || '');
    if (!base || base.length < 3) base = input.h1 ?? '';
    const words = base
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w && !STOP_WORDS.has(w) && w.length > 1);
    return words.slice(0, 4).join(' ') || base.toLowerCase().trim();
  }

  private localeFromLang(lang?: string | null): { hl: string; gl: string } {
    const l = (lang ?? 'en').toLowerCase();
    const hl = l.split('-')[0] || 'en';
    const glByLang: Record<string, string> = {
      en: 'us', fr: 'fr', ar: 'sa', es: 'es', de: 'de', it: 'it', pt: 'pt', nl: 'nl', pl: 'pl', tr: 'tr', he: 'il', fa: 'ir',
    };
    return { hl, gl: glByLang[hl] ?? hl.toUpperCase() };
  }

  private relevance(candidate: string, input: PageKeywordInput): number {
    const pageTokens = new Set(
      `${input.title} ${input.h1 ?? ''} ${input.metaDescription ?? ''}`
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2),
    );
    const candTokens = candidate.toLowerCase().split(/\s+/).filter(Boolean);
    const overlap = candTokens.filter((t) => pageTokens.has(t)).length;
    return candTokens.length ? overlap / candTokens.length : 0;
  }

  private specificity(candidate: string): number {
    const words = candidate.trim().split(/\s+/).length;
    if (words >= 2 && words <= 5) return 1;
    if (words === 1) return 0.3;
    return 0.6;
  }

  async suggestForPage(
    input: PageKeywordInput,
    maxRequests = 12,
  ): Promise<KeywordSuggestion> {
    const seed = this.seedFromTitle(input);
    const locale = this.localeFromLang(input.lang ?? this.detectLang(input));
    const collected = new Map<string, KeywordCandidate>();

    let requests = 0;
    const trySeed = async (q: string) => {
      if (requests >= maxRequests || !q) return;
      requests++;
      const res = await this.source.suggest(q, locale);
      for (const c of res) {
        if (!collected.has(c.keyword.toLowerCase())) collected.set(c.keyword.toLowerCase(), c);
      }
    };

    await trySeed(seed);
    for (const mod of MODIFIERS) {
      if (requests >= maxRequests) break;
      await trySeed(`${seed} ${mod}`);
      await this.delay(120);
    }

    const ranked = Array.from(collected.values())
      .map((c) => {
        const relevance = this.relevance(c.keyword, input);
        const specificity = this.specificity(c.keyword);
        const popularity = 1 - Math.min(1, c.position / 10);
        const score = relevance * 0.5 + specificity * 0.2 + popularity * 0.3;
        return { ...c, relevance, score };
      })
      .filter((c) => c.relevance > 0)
      .sort((a, b) => b.score - a.score);

    const primary = ranked[0]?.keyword ?? seed;
    const alternatives = ranked.slice(1, 4).map((c) => ({ keyword: c.keyword }));

    return {
      pageUrl: input.pageUrl,
      currentTitle: input.title,
      primary: { keyword: primary },
      alternatives,
      suggestedTitle: this.buildTitle(primary, input.title),
      suggestedMetaDescription: this.buildMeta(primary, input),
      source: 'autocomplete',
      generatedAt: new Date().toISOString(),
      basedOn: ranked.slice(0, 4).map(c => c.keyword),
    };
  }

  private buildTitle(keyword: string, currentTitle: string): string {
    const brand = currentTitle.split(/[|–—]/).slice(1).join(' ').trim();
    let title = keyword.charAt(0).toUpperCase() + keyword.slice(1);
    if (brand) title += ` | ${brand}`;
    return title.slice(0, 60);
  }

  private buildMeta(keyword: string, input: PageKeywordInput): string {
    const base = (input.metaDescription ?? '').trim();
    const sentence = base || `Learn about ${keyword} and find what you need.`;
    return sentence.slice(0, 155);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }
}