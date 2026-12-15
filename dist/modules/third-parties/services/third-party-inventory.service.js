"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "ThirdPartyInventoryService", {
    enumerable: true,
    get: function() {
        return ThirdPartyInventoryService;
    }
});
const _common = require("@nestjs/common");
const _prismaservice = require("../../../shared/prisma/prisma.service");
const _thirdpartyobservationrepository = require("../repositories/third-party-observation.repository");
const _scanrepository = require("../../scans/repositories/scan.repository");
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
let ThirdPartyInventoryService = class ThirdPartyInventoryService {
    async buildFromScan(scanId) {
        const scan = await this.scans.findById(scanId);
        if (!scan) return;
        const events = await this.prisma.scanEvent.findMany({
            where: {
                scanId,
                type: {
                    in: [
                        'NETWORK_REQUEST',
                        'SCRIPT_DETECTED'
                    ]
                }
            }
        });
        const consentEvents = events.filter((e)=>e.type === 'CONSENT_DETECTED' || e.type === 'CONSENT_CHANGED');
        const grantedAt = consentEvents.length ? consentEvents.find((e)=>e.metadata?.state === 'GRANTED')?.occurredAt : undefined;
        const seen = new Map();
        for (const ev of events){
            if (ev.type !== 'NETWORK_REQUEST' && ev.type !== 'SCRIPT_DETECTED') continue;
            const meta = ev.metadata;
            const url = typeof meta?.url === 'string' ? meta.url : '';
            const hostname = typeof meta?.hostname === 'string' ? meta.hostname : '';
            const resourceType = typeof meta?.resourceType === 'string' ? meta.resourceType : '';
            const frameUrl = typeof meta?.frameUrl === 'string' ? meta.frameUrl : '';
            if (!hostname) continue;
            const classification = this.classifyThirdParty(hostname, url, resourceType);
            const observedBeforeConsent = grantedAt ? ev.occurredAt.getTime() < grantedAt.getTime() : false;
            const key = `${hostname}|${classification.category}`;
            const existing = seen.get(key);
            if (!existing) {
                seen.set(key, {
                    scanId,
                    provider: classification.provider,
                    category: classification.category,
                    sourceUrl: url,
                    pageUrl: frameUrl || url,
                    requestDomain: hostname,
                    embedType: resourceType,
                    observedBeforeConsent,
                    observedAfterConsent: !observedBeforeConsent,
                    consentRelation: observedBeforeConsent ? 'BEFORE_CONSENT' : 'AFTER_CONSENT'
                });
            }
        }
        await this.repo.deleteByScanId(scanId);
        for (const input of seen.values()){
            await this.repo.create(input);
        }
    }
    async getInventory(scanId) {
        return this.repo.findByScanId(scanId);
    }
    async getByCategory(scanId, category) {
        return this.repo.findByScanIdAndCategory(scanId, category);
    }
    classifyThirdParty(hostname, url, resourceType) {
        const lower = hostname.toLowerCase();
        if (/google-analytics|googletagmanager|analytics\.google/.test(lower)) {
            return {
                provider: 'Google',
                category: 'analytics'
            };
        }
        if (/googleadservices|doubleclick|ads\.google|adservice/.test(lower)) {
            return {
                provider: 'Google',
                category: 'advertising'
            };
        }
        if (/facebook\.com|fbcdn\.net|connect\.facebook|fbevents/.test(lower)) {
            return {
                provider: 'Meta',
                category: 'advertising'
            };
        }
        if (/hotjar|mouseflow|fullstory|clarity\.ms|segment\.io|amplitude|mixpanel/.test(lower)) {
            return {
                provider: hostname,
                category: 'analytics'
            };
        }
        if (/twitter\.com|x\.com|t\.co|linkedin\.com|pinterest\.com/.test(lower)) {
            return {
                provider: hostname,
                category: 'social'
            };
        }
        if (/youtube|vimeo/.test(lower)) {
            return {
                provider: hostname,
                category: 'video'
            };
        }
        if (/maps\.google|googleapis\.com\/maps/.test(lower)) {
            return {
                provider: 'Google',
                category: 'maps'
            };
        }
        if (/chat\.|intercom|zendesk|crisp|tawk/.test(lower)) {
            return {
                provider: hostname,
                category: 'chat'
            };
        }
        if (/stripe|paypal|adyen|braintree/.test(lower)) {
            return {
                provider: hostname,
                category: 'payment'
            };
        }
        if (/fonts\.googleapis|fonts\.gstatic|typekit|fonts\.net/.test(lower)) {
            return {
                provider: hostname,
                category: 'fonts'
            };
        }
        if (/cloudflare|fastly|akamai|cdn/.test(lower)) {
            return {
                provider: hostname,
                category: 'cdn'
            };
        }
        if (resourceType === 'font') {
            return {
                provider: hostname,
                category: 'fonts'
            };
        }
        if (resourceType === 'image' && !/\.(jpg|jpeg|png|gif|svg|webp)$/i.test(url)) {
            return {
                provider: hostname,
                category: 'other'
            };
        }
        return {
            provider: hostname,
            category: 'other'
        };
    }
    constructor(prisma, repo, scans){
        this.prisma = prisma;
        this.repo = repo;
        this.scans = scans;
        this.logger = new _common.Logger(ThirdPartyInventoryService.name);
    }
};
ThirdPartyInventoryService = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _prismaservice.PrismaService === "undefined" ? Object : _prismaservice.PrismaService,
        typeof _thirdpartyobservationrepository.ThirdPartyObservationRepository === "undefined" ? Object : _thirdpartyobservationrepository.ThirdPartyObservationRepository,
        typeof _scanrepository.ScanRepository === "undefined" ? Object : _scanrepository.ScanRepository
    ])
], ThirdPartyInventoryService);

//# sourceMappingURL=third-party-inventory.service.js.map