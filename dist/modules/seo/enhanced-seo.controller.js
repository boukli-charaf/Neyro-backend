"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "EnhancedSeoController", {
    enumerable: true,
    get: function() {
        return EnhancedSeoController;
    }
});
const _common = require("@nestjs/common");
const _throttler = require("@nestjs/throttler");
const _prismaservice = require("../../shared/prisma/prisma.service");
const _requireauthdecorator = require("../../shared/decorators/require-auth.decorator");
const _currentuserdecorator = require("../../shared/decorators/current-user.decorator");
const _enhancedkeywordsuggestionservice = require("./services/enhanced-keyword-suggestion.service");
const _ssrfguard = require("../../shared/utils/ssrf-guard");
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
let EnhancedSeoController = class EnhancedSeoController {
    async resolveOwned(hostname, userId) {
        const normalized = hostname.trim().toLowerCase().replace(/\/+$/, '');
        const candidates = [
            normalized
        ];
        if (normalized.startsWith('www.')) candidates.push(normalized.slice(4));
        else candidates.push(`www.${normalized}`);
        for (const domain of candidates){
            const website = await this.prisma.website.findUnique({
                where: {
                    domain
                }
            });
            if (website) {
                if (website.ownerId !== userId) throw new _common.ForbiddenException();
                return website;
            }
        }
        throw new _common.NotFoundException(`Website '${hostname}' not found`);
    }
    async suggestEnhanced(userId, hostname, body) {
        if (!body?.url) throw new _common.BadRequestException('url is required');
        const website = await this.resolveOwned(hostname, userId);
        const page = await this.prisma.seoPage.findFirst({
            where: {
                websiteId: website.id,
                url: body.url
            }
        });
        if (!page) {
            throw new _common.NotFoundException('Page not analyzed yet — run an SEO scan first');
        }
        const input = {
            pageUrl: page.url,
            title: page.title,
            h1: page.h1,
            metaDescription: page.description,
            bodyExcerpt: '',
            schemaType: null,
            ogType: null,
            lang: body.lang ?? null,
            country: body.country ?? null,
            userOverridePageType: body.pageType,
            userOverrideBrand: body.brand,
            userOverrideLang: body.lang,
            userOverrideCountry: body.country
        };
        try {
            const bodyExcerpt = await this.fetchPageExcerpt(page.url);
            input.bodyExcerpt = bodyExcerpt;
        } catch  {
        // ignore, will use empty excerpt
        }
        const result = await this.service.suggestEnhanced(website.id, input, userId, 20);
        switch(result.status){
            case 'ok':
                return {
                    status: 'ok',
                    result: result.result,
                    source: result.source
                };
            case 'cooldown':
                throw new _common.HttpException('Please wait a few minutes before re-suggesting', _common.HttpStatus.TOO_MANY_REQUESTS);
            case 'quota':
                throw new _common.HttpException('Daily suggestion limit reached', _common.HttpStatus.TOO_MANY_REQUESTS);
            case 'no_data':
            default:
                throw new _common.HttpException('Could not generate suggestions — insufficient keyword data', _common.HttpStatus.UNPROCESSABLE_ENTITY);
        }
    }
    async fetchPageExcerpt(pageUrl) {
        try {
            await (0, _ssrfguard.assertPublicUrl)(pageUrl);
        } catch  {
            return '';
        }
        const controller = new AbortController();
        const timer = setTimeout(()=>controller.abort(), 8000);
        try {
            const res = await fetch(pageUrl, {
                signal: controller.signal,
                headers: {
                    'User-Agent': 'Mozilla/5.0 NeyroBot/1.0'
                }
            });
            const html = await res.text();
            const text = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
            return text.slice(0, 3000);
        } catch  {
            return '';
        } finally{
            clearTimeout(timer);
        }
    }
    constructor(prisma, service){
        this.prisma = prisma;
        this.service = service;
    }
};
_ts_decorate([
    (0, _throttler.Throttle)({
        default: {
            limit: 10,
            ttl: 60_000
        }
    }),
    (0, _common.Post)(':hostname/seo/pages/enhanced-suggestion'),
    _ts_param(0, (0, _currentuserdecorator.CurrentUser)('id')),
    _ts_param(1, (0, _common.Param)('hostname')),
    _ts_param(2, (0, _common.Body)()),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        String,
        String,
        Object
    ]),
    _ts_metadata("design:returntype", Promise)
], EnhancedSeoController.prototype, "suggestEnhanced", null);
EnhancedSeoController = _ts_decorate([
    (0, _common.Controller)({
        path: 'websites',
        version: '1'
    }),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _enhancedkeywordsuggestionservice.EnhancedKeywordSuggestionService === "undefined" ? Object : _enhancedkeywordsuggestionservice.EnhancedKeywordSuggestionService
    ])
], EnhancedSeoController);

//# sourceMappingURL=enhanced-seo.controller.js.map