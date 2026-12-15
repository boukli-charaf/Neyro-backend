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
    get EnhancedKeywordSuggestionService () {
        return EnhancedKeywordSuggestionService;
    },
    get GoogleAutocompleteSource () {
        return GoogleAutocompleteSource;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _enhancedopenrouterclient = require("../../../shared/llm/enhanced-openrouter.client");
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
function _ts_metadata(metadataKey, metadataValue) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") {
        return Reflect.metadata(metadataKey, metadataValue);
    }
}
function _ts_param(paramIndex, decorator) {
    return function(target, key) {
        decorator(target, key, paramIndex);
    };
}
const STOP_WORDS = new Set([
    'the',
    'a',
    'an',
    'and',
    'or',
    'of',
    'to',
    'in',
    'on',
    'for',
    'with',
    'your',
    'you',
    'our',
    'we',
    'is',
    'are',
    'be',
    'this',
    'that',
    'from',
    'by',
    'at',
    'as',
    'it',
    'its',
    'page',
    'home',
    'welcome',
    'le',
    'la',
    'les',
    'un',
    'une',
    'des',
    'du',
    'de',
    'et',
    'ou',
    'à',
    'au',
    'aux',
    'pour',
    'avec',
    'votre',
    'vous',
    'notre',
    'nous',
    'est',
    'sont',
    'ce',
    'cet',
    'cette',
    'ces',
    'el',
    'la',
    'los',
    'las',
    'un',
    'una',
    'unos',
    'unas',
    'del',
    'de',
    'y',
    'o',
    'a',
    'en',
    'para',
    'con',
    'su',
    'sus',
    'nuestro',
    'nosotros',
    'es',
    'son',
    'este',
    'esta',
    'estos',
    'estas',
    'der',
    'die',
    'das',
    'ein',
    'eine',
    'und',
    'oder',
    'für',
    'mit',
    'ihr',
    'sie',
    'unser',
    'wir',
    'ist',
    'sind',
    'dieser',
    'diese',
    'dieses'
]);
const PAGE_TYPE_MODIFIERS = {
    homepage: [
        'software',
        'platform',
        'solution',
        'tool',
        'service',
        'company',
        'pricing',
        'features',
        'reviews',
        'vs',
        'alternatives'
    ],
    product: [
        'buy',
        'price',
        'review',
        'vs',
        'specs',
        'features',
        'best',
        'cheap',
        'discount',
        'where to buy'
    ],
    service: [
        'near me',
        'cost',
        'price',
        'quote',
        'hire',
        'best',
        'reviews',
        'emergency',
        '24/7',
        'licensed'
    ],
    category: [
        'best',
        'top',
        'compare',
        'buying guide',
        'cheap',
        'premium',
        'for beginners',
        'professional',
        'sale',
        'discount'
    ],
    landing: [
        'signup',
        'trial',
        'demo',
        'pricing',
        'features',
        'benefits',
        'case study',
        'testimonial',
        'free',
        'download'
    ],
    article: [
        'guide',
        'how to',
        'tutorial',
        'tips',
        'best practices',
        'examples',
        'vs',
        'alternatives',
        'checklist',
        'template'
    ],
    pricing: [
        'cost',
        'price',
        'plans',
        'tiers',
        'free trial',
        'discount',
        'enterprise',
        'vs',
        'calculator',
        'billing'
    ],
    about: [
        'team',
        'mission',
        'history',
        'values',
        'careers',
        'leadership',
        'investors',
        'press',
        'contact',
        'location'
    ],
    contact: [
        'phone',
        'email',
        'address',
        'support',
        'help',
        'hours',
        'location',
        'directions',
        'form',
        'chat'
    ],
    docs: [
        'api',
        'reference',
        'guide',
        'tutorial',
        'sdk',
        'integration',
        'webhook',
        'authentication',
        'examples',
        'changelog'
    ],
    other: [
        'guide',
        'how to',
        'best',
        'review',
        'price',
        'vs',
        'features',
        'benefits',
        'alternatives',
        'comparison'
    ]
};
const SUGGEST_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RTL_LANGUAGES = new Set([
    'ar',
    'he',
    'fa',
    'ur'
]);
let GoogleAutocompleteSource = class GoogleAutocompleteSource {
    async suggest(seed, locale) {
        const key = `${seed.toLowerCase()}|${locale.hl}|${locale.gl}`;
        const cached = this.cache.get(key);
        if (cached && Date.now() - cached.ts < SUGGEST_CACHE_TTL_MS) {
            return cached.candidates;
        }
        const controller = new AbortController();
        const timer = setTimeout(()=>controller.abort(), 5000);
        try {
            const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=${encodeURIComponent(locale.hl)}&gl=${encodeURIComponent(locale.gl)}&q=${encodeURIComponent(seed)}`;
            const res = await fetch(url, {
                signal: controller.signal
            });
            if (!res.ok) return [];
            const json = await res.json();
            const list = Array.isArray(json?.[1]) ? json[1] : [];
            const candidates = list.map((keyword, i)=>({
                    keyword,
                    position: i,
                    source: 'autocomplete'
                })).filter((c)=>c.keyword.trim().length > 0);
            this.cache.set(key, {
                candidates,
                ts: Date.now()
            });
            return candidates;
        } catch (err) {
            this.logger.debug(`Autocomplete failed for "${seed}": ${err.message}`);
            return [];
        } finally{
            clearTimeout(timer);
        }
    }
    async suggestSerp(seed, locale) {
        const apiKey = process.env.DATAFORSEO_API_KEY ?? process.env.SERPAPI_KEY;
        if (!apiKey) return [];
        try {
            if (process.env.DATAFORSEO_API_KEY) {
                return this.dataForSeoSuggest(seed, locale);
            }
            return this.serpApiSuggest(seed, locale);
        } catch (err) {
            this.logger.debug(`SERP suggest failed for "${seed}": ${err.message}`);
            return [];
        }
    }
    async dataForSeoSuggest(seed, locale) {
        const credentials = Buffer.from(process.env.DATAFORSEO_API_KEY).toString('base64');
        const res = await fetch('https://api.dataforseo.com/v3/keywords_data/google/related_keywords/live', {
            method: 'POST',
            headers: {
                Authorization: `Basic ${credentials}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify([
                {
                    keyword: seed,
                    location_code: this.glToLocationCode(locale.gl),
                    language_code: locale.hl
                }
            ])
        });
        if (!res.ok) return [];
        const json = await res.json();
        const tasks = json.tasks ?? [];
        const result = tasks[0]?.result ?? [];
        return result.map((r, i)=>({
                keyword: r.keyword,
                position: i,
                source: 'serp',
                volume: r.search_volume,
                intent: this.inferIntent(r.keyword)
            }));
    }
    async serpApiSuggest(seed, locale) {
        const res = await fetch(`https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(seed)}&hl=${locale.hl}&gl=${locale.gl}&api_key=${process.env.SERPAPI_KEY}`);
        if (!res.ok) return [];
        const json = await res.json();
        const related = json.related_searches ?? [];
        return related.map((r, i)=>({
                keyword: r.query,
                position: i,
                source: 'serp',
                intent: this.inferIntent(r.query)
            }));
    }
    glToLocationCode(gl) {
        const codes = {
            us: 2840,
            gb: 2826,
            de: 2276,
            fr: 2250,
            es: 2724,
            it: 2380,
            nl: 2528,
            pl: 2616,
            ar: 2012,
            dk: 2208,
            se: 2752,
            no: 2578,
            fi: 2246,
            ch: 2756,
            at: 2040,
            be: 2056,
            ie: 2372,
            pt: 2620,
            cz: 2203,
            hu: 2348,
            ro: 2642,
            gr: 2300,
            il: 2376,
            sa: 2682,
            ae: 2784,
            qa: 2634,
            kw: 2414,
            bh: 2048,
            om: 2512,
            jo: 2400,
            lb: 2422,
            eg: 2818,
            ma: 2504,
            tn: 2788,
            dz: 2012
        };
        return codes[gl.toLowerCase()] ?? 2840;
    }
    inferIntent(keyword) {
        const k = keyword.toLowerCase();
        if (/\b(buy|purchase|order|price|cost|quote|hire|signup|trial|demo|download)\b/.test(k)) return 'transactional';
        if (/\b(best|top|compare|vs|review|rating|alternative|guide|how to|tutorial)\b/.test(k)) return 'commercial';
        if (/\b(what|why|how|when|where|who|define|meaning|example|template)\b/.test(k)) return 'informational';
        return 'navigational';
    }
    constructor(){
        this.logger = new _common.Logger(GoogleAutocompleteSource.name);
        this.cache = new Map();
    }
};
GoogleAutocompleteSource = _ts_decorate([
    (0, _common.Injectable)()
], GoogleAutocompleteSource);
let EnhancedKeywordSuggestionService = class EnhancedKeywordSuggestionService {
    async suggestEnhanced(websiteId, input, userId, dailyCap = 20) {
        const now = Date.now();
        const last = this.cooldown.get(input.pageUrl) ?? 0;
        const cooldownMs = process.env.NODE_ENV === 'production' ? 5 * 60_000 : 10_000;
        if (now - last < cooldownMs) return {
            status: 'cooldown'
        };
        this.cooldown.set(input.pageUrl, now);
        const day = new Date().toISOString().slice(0, 10);
        const rec = this.dailyCount.get(userId);
        const count = rec && rec.day === day ? rec.count : 0;
        if (count >= dailyCap) return {
            status: 'quota'
        };
        this.dailyCount.set(userId, {
            day,
            count: count + 1
        });
        const pageType = await this.detectPageType(input);
        const finalPageType = input.userOverridePageType ?? pageType.type;
        const entities = this.extractEntities(input, finalPageType);
        const brand = input.userOverrideBrand ?? entities.brand;
        const lang = input.userOverrideLang ?? input.lang ?? 'en';
        const country = input.userOverrideCountry ?? input.country ?? 'us';
        const verifiedKeywords = await this.buildVerifiedKeywords(input, finalPageType, entities, {
            hl: lang,
            gl: country
        });
        if (verifiedKeywords.length === 0) {
            return {
                status: 'no_data'
            };
        }
        let llmResult = null;
        let validationErrors = [];
        let attempts = 0;
        const maxAttempts = 2;
        while(attempts < maxAttempts && !llmResult){
            attempts++;
            try {
                const llmInput = {
                    pageType: finalPageType,
                    pageData: {
                        title: input.title,
                        h1: input.h1 ?? '',
                        metaDescription: input.metaDescription ?? '',
                        bodyExcerpt: input.bodyExcerpt,
                        schemaType: input.schemaType,
                        ogType: input.ogType,
                        slug: new URL(input.pageUrl).pathname
                    },
                    entities,
                    language: lang,
                    country: country,
                    verifiedKeywords,
                    userOverrideBrand: brand ?? undefined
                };
                const rawResult = await this.llm.generateEnhancedSuggestions(llmInput);
                const convertedResult = this.convertLlmOutput(rawResult);
                const validation = this.validateOutput(convertedResult, input, verifiedKeywords, brand, lang);
                if (validation.valid) {
                    llmResult = convertedResult;
                } else {
                    validationErrors = validation.errors;
                    this.logger.debug(`Validation failed (attempt ${attempts}): ${validationErrors.join('; ')}`);
                }
            } catch (err) {
                this.logger.debug(`LLM attempt ${attempts} failed: ${err.message}`);
            }
        }
        if (!llmResult) {
            llmResult = this.generateFallback(input, finalPageType, entities, verifiedKeywords, brand, lang, country);
            return {
                status: 'ok',
                result: llmResult,
                source: 'fallback'
            };
        }
        try {
            await this.prisma.seoExternalData.create({
                data: {
                    websiteId,
                    sourceType: 'ENHANCED_KEYWORD_SUGGESTION',
                    source: 'openrouter',
                    pageUrl: input.pageUrl,
                    query: llmResult.primaryKeyword,
                    normalizedData: {
                        ...llmResult,
                        pageType: finalPageType,
                        entities,
                        verifiedKeywords: verifiedKeywords.map((k)=>k.keyword),
                        validationErrors,
                        attempts
                    },
                    retrievedAt: new Date()
                }
            });
        } catch (err) {
            this.logger.debug(`save suggestion failed: ${err.message}`);
        }
        return {
            status: 'ok',
            result: llmResult,
            source: 'openrouter'
        };
    }
    async detectPageType(input) {
        const signals = [];
        let scores = {
            homepage: 0,
            product: 0,
            service: 0,
            category: 0,
            landing: 0,
            pricing: 0,
            about: 0,
            contact: 0,
            docs: 0,
            article: 0,
            other: 0
        };
        const url = input.pageUrl.toLowerCase();
        const pathname = new URL(input.pageUrl).pathname.toLowerCase();
        const title = (input.title ?? '').toLowerCase();
        const h1 = (input.h1 ?? '').toLowerCase();
        const desc = (input.metaDescription ?? '').toLowerCase();
        const body = (input.bodyExcerpt ?? '').toLowerCase();
        if (pathname === '/' || pathname === '') {
            scores.homepage += 10;
            signals.push('url:root');
        }
        if (/\/(product|item|p)\//.test(pathname)) {
            scores.product += 8;
            signals.push('url:product');
        }
        if (/\/(service|services)\//.test(pathname)) {
            scores.service += 8;
            signals.push('url:service');
        }
        if (/\/(category|cat|c|collection|shop)\//.test(pathname)) {
            scores.category += 8;
            signals.push('url:category');
        }
        if (/\/(landing|lp|offer|promo)\//.test(pathname)) {
            scores.landing += 8;
            signals.push('url:landing');
        }
        if (/\/pricing\//.test(pathname) || /pricing|plans|tiers/.test(title)) {
            scores.pricing += 10;
            signals.push('url/title:pricing');
        }
        if (/\/about\//.test(pathname) || /about us|about me|our story/.test(title)) {
            scores.about += 10;
            signals.push('url/title:about');
        }
        if (/\/contact\//.test(pathname) || /contact|get in touch/.test(title)) {
            scores.contact += 10;
            signals.push('url/title:contact');
        }
        if (/\/docs\//.test(pathname) || /documentation|api reference|developer/.test(title)) {
            scores.docs += 10;
            signals.push('url/title:docs');
        }
        if (/\/blog\//.test(pathname) || /article|post|guide|how to|tutorial/.test(title)) {
            scores.article += 8;
            signals.push('url/title:article');
        }
        if (input.schemaType) {
            const schema = input.schemaType.toLowerCase();
            if (schema.includes('product')) {
                scores.product += 6;
                signals.push('schema:product');
            }
            if (schema.includes('service')) {
                scores.service += 6;
                signals.push('schema:service');
            }
            if (schema.includes('landingpage')) {
                scores.landing += 6;
                signals.push('schema:landing');
            }
            if (schema.includes('article') || schema.includes('blogposting')) {
                scores.article += 6;
                signals.push('schema:article');
            }
            if (schema.includes('faqpage')) {
                scores.article += 3;
                signals.push('schema:faq');
            }
        }
        if (input.ogType) {
            const og = input.ogType.toLowerCase();
            if (og.includes('product')) {
                scores.product += 4;
                signals.push('og:product');
            }
            if (og.includes('article')) {
                scores.article += 4;
                signals.push('og:article');
            }
            if (og.includes('website')) {
                scores.homepage += 2;
                signals.push('og:website');
            }
        }
        const contentText = `${title} ${h1} ${desc} ${body}`;
        if (/\b(buy|purchase|add to cart|price|sku|model)\b/.test(contentText)) {
            scores.product += 4;
            signals.push('content:product');
        }
        if (/\b(service|consulting|agency|hire us|quote|estimate)\b/.test(contentText)) {
            scores.service += 4;
            signals.push('content:service');
        }
        if (/\b(category|collection|browse|filter|sort|products)\b/.test(contentText)) {
            scores.category += 4;
            signals.push('content:category');
        }
        if (/\b(sign up|free trial|demo|download|get started)\b/.test(contentText)) {
            scores.landing += 4;
            signals.push('content:landing');
        }
        if (/\b(pricing|plan|tier|per month|per year|subscription)\b/.test(contentText)) {
            scores.pricing += 4;
            signals.push('content:pricing');
        }
        if (/\b(about|mission|vision|team|history|founded)\b/.test(contentText)) {
            scores.about += 4;
            signals.push('content:about');
        }
        if (/\b(contact|email|phone|address|reach us|get in touch)\b/.test(contentText)) {
            scores.contact += 4;
            signals.push('content:contact');
        }
        if (/\b(api|sdk|reference|endpoint|authentication|webhook)\b/.test(contentText)) {
            scores.docs += 4;
            signals.push('content:docs');
        }
        if (/\b(guide|how to|tutorial|step by step|learn|example)\b/.test(contentText)) {
            scores.article += 4;
            signals.push('content:article');
        }
        const maxType = Object.entries(scores).sort((a, b)=>b[1] - a[1])[0];
        const type = maxType[0];
        const confidence = Math.min(1, maxType[1] / 20);
        return {
            type,
            confidence,
            signals
        };
    }
    extractEntities(input, pageType) {
        const text = `${input.title} ${input.h1 ?? ''} ${input.metaDescription ?? ''} ${input.bodyExcerpt}`.toLowerCase();
        let brand = null;
        const titleParts = input.title.split(/[|–—]/);
        if (titleParts.length > 1) {
            brand = titleParts.slice(1).join(' ').trim();
        } else if (input.ogType) {
            const ogSite = input.bodyExcerpt.match(/og:site_name["']?\s*:\s*["']([^"']+)["']/i);
            if (ogSite) brand = ogSite[1];
        }
        if (!brand) {
            const hostname = new URL(input.pageUrl).hostname.replace(/^www\./, '');
            brand = hostname.split('.')[0];
        }
        let productOrService = null;
        if (pageType === 'product' || pageType === 'service') {
            const h1 = input.h1 ?? input.title;
            const stripped = h1.split(/[|–—]/)[0].trim();
            productOrService = stripped.slice(0, 80);
        }
        let industry = null;
        const industryKeywords = [
            'software',
            'saas',
            'ecommerce',
            'retail',
            'healthcare',
            'finance',
            'education',
            'manufacturing',
            'construction',
            'real estate',
            'automotive',
            'hospitality',
            'legal',
            'marketing',
            'hr',
            'logistics'
        ];
        for (const ind of industryKeywords){
            if (text.includes(ind)) {
                industry = ind;
                break;
            }
        }
        let location = null;
        const locationPattern = /\b(in|at|near|for)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\b/g;
        const matches = [
            ...text.matchAll(locationPattern)
        ];
        if (matches.length > 0) {
            location = matches[0][2];
        }
        const features = [];
        const featureKeywords = [
            'automation',
            'analytics',
            'dashboard',
            'integration',
            'api',
            'mobile',
            'cloud',
            'ai',
            'machine learning',
            'reporting',
            'workflow',
            'collaboration',
            'security',
            'compliance',
            'backup',
            'sync'
        ];
        for (const feat of featureKeywords){
            if (text.includes(feat)) features.push(feat);
        }
        let audience = null;
        const audienceKeywords = [
            'enterprise',
            'small business',
            'startup',
            'freelancer',
            'developer',
            'marketer',
            'agency',
            'student',
            'beginner',
            'professional'
        ];
        for (const aud of audienceKeywords){
            if (text.includes(aud)) {
                audience = aud;
                break;
            }
        }
        let priceSignal = null;
        if (/\b(free|freemium|trial|demo)\b/.test(text)) priceSignal = 'free';
        else if (/\b(cheap|affordable|budget|low cost)\b/.test(text)) priceSignal = 'budget';
        else if (/\b(premium|enterprise|professional|advanced)\b/.test(text)) priceSignal = 'premium';
        return {
            brand,
            productOrService,
            industry,
            location,
            features,
            audience,
            priceSignal
        };
    }
    async buildVerifiedKeywords(input, pageType, entities, locale) {
        const seeds = this.generateSeeds(input, pageType, entities);
        const allCandidates = new Map();
        for (const seed of seeds){
            const auto = await this.source.suggest(seed, locale);
            for (const c of auto){
                const key = c.keyword.toLowerCase();
                if (!allCandidates.has(key)) allCandidates.set(key, c);
            }
            await this.delay(100);
        }
        if (this.source.suggestSerp) {
            for (const seed of seeds.slice(0, 3)){
                const serp = await this.source.suggestSerp(seed, locale);
                for (const c of serp){
                    const key = c.keyword.toLowerCase();
                    const existing = allCandidates.get(key);
                    if (!existing || c.source === 'serp') {
                        allCandidates.set(key, c);
                    }
                }
                await this.delay(150);
            }
        }
        const questionSeeds = [
            'how',
            'what',
            'why',
            'can',
            'is',
            'does',
            'best',
            'vs',
            'where',
            'when'
        ];
        const pageTopic = entities.productOrService ?? entities.industry ?? seeds[0] ?? '';
        for (const q of questionSeeds){
            const seed = `${q} ${pageTopic}`;
            const auto = await this.source.suggest(seed, locale);
            for (const c of auto){
                if (/\?/.test(c.keyword) || /^(how|what|why|can|is|does|best|vs|where|when)\b/i.test(c.keyword)) {
                    const key = c.keyword.toLowerCase();
                    if (!allCandidates.has(key)) {
                        allCandidates.set(key, {
                            ...c,
                            source: 'question'
                        });
                    }
                }
            }
            await this.delay(80);
        }
        const verified = [];
        const pageTokens = new Set(this.tokenize(`${input.title} ${input.h1 ?? ''} ${input.metaDescription ?? ''} ${input.bodyExcerpt}`));
        for (const [, candidate] of allCandidates){
            const kw = candidate.keyword;
            const kwTokens = this.tokenize(kw);
            const overlap = kwTokens.filter((t)=>pageTokens.has(t)).length;
            const relevance = kwTokens.length ? overlap / kwTokens.length : 0;
            if (relevance < 0.15 && candidate.source !== 'serp') continue;
            const isGeo = !!entities.location && kw.toLowerCase().includes(entities.location.toLowerCase());
            const pageTypeRel = this.pageTypeRelevance(kw, pageType);
            verified.push({
                keyword: kw,
                appearsInAutocomplete: candidate.source === 'autocomplete' || candidate.source === 'question',
                appearsInSerp: candidate.source === 'serp',
                searchVolume: candidate.volume,
                intent: candidate.intent ?? this.inferIntent(kw),
                isGeoSpecific: isGeo,
                pageTypeRelevance: pageTypeRel
            });
        }
        verified.sort((a, b)=>{
            const aScore = (a.appearsInAutocomplete ? 3 : 0) + (a.appearsInSerp ? 2 : 0) + (a.searchVolume ? 1 : 0) + a.pageTypeRelevance * 2 + (a.isGeoSpecific ? 1 : 0);
            const bScore = (b.appearsInAutocomplete ? 3 : 0) + (b.appearsInSerp ? 2 : 0) + (b.searchVolume ? 1 : 0) + b.pageTypeRelevance * 2 + (b.isGeoSpecific ? 1 : 0);
            return bScore - aScore;
        });
        return verified.slice(0, 20);
    }
    generateSeeds(input, pageType, entities) {
        const seeds = [];
        const baseTopic = entities.productOrService ?? entities.industry ?? this.extractMainTopic(input);
        seeds.push(baseTopic);
        if (entities.location) {
            seeds.push(`${baseTopic} ${entities.location}`);
            seeds.push(`${baseTopic} near ${entities.location.toLowerCase()}`);
        }
        const modifiers = PAGE_TYPE_MODIFIERS[pageType] ?? PAGE_TYPE_MODIFIERS.other;
        for (const mod of modifiers.slice(0, 6)){
            seeds.push(`${baseTopic} ${mod}`);
        }
        if (entities.features.length > 0) {
            for (const feat of entities.features.slice(0, 3)){
                seeds.push(`${baseTopic} ${feat}`);
            }
        }
        if (entities.audience) {
            seeds.push(`${baseTopic} for ${entities.audience}`);
            seeds.push(`${entities.audience} ${baseTopic}`);
        }
        if (entities.priceSignal) {
            seeds.push(`${baseTopic} ${entities.priceSignal}`);
            seeds.push(`${baseTopic} price`);
            seeds.push(`${baseTopic} cost`);
        }
        const slug = new URL(input.pageUrl).pathname.split('/').filter(Boolean).pop() ?? '';
        if (slug && slug.length > 2) {
            seeds.push(slug.replace(/-/g, ' '));
        }
        return [
            ...new Set(seeds.map((s)=>s.trim().toLowerCase()).filter((s)=>s.length > 1))
        ];
    }
    extractMainTopic(input) {
        const title = input.title.split(/[|–—]/)[0].trim();
        const words = title.toLowerCase().replace(/[^a-z0-9\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g, ' ').split(/\s+/).filter((w)=>w && !STOP_WORDS.has(w) && w.length > 1);
        return words.slice(0, 4).join(' ') || title.toLowerCase().trim();
    }
    tokenize(text) {
        return text.toLowerCase().replace(/[^a-z0-9\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g, ' ').split(/\s+/).filter((w)=>w && !STOP_WORDS.has(w) && w.length > 1);
    }
    inferIntent(keyword) {
        const k = keyword.toLowerCase();
        if (/\b(buy|purchase|order|price|cost|quote|hire|signup|trial|demo|download)\b/.test(k)) return 'transactional';
        if (/\b(best|top|compare|vs|review|rating|alternative|guide|how to|tutorial)\b/.test(k)) return 'commercial';
        if (/\b(what|why|how|when|where|who|define|meaning|example|template)\b/.test(k)) return 'informational';
        return 'navigational';
    }
    pageTypeRelevance(keyword, pageType) {
        const k = keyword.toLowerCase();
        const mod = PAGE_TYPE_MODIFIERS[pageType] ?? [];
        let score = 0;
        for (const m of mod){
            if (k.includes(m)) score += 0.2;
        }
        return Math.min(1, score);
    }
    validateOutput(output, input, verifiedKeywords, brand, lang) {
        const errors = [];
        const verifiedSet = new Set(verifiedKeywords.map((k)=>k.keyword.toLowerCase()));
        const pageText = `${input.title} ${input.h1 ?? ''} ${input.metaDescription ?? ''} ${input.bodyExcerpt}`.toLowerCase();
        const isRtl = RTL_LANGUAGES.has(lang.split('-')[0]);
        if (output.suggestions.length !== 5) {
            errors.push('Must have exactly 5 suggestions');
        }
        const variants = new Set(output.suggestions.map((s)=>s.variant));
        const requiredVariants = [
            'long-tail',
            'short-punchy',
            'benefit-led',
            'intent-led',
            'alt-language'
        ];
        for (const req of requiredVariants){
            if (!variants.has(req)) {
                errors.push(`Missing required variant: ${req}`);
            }
        }
        for(let i = 0; i < output.suggestions.length; i++){
            const s = output.suggestions[i];
            const title = s.title;
            const kwUsed = s.keywordsUsed.map((k)=>k.toLowerCase());
            if (s.charCount !== title.length) {
                errors.push(`Suggestion ${i}: charCount mismatch`);
            }
            if (title.length > 70) {
                errors.push(`Suggestion ${i}: title too long (${title.length} chars)`);
            }
            const hasVerifiedKw = kwUsed.some((k)=>verifiedSet.has(k));
            if (!hasVerifiedKw && kwUsed.length > 0) {
                errors.push(`Suggestion ${i}: uses non-verified keyword(s): ${kwUsed.join(', ')}`);
            }
            if (brand && !title.includes(brand)) {
                errors.push(`Suggestion ${i}: missing brand "${brand}"`);
            }
            if (isRtl && /[a-zA-Z]/.test(title) && !/[\u0600-\u06FF]/.test(title)) {
                errors.push(`Suggestion ${i}: RTL language but no Arabic script detected`);
            }
            const hasInventedClaim = this.detectInventedClaims(title, pageText);
            if (hasInventedClaim) {
                errors.push(`Suggestion ${i}: appears to contain claims not in page content`);
            }
            if (s.metaDescription.length > 155) {
                errors.push(`Suggestion ${i}: meta description too long (${s.metaDescription.length} chars)`);
            }
            const truncationPoint = title.length > 60 ? 60 : undefined;
            if (truncationPoint !== undefined && !output.suggestions[i].truncationPoint) {
                output.suggestions[i].truncationPoint = truncationPoint;
            }
        }
        const titles = output.suggestions.map((s)=>s.title.toLowerCase().trim());
        for(let i = 0; i < titles.length; i++){
            for(let j = i + 1; j < titles.length; j++){
                const similarity = this.stringSimilarity(titles[i], titles[j]);
                if (similarity > 0.8) {
                    errors.push(`Suggestions ${i} and ${j} are too similar (${Math.round(similarity * 100)}%)`);
                }
            }
        }
        return {
            valid: errors.length === 0,
            errors
        };
    }
    convertLlmOutput(llmOutput) {
        return {
            pageType: llmOutput.page_type,
            primaryKeyword: llmOutput.primary_keyword,
            secondaryKeywords: llmOutput.secondary_keywords,
            suggestions: llmOutput.suggestions.map((s)=>({
                    title: s.title,
                    metaDescription: s.meta_description,
                    keywordsUsed: s.keywords_used,
                    intent: s.intent,
                    why: s.why,
                    charCount: s.char_count,
                    variant: s.variant,
                    truncationPoint: s.char_count > 60 ? 60 : undefined
                })),
            entities: {
                brand: null,
                productOrService: null,
                industry: null,
                location: null,
                features: [],
                audience: null,
                priceSignal: null
            },
            verifiedKeywords: [],
            language: '',
            country: '',
            brand: null,
            generatedAt: new Date().toISOString()
        };
    }
    detectInventedClaims(title, pageText) {
        const claimPatterns = [
            /\b(best|top|#1|number one|leading|premier|ultimate)\b/i,
            /\b(\d+%|\d+ percent|guaranteed|proven|certified|award[- ]winning)\b/i,
            /\b(fastest|cheapest|most popular|highest rated)\b/i
        ];
        for (const pattern of claimPatterns){
            const match = title.match(pattern);
            if (match && !pageText.includes(match[0].toLowerCase())) {
                return true;
            }
        }
        return false;
    }
    stringSimilarity(a, b) {
        const setA = new Set(a.split(/\s+/));
        const setB = new Set(b.split(/\s+/));
        const intersection = [
            ...setA
        ].filter((x)=>setB.has(x)).length;
        const union = new Set([
            ...setA,
            ...setB
        ]).size;
        return union ? intersection / union : 0;
    }
    generateFallback(input, pageType, entities, verifiedKeywords, brand, lang, country) {
        const primary = verifiedKeywords[0]?.keyword ?? entities.productOrService ?? this.extractMainTopic(input);
        const secondaries = verifiedKeywords.slice(1, 4).map((k)=>k.keyword);
        const suggestions = [
            this.buildSuggestion('long-tail', primary, secondaries, entities, brand, input, pageType, true),
            this.buildSuggestion('short-punchy', primary, secondaries, entities, brand, input, pageType, false),
            this.buildSuggestion('benefit-led', primary, secondaries, entities, brand, input, pageType, false),
            this.buildSuggestion('intent-led', primary, secondaries, entities, brand, input, pageType, false),
            this.buildSuggestion('alt-language', primary, secondaries, entities, brand, input, pageType, false, lang)
        ];
        return {
            pageType,
            primaryKeyword: primary,
            secondaryKeywords: secondaries,
            suggestions,
            entities,
            verifiedKeywords,
            language: lang,
            country,
            brand,
            generatedAt: new Date().toISOString()
        };
    }
    buildSuggestion(variant, primary, secondaries, entities, brand, input, pageType, isLongTail, altLang) {
        let title = '';
        let meta = '';
        let keywordsUsed = [
            primary
        ];
        let intent = 'informational';
        let why = '';
        const hasLocation = !!entities.location;
        const locStr = entities.location ? ` ${entities.location}` : '';
        const brandStr = brand ? ` | ${brand}` : '';
        switch(variant){
            case 'long-tail':
                {
                    const benefit = entities.features[0] ?? (entities.priceSignal ? `${entities.priceSignal} solution` : 'complete solution');
                    title = `${primary}${locStr}: ${benefit}${brandStr}`;
                    meta = `Discover ${primary}${locStr}. ${benefit.charAt(0).toUpperCase() + benefit.slice(1)} for ${entities.audience ?? 'your business'}.`;
                    intent = 'commercial';
                    why = `Long-tail descriptive title with primary keyword "${primary}" and key benefit from page content.`;
                    break;
                }
            case 'short-punchy':
                {
                    const shortPrimary = primary.split(' ').slice(0, 3).join(' ');
                    title = `${shortPrimary}${locStr}${brandStr}`;
                    meta = `Find ${shortPrimary}${locStr}. ${entities.productOrService ?? 'Learn more'}.`;
                    intent = 'commercial';
                    why = `Short punchy title leading with primary keyword.`;
                    break;
                }
            case 'benefit-led':
                {
                    const benefit = entities.features[0] ?? 'save time and money';
                    const audience = entities.audience ? ` for ${entities.audience}` : '';
                    title = `${benefit.charAt(0).toUpperCase() + benefit.slice(1)}${audience} with ${primary}${brandStr}`;
                    meta = `${benefit.charAt(0).toUpperCase() + benefit.slice(1)} using ${primary}. ${entities.productOrService ?? 'Get started today'}.`;
                    intent = 'commercial';
                    keywordsUsed = [
                        primary,
                        benefit
                    ];
                    why = `Benefit-led title focusing on "${benefit}" from page features.`;
                    break;
                }
            case 'intent-led':
                {
                    let question = '';
                    switch(pageType){
                        case 'product':
                            question = `How much does ${primary} cost?`;
                            break;
                        case 'service':
                            question = `Need ${primary} near me?`;
                            break;
                        case 'category':
                            question = `Best ${primary}?`;
                            break;
                        case 'article':
                            question = `How to ${primary}?`;
                            break;
                        case 'pricing':
                            question = `${primary} pricing plans`;
                            break;
                        default:
                            question = `${primary} guide`;
                    }
                    title = `${question}${brandStr}`;
                    meta = `Get answers about ${primary}. ${entities.productOrService ?? 'Expert guidance and transparent info'}.`;
                    intent = pageType === 'product' || pageType === 'service' ? 'transactional' : 'commercial';
                    keywordsUsed = [
                        primary,
                        question.split(' ').slice(0, 3).join(' ')
                    ];
                    why = `Intent-led ${pageType} format matching verified search questions.`;
                    break;
                }
            case 'alt-language':
                {
                    if (altLang && altLang !== input.lang?.split('-')[0]) {
                        const enPrimary = primary; // would translate in real impl
                        title = `${enPrimary}${locStr}${brandStr}`;
                        meta = `Learn about ${enPrimary}${locStr}. ${entities.productOrService ?? 'Discover more'}.`;
                        intent = 'commercial';
                        why = `Alternate language variant for bilingual audience.`;
                    } else {
                        title = `${primary} guide and review${brandStr}`;
                        meta = `Complete guide to ${primary}. Features, pricing, and comparison.`;
                        intent = 'informational';
                        why = `Alternate angle: comprehensive guide format.`;
                    }
                    break;
                }
        }
        title = title.slice(0, 70);
        meta = meta.slice(0, 155);
        const charCount = title.length;
        const truncationPoint = charCount > 60 ? 60 : undefined;
        return {
            title,
            metaDescription: meta,
            keywordsUsed,
            intent,
            why,
            charCount,
            variant,
            truncationPoint
        };
    }
    delay(ms) {
        return new Promise((r)=>setTimeout(r, ms));
    }
    constructor(source, prisma, llm){
        this.source = source;
        this.prisma = prisma;
        this.llm = llm;
        this.logger = new _common.Logger(EnhancedKeywordSuggestionService.name);
        this.cooldown = new Map();
        this.dailyCount = new Map();
    }
};
EnhancedKeywordSuggestionService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_param(0, (0, _common.Inject)('KeywordSource')),
    _ts_param(2, (0, _common.Inject)(_enhancedopenrouterclient.ENHANCED_LLM_CLIENT)),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof KeywordSource === "undefined" ? Object : KeywordSource,
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof EnhancedOpenRouterLlmClient === "undefined" ? Object : EnhancedOpenRouterLlmClient
    ])
], EnhancedKeywordSuggestionService);

//# sourceMappingURL=enhanced-keyword-suggestion.service.js.map