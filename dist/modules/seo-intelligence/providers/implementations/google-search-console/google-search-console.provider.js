"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "GoogleSearchConsoleProvider", {
    enumerable: true,
    get: function() {
        return GoogleSearchConsoleProvider;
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
let GoogleSearchConsoleProvider = class GoogleSearchConsoleProvider {
    async getProperties(accessToken) {
        const response = await this.get('https://searchconsole.googleapis.com/webmasters/v3/sites', accessToken);
        const sites = response.siteEntry ?? response.sites ?? [];
        return sites.map((entry)=>({
                property: entry.siteUrl,
                propertyType: entry.siteUrl.startsWith('sc-domain:') ? 'DOMAIN' : 'URL_PREFIX',
                permission: entry.permissionLevel ?? 'siteOwner'
            }));
    }
    async getSearchAnalytics(params, accessToken) {
        const { property, startDate, endDate, dimensions, dimensionFilters, rowLimit = 1000 } = params;
        const body = {
            startDate,
            endDate,
            rowLimit
        };
        if (dimensions && dimensions.length > 0) {
            body.dimensions = dimensions;
        }
        if (dimensionFilters && Object.keys(dimensionFilters).length > 0) {
            body.dimensionFilterGroups = [
                {
                    filters: Object.entries(dimensionFilters).map(([dimension, expression])=>({
                            dimension,
                            expression
                        }))
                }
            ];
        }
        try {
            const response = await this.post(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/searchAnalytics/query`, body, accessToken);
            const rows = response.rows ?? [];
            const totalClicks = rows.reduce((sum, r)=>sum + (r.clicks ?? 0), 0);
            const totalImpressions = rows.reduce((sum, r)=>sum + (r.impressions ?? 0), 0);
            const averageCtr = totalImpressions > 0 ? totalClicks / totalImpressions : 0;
            const averagePosition = rows.length > 0 ? rows.reduce((sum, r)=>sum + (r.position ?? 0), 0) / rows.length : 0;
            return {
                success: true,
                status: 'SUCCESS',
                rows: rows.map((r)=>({
                        keys: r.keys ?? [],
                        clicks: r.clicks ?? 0,
                        impressions: r.impressions ?? 0,
                        ctr: r.ctr ?? 0,
                        position: r.position ?? 0
                    })),
                totalClicks,
                totalImpressions,
                averageCtr,
                averagePosition,
                hasData: rows.length > 0
            };
        } catch (err) {
            this.logger.error(`GSC Search Analytics failed: ${err.message}`);
            return {
                success: false,
                status: 'PROVIDER_UNAVAILABLE',
                errorMessage: err.message,
                hasData: false
            };
        }
    }
    async checkDataAvailability(params, accessToken) {
        try {
            const result = await this.getSearchAnalytics({
                ...params,
                dimensions: [
                    'date'
                ],
                rowLimit: 1
            }, accessToken);
            return result.hasData;
        } catch  {
            return false;
        }
    }
    async checkConfiguration() {
        return Boolean(this.clientId && this.clientSecret && this.redirectUri);
    }
    buildOAuthUrl(state) {
        const params = new URLSearchParams({
            client_id: this.clientId,
            redirect_uri: this.redirectUri,
            response_type: 'code',
            scope: 'https://www.googleapis.com/auth/webmasters.readonly',
            access_type: 'offline',
            state,
            prompt: 'consent'
        });
        return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    }
    async exchangeCodeForToken(code) {
        const response = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                code,
                client_id: this.clientId,
                client_secret: this.clientSecret,
                redirect_uri: this.redirectUri,
                grant_type: 'authorization_code'
            })
        });
        if (!response.ok) {
            const text = await response.text();
            throw new Error(`OAuth token exchange failed: ${response.status} ${text}`);
        }
        return response.json();
    }
    async refreshAccessToken(refreshToken) {
        const response = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                refresh_token: refreshToken,
                client_id: this.clientId,
                client_secret: this.clientSecret,
                grant_type: 'refresh_token'
            })
        });
        if (!response.ok) {
            const text = await response.text();
            throw new Error(`Token refresh failed: ${response.status} ${text}`);
        }
        return response.json();
    }
    async get(url, accessToken) {
        const response = await fetch(url, {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });
        if (!response.ok) {
            const text = await response.text();
            throw new Error(`GSC GET ${response.status}: ${text}`);
        }
        return response.json();
    }
    async post(url, body, accessToken) {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });
        if (!response.ok) {
            const text = await response.text();
            throw new Error(`GSC POST ${response.status}: ${text}`);
        }
        return response.json();
    }
    constructor(configService){
        this.configService = configService;
        this.name = 'Google Search Console';
        this.status = 'configured';
        this.logger = new _common.Logger(GoogleSearchConsoleProvider.name);
        this.clientId = this.configService.get('GOOGLE_OAUTH_CLIENT_ID', '');
        this.clientSecret = this.configService.get('GOOGLE_OAUTH_CLIENT_SECRET', '');
        this.redirectUri = this.configService.get('GOOGLE_OAUTH_REDIRECT_URI', '');
    }
};
GoogleSearchConsoleProvider = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _config.ConfigService === "undefined" ? Object : _config.ConfigService
    ])
], GoogleSearchConsoleProvider);

//# sourceMappingURL=google-search-console.provider.js.map