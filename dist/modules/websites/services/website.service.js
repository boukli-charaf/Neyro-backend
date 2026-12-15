// src/modules/websites/website.service.ts
"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "WebsiteService", {
    enumerable: true,
    get: function() {
        return WebsiteService;
    }
});
const _common = require("@nestjs/common");
const _websiterepository = require("../repositories/website.repository");
const _urlnormalizer = require("../../../shared/utils/url-normalizer");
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
let WebsiteService = class WebsiteService {
    async resolve(dto) {
        const normalized = _urlnormalizer.UrlNormalizer.normalize(dto.url);
        const website = await this.websites.findOrCreate(normalized.hostname, normalized.origin);
        return {
            website: {
                id: website.id,
                hostname: website.domain,
                origin: website.normalizedUrl
            }
        };
    }
    /** Dashboard entry point: register a website owned by the calling user.
   *  Reuses the same normalization/resolution as the extension flow but
   *  persists the owner association so it shows up in "my websites". */ async addForUser(dto, ownerId) {
        const normalized = _urlnormalizer.UrlNormalizer.normalize(dto.url);
        const website = await this.websites.findOrCreateWithOwner(normalized.hostname, normalized.origin, ownerId);
        return {
            id: website.id,
            hostname: website.domain,
            origin: website.normalizedUrl,
            ownerId: website.ownerId
        };
    }
    constructor(websites){
        this.websites = websites;
    }
};
WebsiteService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _websiterepository.WebsiteRepository === "undefined" ? Object : _websiterepository.WebsiteRepository
    ])
], WebsiteService);

//# sourceMappingURL=website.service.js.map