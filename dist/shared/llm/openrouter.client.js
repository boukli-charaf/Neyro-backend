"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "OpenRouterLlmClient", {
    enumerable: true,
    get: function() {
        return OpenRouterLlmClient;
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
const SYSTEM_PROMPT = `You are an SEO assistant. Choose exactly ONE specific long-tail keyword (2-6 words) for the given page that matches REAL search behavior shown in the evidence. It must fit the page topic. Prefer the phrase real people type or the question people ask over a generic term. Do NOT invent search volumes. The keyword MUST be copied verbatim from searchPhrases or questions — never shorten, complete, translate, or invent words (e.g. do not turn "algérie" into "alg"). Use ONLY the evidence provided. If currentTitleQuality is "excellent", keep the existing title as suggestedTitle (only tweak if the keyword is missing); same for suggestedMetaDescription when currentMetaQuality is "excellent". Output JSON only with keys: keyword, reason, basedOn (array of evidence phrases you used), suggestedTitle (<=60 chars, contains the keyword unless the current title is already excellent), suggestedMetaDescription (<=155 chars).`;
let OpenRouterLlmClient = class OpenRouterLlmClient {
    async chooseKeyword(evidence) {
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
            currentMetaQuality: evidence.metaQuality ?? 'unknown'
        });
        let lastErr;
        for(let attempt = 1; attempt <= 2; attempt++){
            try {
                const res = await this.call(apiKey, model, userMessage);
                return this.parse(res);
            } catch (err) {
                lastErr = err;
                this.logger.debug(`OpenRouter attempt ${attempt} failed: ${err.message}`);
            }
        }
        throw lastErr instanceof Error ? lastErr : new Error('OpenRouter failed');
    }
    async call(apiKey, model, userMessage) {
        const controller = new AbortController();
        const timer = setTimeout(()=>controller.abort(), 20_000);
        try {
            const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                signal: controller.signal,
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': process.env.OPENROUTER_REFERER ?? 'https://neyro.com',
                    'X-Title': process.env.OPENROUTER_TITLE ?? 'Neyro'
                },
                body: JSON.stringify({
                    model,
                    temperature: 0.2,
                    response_format: {
                        type: 'json_object'
                    },
                    messages: [
                        {
                            role: 'system',
                            content: SYSTEM_PROMPT
                        },
                        {
                            role: 'user',
                            content: userMessage
                        }
                    ]
                })
            });
            if (!res.ok) throw new Error(`OpenRouter HTTP ${res.status}`);
            const json = await res.json();
            return json.choices?.[0]?.message?.content ?? '';
        } finally{
            clearTimeout(timer);
        }
    }
    parse(raw) {
        const cleaned = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
        const obj = JSON.parse(cleaned);
        if (!obj.keyword || typeof obj.keyword !== 'string') {
            throw new Error('missing keyword');
        }
        return {
            keyword: obj.keyword,
            reason: obj.reason ?? '',
            basedOn: Array.isArray(obj.basedOn) ? obj.basedOn.filter((x)=>typeof x === 'string') : [],
            suggestedTitle: obj.suggestedTitle ?? '',
            suggestedMetaDescription: obj.suggestedMetaDescription ?? ''
        };
    }
    constructor(){
        this.logger = new _common.Logger(OpenRouterLlmClient.name);
    }
};
OpenRouterLlmClient = _ts_decorate([
    (0, _common.Injectable)()
], OpenRouterLlmClient);

//# sourceMappingURL=openrouter.client.js.map