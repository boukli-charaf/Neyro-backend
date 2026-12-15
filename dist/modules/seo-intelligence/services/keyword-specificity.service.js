"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "KeywordSpecificityService", {
    enumerable: true,
    get: function() {
        return KeywordSpecificityService;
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
const SPECIFICITY_WEIGHTS = {
    wordCount: 0.3,
    modifier: 0.3,
    intent: 0.25,
    length: 0.15
};
// Modifiers that narrow a query toward a specific intent / audience.
// English and French modifier lists kept separate; technical identifiers are not translated.
const SPECIFICITY_MODIFIERS = {
    en: [
        'best',
        'top',
        'review',
        'reviews',
        'buy',
        'buying',
        'price',
        'prices',
        'cost',
        'cheap',
        'affordable',
        'near me',
        'nearby',
        'in ',
        ' for ',
        ' vs ',
        ' versus ',
        'alternative',
        'alternatives',
        'how to',
        'what is',
        'what are',
        'guide',
        'tutorial',
        'tips',
        'tip',
        'ideas',
        'example',
        'examples',
        'service',
        'services',
        'company',
        'companies',
        'agency',
        'agencies',
        'provider',
        'providers',
        'professional',
        'professionals',
        'expert',
        'experts',
        'specialist',
        'specialists',
        'consultant',
        'consultants',
        'solution',
        'solutions',
        'software',
        'tool',
        'tools',
        'app',
        'apps',
        'platform',
        'platforms',
        'online',
        'website',
        'websites',
        '2024',
        '2025',
        '2026',
        'today',
        'now',
        'fast',
        'quick',
        'easy',
        'step',
        'steps',
        'without',
        'with',
        'without',
        'for beginners',
        'for small business',
        'for home',
        'for office',
        'under $',
        'over $',
        'below',
        'above',
        'compare',
        'comparison',
        'rating',
        'ratings',
        'recommendation',
        'recommendations',
        'recommended',
        'best practice'
    ],
    fr: [
        'meilleur',
        'meilleurs',
        'top',
        'avis',
        'acheter',
        'prix',
        'tarif',
        'tarifs',
        'coût',
        'coûts',
        'bon marché',
        'abordable',
        'près de moi',
        'près de',
        'à ',
        ' pour ',
        ' vs ',
        ' contre ',
        'alternative',
        'alternatives',
        'comment',
        'qu est ce que',
        'guide',
        'tutoriel',
        'conseil',
        'conseils',
        'idée',
        'idées',
        'exemple',
        'exemples',
        'service',
        'services',
        'entreprise',
        'entreprises',
        'agence',
        'agences',
        'prestataire',
        'prestataires',
        'professionnel',
        'professionnels',
        'expert',
        'experts',
        'spécialiste',
        'spécialistes',
        'consultant',
        'consultants',
        'solution',
        'solutions',
        'logiciel',
        'outil',
        'outils',
        'application',
        'applications',
        'plateforme',
        'plateformes',
        'en ligne',
        'site',
        'sites',
        'web',
        'internet',
        'aujourd hui',
        'maintenant',
        'rapide',
        'facile',
        'étape',
        'étapes',
        'sans',
        'avec',
        'pour débutants',
        'pour petite entreprise',
        'pour maison',
        'pour bureau',
        'moins de $',
        'plus de $',
        'comparer',
        'comparaison',
        'notation',
        'recommandation',
        'recommandations',
        'recommandé',
        'meilleure pratique'
    ]
};
const LOCATION_WORDS = [
    'alger',
    'oran',
    'constantine',
    'annaba',
    'blida',
    'batna',
    'djelfa',
    'setif',
    'sidi bel abbes',
    'tlemcen',
    'bejaia',
    'tizi ouzou',
    'mostaganem',
    'mascara',
    'skikda',
    'biskra',
    'tiaret',
    'algeria',
    'algérie',
    'dz',
    'africa',
    'north africa',
    'paris',
    'lyon',
    'marseille',
    'tunis',
    'casablanca',
    'rabat',
    'france',
    'tunisia',
    'morocco'
];
const TRANSACTIONAL_WORDS = [
    'buy',
    'purchase',
    'order',
    'booking',
    'book',
    'reserve',
    'price',
    'cost',
    'quote',
    'devis',
    'acheter',
    'commander',
    'réserver',
    'prix',
    'tarif',
    'devis',
    'souscrire'
];
let KeywordSpecificityService = class KeywordSpecificityService {
    /**
   * Compute a specificity score (0-100) and level for a keyword.
   *
   * Specificity is not word count alone. A keyword is more specific when it:
   *   - contains more words (longer phrase),
   *   - includes modifiers (location, price, brand, quality, intent words),
   *   - signals a clear transactional/commercial/local intent.
   *
   * A short, generic head term (e.g. "shoes", "seo") scores low because it is too
   * general to be actionable for a small Algerian business.
   */ compute(keyword, language) {
        const normalized = (keyword ?? '').trim();
        if (!normalized) {
            return {
                score: 0,
                level: 'TOO_GENERAL',
                factors: {
                    wordCountScore: 0,
                    modifierScore: 0,
                    intentScore: 0,
                    lengthScore: 0
                },
                wordCount: 0,
                isLongTail: false
            };
        }
        const lower = normalized.toLowerCase();
        const words = lower.split(/\s+/).filter(Boolean);
        const wordCount = words.length;
        const wordCountScore = this.scoreWordCount(wordCount);
        const modifierScore = this.scoreModifiers(lower, language);
        const intentScore = this.scoreIntent(lower);
        const lengthScore = this.scoreLength(normalized.length);
        const rawScore = wordCountScore * SPECIFICITY_WEIGHTS.wordCount + modifierScore * SPECIFICITY_WEIGHTS.modifier + intentScore * SPECIFICITY_WEIGHTS.intent + lengthScore * SPECIFICITY_WEIGHTS.length;
        const score = Math.round(Math.min(100, Math.max(0, rawScore)));
        const level = this.levelFromScore(score);
        const isLongTail = score >= 61 && wordCount >= 3;
        return {
            score,
            level,
            factors: {
                wordCountScore,
                modifierScore,
                intentScore,
                lengthScore
            },
            wordCount,
            isLongTail
        };
    }
    scoreWordCount(wordCount) {
        if (wordCount <= 1) return 0;
        if (wordCount === 2) return 25;
        if (wordCount === 3) return 55;
        if (wordCount === 4) return 75;
        if (wordCount === 5) return 88;
        if (wordCount >= 6) return 100;
        return 0;
    }
    scoreModifiers(lower, language) {
        const mods = language === 'fr' ? SPECIFICITY_MODIFIERS.fr : SPECIFICITY_MODIFIERS.en;
        let matched = 0;
        for (const mod of mods){
            if (lower.includes(mod.toLowerCase())) matched++;
        }
        // Location words boost specificity strongly (local SEO for Algerian businesses).
        for (const loc of LOCATION_WORDS){
            if (lower.includes(loc.toLowerCase())) matched++;
        }
        // Cap contribution so no single factor dominates.
        return Math.min(100, matched * 14);
    }
    scoreIntent(lower) {
        let transactional = 0;
        for (const w of TRANSACTIONAL_WORDS){
            if (lower.includes(w.toLowerCase())) transactional++;
        }
        if (transactional > 0) return 90;
        // Commercial indicators (best, top, review, compare) suggest purchase intent.
        const commercial = [
            'best',
            'top',
            'review',
            'compare',
            'versus',
            'vs ',
            'alternative',
            'meilleur',
            'avis',
            'comparer'
        ];
        let commercialCount = 0;
        for (const w of commercial){
            if (lower.includes(w.toLowerCase())) commercialCount++;
        }
        if (commercialCount > 0) return 70;
        // Question/informational intent is moderately specific.
        const informational = [
            'how to',
            'what is',
            'what are',
            'comment',
            'qu est ce',
            'guide',
            'tutoriel'
        ];
        for (const w of informational){
            if (lower.includes(w.toLowerCase())) return 50;
        }
        return 20;
    }
    scoreLength(charLength) {
        if (charLength <= 10) return 0;
        if (charLength <= 20) return 30;
        if (charLength <= 35) return 60;
        if (charLength <= 50) return 85;
        return 100;
    }
    levelFromScore(score) {
        if (score <= 20) return 'TOO_GENERAL';
        if (score <= 40) return 'GENERAL';
        if (score <= 60) return 'MODERATE';
        if (score <= 80) return 'SPECIFIC';
        return 'VERY_SPECIFIC';
    }
    /**
   * Human-readable label for a specificity level (English).
   * Callers can overlay French/Arabic labels via the frontend i18n layer.
   */ levelLabel(level) {
        const labels = {
            TOO_GENERAL: 'Too general',
            GENERAL: 'General',
            MODERATE: 'Moderate',
            SPECIFIC: 'Specific',
            VERY_SPECIFIC: 'Very specific (long-tail)'
        };
        return labels[level];
    }
    /**
   * Business-oriented explanation of what the level means and why it matters.
   */ levelExplanation(level) {
        const explanations = {
            TOO_GENERAL: 'Very broad head term. High competition, hard to rank for, and unclear visitor intent.',
            GENERAL: 'Broad term with some context. Moderate competition; may attract untargeted traffic.',
            MODERATE: 'Reasonably specific. Easier to rank for and attracts more relevant visitors.',
            SPECIFIC: 'Specific long-tail phrase. Lower competition and clearer buyer intent.',
            VERY_SPECIFIC: 'Highly specific long-tail phrase. Easiest to rank for and usually converts best.'
        };
        return explanations[level];
    }
    /**
   * Rank keywords by specificity descending, then by score. Returns only keywords
   * that meet a minimum specificity threshold (default MODERATE) so suggestions
   * favor actionable long-tail keywords over head terms.
   */ rankBySpecificity(keywords, options) {
        const minLevel = options?.minLevel ?? 'MODERATE';
        const levelOrder = {
            TOO_GENERAL: 0,
            GENERAL: 1,
            MODERATE: 2,
            SPECIFIC: 3,
            VERY_SPECIFIC: 4
        };
        const minRank = levelOrder[minLevel];
        return keywords.map((k)=>({
                keyword: k,
                result: this.compute(k, options?.language)
            })).filter((item)=>levelOrder[item.result.level] >= minRank).sort((a, b)=>{
            if (b.result.score !== a.result.score) return b.result.score - a.result.score;
            return b.result.wordCount - a.result.wordCount;
        });
    }
    constructor(){
        this.logger = new _common.Logger(KeywordSpecificityService.name);
    }
};
KeywordSpecificityService = _ts_decorate([
    (0, _common.Injectable)()
], KeywordSpecificityService);

//# sourceMappingURL=keyword-specificity.service.js.map