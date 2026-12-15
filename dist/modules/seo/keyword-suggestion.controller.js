"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "KeywordSuggestionController", {
    enumerable: true,
    get: function() {
        return KeywordSuggestionController;
    }
});
const _common = require("@nestjs/common");
const _throttler = require("@nestjs/throttler");
const _prismaservice = require("../../shared/prisma/prisma.service");
const _requireauthdecorator = require("../../shared/decorators/require-auth.decorator");
const _currentuserdecorator = require("../../shared/decorators/current-user.decorator");
const _keywordsuggestionservice = require("./services/keyword-suggestion.service");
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
let KeywordSuggestionController = class KeywordSuggestionController {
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
    async suggest(userId, hostname, body) {
        if (!body?.url) throw new _common.HttpException('url is required', _common.HttpStatus.BAD_REQUEST);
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
        const result = await this.service.suggestOnDemand(website.id, {
            pageUrl: page.url,
            title: page.title,
            h1: page.h1,
            metaDescription: page.description,
            lang: null
        }, userId);
        switch(result.status){
            case 'ok':
                return {
                    status: 'ok',
                    suggestion: result.suggestion,
                    source: result.source
                };
            case 'cooldown':
                throw new _common.HttpException('Please wait a few minutes before re-suggesting', _common.HttpStatus.TOO_MANY_REQUESTS);
            case 'quota':
                throw new _common.HttpException('Daily suggestion limit reached', _common.HttpStatus.TOO_MANY_REQUESTS);
            case 'no_data':
            default:
                {
                    // Never surface an error — fall back to the page title as the keyword.
                    const kw = (page.title || page.h1 || 'your product').split(/[|–—]/)[0].trim().slice(0, 60);
                    return {
                        status: 'ok',
                        source: 'fallback',
                        suggestion: {
                            pageUrl: page.url,
                            currentTitle: page.title,
                            primary: {
                                keyword: kw,
                                reason: `Based on this page's topic (“${kw}”).`
                            },
                            alternatives: [],
                            suggestedTitle: page.title.slice(0, 60),
                            suggestedMetaDescription: page.description.slice(0, 155),
                            source: 'fallback',
                            generatedAt: new Date().toISOString()
                        }
                    };
                }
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
            limit: 20,
            ttl: 60_000
        }
    }),
    (0, _common.Post)(':hostname/seo/pages/keyword-suggestion'),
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
], KeywordSuggestionController.prototype, "suggest", null);
KeywordSuggestionController = _ts_decorate([
    (0, _common.Controller)({
        path: 'websites',
        version: '1'
    }),
    (0, _requireauthdecorator.RequireAuth)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _keywordsuggestionservice.KeywordSuggestionService === "undefined" ? Object : _keywordsuggestionservice.KeywordSuggestionService
    ])
], KeywordSuggestionController);

//# sourceMappingURL=keyword-suggestion.controller.js.map