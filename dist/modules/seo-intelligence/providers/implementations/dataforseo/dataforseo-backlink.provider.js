"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "DataForSeoBacklinkProvider", {
    enumerable: true,
    get: function() {
        return DataForSeoBacklinkProvider;
    }
});
const _common = require("@nestjs/common");
const _config = require("@nestjs/config");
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
let DataForSeoBacklinkProvider = class DataForSeoBacklinkProvider {
    async getBacklinks(params) {
        if (!this.login || !this.password) {
            return {
                success: false,
                status: 'PROVIDER_NOT_CONFIGURED',
                errorMessage: 'DataForSEO credentials are not configured.'
            };
        }
        const { domain, limit = 100 } = params;
        try {
            const response = await this.post('/backlinks/backlinks/live', {
                target: domain,
                limit
            });
            const tasks = response.tasks ?? [];
            const backlinks = [];
            const referringDomainMap = new Map();
            for (const task of tasks){
                if (task.status_code !== 20000) {
                    continue;
                }
                for (const result of task.result ?? []){
                    for (const item of result.items ?? []){
                        const sourceUrl = item.source_url ?? item.url;
                        const sourceDomain = this.extractDomain(sourceUrl);
                        const targetUrl = item.target_url ?? `https://${domain}`;
                        const targetDomain = domain;
                        const backlink = {
                            sourceUrl,
                            sourceDomain,
                            targetUrl,
                            targetDomain,
                            anchorText: item.anchor_text ?? item.anchor,
                            followStatus: item.nofollow ? 'nofollow' : 'follow',
                            firstSeenAt: item.first_seen ? new Date(item.first_seen) : undefined,
                            lastSeenAt: item.last_seen ? new Date(item.last_seen) : undefined,
                            status: 'AVAILABLE',
                            domainType: this.classifyDomainType(sourceDomain, item),
                            provider: this.name,
                            providerRecordId: item.backlink_id ?? item.id,
                            retrievedAt: new Date()
                        };
                        backlinks.push(backlink);
                        const existing = referringDomainMap.get(sourceDomain);
                        if (existing) {
                            existing.backlinkCount++;
                            if (item.last_seen && new Date(item.last_seen) > new Date(existing.lastSeenAt ?? 0)) {
                                existing.lastSeenAt = new Date(item.last_seen);
                            }
                        } else {
                            referringDomainMap.set(sourceDomain, {
                                domain: sourceDomain,
                                domainType: backlink.domainType,
                                authorityMetric: item.domain_rank ?? item.domain_authority,
                                backlinkCount: 1,
                                firstSeenAt: item.first_seen ? new Date(item.first_seen) : undefined,
                                lastSeenAt: item.last_seen ? new Date(item.last_seen) : undefined,
                                provider: this.name,
                                retrievedAt: new Date()
                            });
                        }
                    }
                }
            }
            return {
                success: true,
                status: 'SUCCESS',
                backlinks,
                referringDomains: Array.from(referringDomainMap.values()),
                totalBacklinks: backlinks.length,
                totalReferringDomains: referringDomainMap.size
            };
        } catch (err) {
            this.logger.error(`DataForSEO backlinks failed for "${domain}": ${err.message}`);
            return {
                success: false,
                status: 'PROVIDER_UNAVAILABLE',
                errorMessage: err.message
            };
        }
    }
    async checkConfiguration() {
        return Boolean(this.login && this.password);
    }
    extractDomain(url) {
        try {
            return new URL(url).hostname.replace(/^www\./, '');
        } catch  {
            return url;
        }
    }
    classifyDomainType(domain, item) {
        const domainLower = domain.toLowerCase();
        if (domainLower.endsWith('.gov') || domainLower.endsWith('.gov.uk')) return 'GOVERNMENT';
        if (domainLower.endsWith('.edu') || domainLower.endsWith('.edu.uk')) return 'EDUCATIONAL';
        if (domainLower.includes('news') || domainLower.includes('press')) return 'NEWS';
        if (item.category === 'news') return 'NEWS';
        if (item.category === 'blog') return 'BLOG';
        if (item.category === 'forum') return 'FORUM';
        if (item.category === 'directory') return 'DIRECTORY';
        if (item.category === 'social') return 'SOCIAL';
        return 'UNKNOWN';
    }
    async post(path, body) {
        const url = `${this.baseUrl}${path}`;
        const auth = Buffer.from(`${this.login}:${this.password}`).toString('base64');
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                Authorization: `Basic ${auth}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });
        if (!response.ok) {
            const text = await response.text();
            throw new Error(`DataForSEO API error ${response.status}: ${text}`);
        }
        return response.json();
    }
    constructor(configService){
        this.configService = configService;
        this.name = 'DataForSEO';
        this.status = 'configured';
        this.logger = new _common.Logger(DataForSeoBacklinkProvider.name);
        this.baseUrl = this.configService.get('DATAFORSEO_BASE_URL', 'https://api.dataforseo.com/v3');
        this.login = this.configService.get('DATAFORSEO_LOGIN', '');
        this.password = this.configService.get('DATAFORSEO_PASSWORD', '');
    }
};
DataForSeoBacklinkProvider = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _config.ConfigService === "undefined" ? Object : _config.ConfigService
    ])
], DataForSeoBacklinkProvider);

//# sourceMappingURL=dataforseo-backlink.provider.js.map