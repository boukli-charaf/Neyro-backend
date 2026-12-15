"use strict";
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
    get ENHANCED_LLM_CLIENT () {
        return ENHANCED_LLM_CLIENT;
    },
    get EnhancedOpenRouterLlmClient () {
        return EnhancedOpenRouterLlmClient;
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
const PAGE_TYPE_FORMULAS = {
    homepage: `[Brand] + [what you do + for whom] (+ location)`,
    product: `[Product + key attribute/model] + [main benefit/spec] + [brand]`,
    service: `[Service + location] + [differentiator] + [brand]`,
    category: `[Category + qualifier] + [range/selection/price signal] + [brand]`,
    landing: `[Offer/problem solved] + [outcome] + [brand]`,
    article: `[Topic + angle] + [what the reader gets] + [brand]`,
    pricing: `Concise and literal: [Product/Service] Pricing + [brand]`,
    about: `Concise and literal: About [Brand]`,
    contact: `Concise and literal: Contact [Brand]`,
    docs: `Concise and literal: [Product] Documentation + [brand]`,
    other: `[Main topic] + [key detail] + [brand]`
};
const FEW_SHOT_EXAMPLES = `
EXAMPLE 1 (Homepage, Arabic, Algeria):
Page: ERP software for wholesale/distribution in Algeria
Brand: Buyini
Verified keywords: ["نظام ERP للجملة", "برنامج إدارة المخزون الجزائر", "ERP للتوزيع بالجملة", "أسعار ERP الجزائر"]
Output:
{
  "page_type": "homepage",
  "primary_keyword": "نظام ERP للجملة",
  "secondary_keywords": ["برنامج إدارة المخزون الجزائر", "ERP للتوزيع بالجملة", "أسعار ERP الجزائر"],
  "suggestions": [
    {
      "title": "نظام ERP للجملة والتوزيع في الجزائر: إدارة المشتريات والمبيعات والمخزون في أداة واحدة | مدونة ERP الجزائر – Buyini",
      "meta_description": "اكتشف نظام ERP الشامل للجملة والتوزيع في الجزائر. إدارة المشتريات والمبيعات والمخزون والفوترة في منصة واحدة. جرب مجاناً.",
      "keywords_used": ["نظام ERP للجملة", "التوزيع في الجزائر", "إدارة المخزون"],
      "intent": "commercial",
      "why": "Matches the verified long-tail 'نظام ERP للجملة' and includes location + key benefits from page content.",
      "char_count": 98,
      "variant": "long-tail"
    },
    {
      "title": "ERP للجملة والتوزيع | Buyini",
      "meta_description": "نظام ERP متكامل لإدارة الجملة والتوزيع في الجزائر. مشتريات، مبيعات، مخزون.",
      "keywords_used": ["ERP للجملة"],
      "intent": "commercial",
      "why": "Short punchy title with primary keyword and brand.",
      "char_count": 32,
      "variant": "short-punchy"
    },
    {
      "title": "أتمتة المخزون والمبيعات لل تجار الجملة في الجزائر | Buyini",
      "meta_description": "وفر الوقت وقلل الأخطاء مع ERP مصمم لتجار الجملة. إدارة آلية للمخزون والفوترة.",
      "keywords_used": ["أتمتة المخزون", "تجار الجملة"],
      "intent": "commercial",
      "why": "Benefit-led focusing on automation and target audience from page content.",
      "char_count": 56,
      "variant": "benefit-led"
    },
    {
      "title": "كم تكلفة نظام ERP للجملة في الجزائر؟ | Buyini",
      "meta_description": "تعرف على أسعار ERP للتوزيع بالجملة. خطط مرنة تناسب حجم عملك. اطلب عرض سعر.",
      "keywords_used": ["أسعار ERP الجزائر", "تكلفة ERP"],
      "intent": "transactional",
      "why": "Intent-led question format matching verified price-related searches.",
      "char_count": 48,
      "variant": "intent-led"
    },
    {
      "title": "ERP Wholesale Distribution Algeria: Manage Purchases, Sales & Inventory | Buyini",
      "meta_description": "Complete ERP for wholesale & distribution in Algeria. Automate purchasing, sales, inventory & billing.",
      "keywords_used": ["ERP wholesale distribution"],
      "intent": "commercial",
      "why": "English variant for bilingual audience, uses verified English keyword.",
      "char_count": 82,
      "variant": "alt-language"
    }
  ]
}

EXAMPLE 2 (Product page, French, France):
Page: Wireless noise-cancelling headphones model X300
Brand: AudioTech
Verified keywords: ["casque sans fil réduction bruit X300", "meilleur casque antibruit 2024", "casque bluetooth autonomie 30h", "prix casque X300"]
Output:
{
  "page_type": "product",
  "primary_keyword": "casque sans fil réduction bruit X300",
  "secondary_keywords": ["meilleur casque antibruit 2024", "casque bluetooth autonomie 30h", "prix casque X300"],
  "suggestions": [
    {
      "title": "Casque sans fil réduction bruit X300 : 30h autonomie, ANC hybride | AudioTech",
      "meta_description": "Découvrez le casque X300 : réduction de bruit active hybride, 30h d'autonomie, son Hi-Res. Livraison gratuite.",
      "keywords_used": ["casque sans fil réduction bruit X300", "ANC hybride", "30h autonomie"],
      "intent": "commercial",
      "why": "Product name + key specs from page + brand. Matches verified long-tail.",
      "char_count": 68,
      "variant": "long-tail"
    },
    {
      "title": "Casque X300 ANC : 30h batterie | AudioTech",
      "meta_description": "Casque sans fil X300 avec réduction de bruit active. Autonomies 30h. Achetez maintenant.",
      "keywords_used": ["casque X300 ANC"],
      "intent": "transactional",
      "why": "Short, punchy, product-focused with key spec.",
      "char_count": 42,
      "variant": "short-punchy"
    },
    {
      "title": "Profitez du silence total avec le casque X300 ANC | AudioTech",
      "meta_description": "Réduction de bruit leader du marché, confort toute la journée. Essayez le X300 sans risque.",
      "keywords_used": ["réduction de bruit", "casque X300"],
      "intent": "commercial",
      "why": "Benefit-led: silence, comfort, risk-free trial from page content.",
      "char_count": 54,
      "variant": "benefit-led"
    },
    {
      "title": "Casque X300 vs X200 : lequel choisir ? | AudioTech",
      "meta_description": "Comparez les modèles X300 et X200 : ANC, autonomie, prix. Guide d'achat complet.",
      "keywords_used": ["casque X300 vs X200"],
      "intent": "commercial",
      "why": "Intent-led comparison query from verified searches.",
      "char_count": 44,
      "variant": "intent-led"
    },
    {
      "title": "AudioTech X300 Wireless ANC Headphones: 30h Battery, Hi-Res Sound | AudioTech",
      "meta_description": "Premium wireless ANC headphones with 30h battery, hybrid ANC, Hi-Res audio. Free shipping.",
      "keywords_used": ["wireless ANC headphones", "30h battery"],
      "intent": "commercial",
      "why": "English variant for international buyers.",
      "char_count": 78,
      "variant": "alt-language"
    }
  ]
}

EXAMPLE 3 (Local service, English, US):
Page: HVAC repair services in Phoenix, AZ
Brand: CoolBreeze HVAC
Verified keywords: ["HVAC repair Phoenix", "AC repair near me Phoenix", "emergency HVAC Phoenix AZ", "HVAC maintenance cost Phoenix"]
Output:
{
  "page_type": "service",
  "primary_keyword": "HVAC repair Phoenix",
  "secondary_keywords": ["AC repair near me Phoenix", "emergency HVAC Phoenix AZ", "HVAC maintenance cost Phoenix"],
  "suggestions": [
    {
      "title": "HVAC Repair Phoenix AZ: 24/7 Emergency AC Service | CoolBreeze HVAC",
      "meta_description": "Fast, licensed HVAC repair in Phoenix. 24/7 emergency AC service, upfront pricing, 100% satisfaction guarantee. Call now.",
      "keywords_used": ["HVAC repair Phoenix", "24/7 emergency AC service"],
      "intent": "transactional",
      "why": "Service + location + differentiator (24/7) + brand. Matches top verified keyword.",
      "char_count": 64,
      "variant": "long-tail"
    },
    {
      "title": "Phoenix HVAC Repair – 24/7 Emergency | CoolBreeze",
      "meta_description": "Licensed HVAC techs in Phoenix. Emergency AC repair, same-day service. Free estimates.",
      "keywords_used": ["Phoenix HVAC Repair"],
      "intent": "transactional",
      "why": "Short, location-first, emergency-focused.",
      "char_count": 48,
      "variant": "short-punchy"
    },
    {
      "title": "Stay Cool with Expert HVAC Repair in Phoenix | CoolBreeze HVAC",
      "meta_description": "Don't suffer in the heat. Licensed, insured HVAC repair with transparent pricing. Book today.",
      "keywords_used": ["HVAC repair Phoenix", "expert HVAC repair"],
      "intent": "commercial",
      "why": "Benefit-led: stay cool, expert service, transparent pricing.",
      "char_count": 58,
      "variant": "benefit-led"
    },
    {
      "title": "How Much Does HVAC Repair Cost in Phoenix? | CoolBreeze HVAC",
      "meta_description": "See typical HVAC repair costs in Phoenix. Transparent pricing, no hidden fees. Get a free quote.",
      "keywords_used": ["HVAC maintenance cost Phoenix", "HVAC repair cost"],
      "intent": "commercial",
      "why": "Intent-led price question from verified searches.",
      "char_count": 50,
      "variant": "intent-led"
    },
    {
      "title": "Reparación de HVAC en Phoenix: Servicio 24/7 | CoolBreeze HVAC",
      "meta_description": "Servicio de reparación de aire acondicionado en Phoenix las 24 horas. Técnicos certificados. Llame ya.",
      "keywords_used": ["reparación HVAC Phoenix"],
      "intent": "transactional",
      "why": "Spanish variant for local Spanish-speaking population.",
      "char_count": 56,
      "variant": "alt-language"
    }
  }
}

ANTI-EXAMPLE (what NOT to do):
BAD: "Erp best software | مدونة ERP الجزائر Buyini"
- Mixed broken English inside Arabic page
- Generic head term, no specific topic/audience/benefit
- Ignores what page actually says
- Doesn't match real user searches
- Looks invented, not derived from page

GOOD: "نظام ERP للجملة والتوزيع في الجزائر: إدارة المشتريات والمبيعات والمخزون في أداة واحدة | مدونة ERP الجزائر – Buyini"
- Pure Arabic, natural phrasing
- Specific: ERP for wholesale/distribution IN Algeria
- Concrete benefits: purchases, sales, inventory in one tool
- Matches verified long-tail "نظام ERP للجملة"
- Brand at end with proper separator
`;
function buildSystemPrompt(language) {
    return `You are an expert SEO copywriter writing in ${language}. Generate 5 title + meta description suggestions for a specific page type using ONLY verified keywords and page content.

RULES:
1. Output language = ${language}. Use natural native phrasing. Keep loanwords/technical terms in Latin script ONLY where native speakers actually write them. NEVER mix random English into non-${language} titles. Handle RTL punctuation/separators correctly for RTL languages.

2. Page type formula: ${PAGE_TYPE_FORMULAS['homepage']} (will be replaced per page type)

3. Title constraints:
   - Primary keyword in first ~30 characters
   - 2-3 concrete topics from page content
   - Brand at end (when provided) with proper separator (| or – or :)
   - Aim ≤ 60 visible chars, hard max ~70
   - Longer descriptive titles allowed but will be flagged "may truncate"
   - NO keyword stuffing, repeated words, ALL CAPS, clickbait, unsupported superlatives ("best", "top", "#1")

4. Meta description: ≤ 155 chars, keyword + call-to-action suited to page type

5. MUST USE ONLY verified keywords provided. If a keyword is not in the provided list or the page content, DO NOT USE IT.

6. 5 suggestions MUST differ:
   (a) long-tail descriptive
   (b) short and punchy
   (c) benefit-led
   (d) intent-led (question, price, comparison, or local - whichever fits page type)
   (e) alternate-language variant if site is bilingual, else another distinct angle

7. Output strict JSON matching the schema exactly.

${FEW_SHOT_EXAMPLES}`;
}
let EnhancedOpenRouterLlmClient = class EnhancedOpenRouterLlmClient {
    async chooseKeyword(evidence) {
        throw new Error('Use generateEnhancedSuggestions instead');
    }
    async generateEnhancedSuggestions(input) {
        const apiKey = process.env.OPENROUTER_API_KEY;
        if (!apiKey) throw new Error('OPENROUTER_API_KEY not configured');
        const model = process.env.OPENROUTER_MODEL ?? 'openai/gpt-4o-mini';
        const formula = PAGE_TYPE_FORMULAS[input.pageType] ?? PAGE_TYPE_FORMULAS.other;
        const systemPrompt = buildSystemPrompt(input.language).replace('Page type formula: [Brand] + [what you do + for whom] (+ location)', `Page type formula: ${formula}`);
        const userMessage = JSON.stringify({
            pageType: input.pageType,
            pageData: input.pageData,
            entities: input.entities,
            language: input.language,
            country: input.country,
            verifiedKeywords: input.verifiedKeywords.map((k)=>k.keyword),
            keywordDetails: input.verifiedKeywords,
            brand: input.userOverrideBrand ?? input.entities.brand
        });
        let lastErr;
        for(let attempt = 1; attempt <= 2; attempt++){
            try {
                const res = await this.call(apiKey, model, systemPrompt, userMessage);
                return this.parseEnhanced(res);
            } catch (err) {
                lastErr = err;
                this.logger.debug(`OpenRouter attempt ${attempt} failed: ${err.message}`);
            }
        }
        throw lastErr instanceof Error ? lastErr : new Error('OpenRouter failed');
    }
    async call(apiKey, model, systemPrompt, userMessage) {
        const controller = new AbortController();
        const timer = setTimeout(()=>controller.abort(), 30_000);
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
                    temperature: 0.3,
                    response_format: {
                        type: 'json_object'
                    },
                    messages: [
                        {
                            role: 'system',
                            content: systemPrompt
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
    parseEnhanced(raw) {
        const cleaned = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
        const obj = JSON.parse(cleaned);
        if (!obj.page_type || !obj.primary_keyword || !Array.isArray(obj.suggestions) || obj.suggestions.length !== 5) {
            throw new Error('Invalid enhanced output structure');
        }
        return {
            page_type: obj.page_type,
            primary_keyword: obj.primary_keyword,
            secondary_keywords: Array.isArray(obj.secondary_keywords) ? obj.secondary_keywords : [],
            suggestions: obj.suggestions.map((s, i)=>({
                    title: s.title ?? '',
                    meta_description: s.meta_description ?? '',
                    keywords_used: Array.isArray(s.keywords_used) ? s.keywords_used : [],
                    intent: s.intent ?? 'informational',
                    why: s.why ?? '',
                    char_count: typeof s.char_count === 'number' ? s.char_count : s.title?.length ?? 0,
                    variant: s.variant ?? [
                        'long-tail',
                        'short-punchy',
                        'benefit-led',
                        'intent-led',
                        'alt-language'
                    ][i]
                }))
        };
    }
    constructor(){
        this.logger = new _common.Logger(EnhancedOpenRouterLlmClient.name);
    }
};
EnhancedOpenRouterLlmClient = _ts_decorate([
    (0, _common.Injectable)()
], EnhancedOpenRouterLlmClient);
const ENHANCED_LLM_CLIENT = Symbol('ENHANCED_LLM_CLIENT');

//# sourceMappingURL=enhanced-openrouter.client.js.map