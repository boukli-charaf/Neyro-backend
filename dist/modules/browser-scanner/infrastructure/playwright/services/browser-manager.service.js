"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "BrowserManagerService", {
    enumerable: true,
    get: function() {
        return BrowserManagerService;
    }
});
const _common = require("@nestjs/common");
const _playwright = require("playwright");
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
let BrowserManagerService = class BrowserManagerService {
    async onModuleInit() {
        this.browser = await _playwright.chromium.launch({
            headless: true
        });
        this.logger.log('Playwright browser launched');
    }
    async onModuleDestroy() {
        await this.browser?.close();
    }
    async createIsolatedContext() {
        if (!this.browser) {
            throw new Error('Browser not initialized');
        }
        return this.browser.newContext({
            javaScriptEnabled: true,
            ignoreHTTPSErrors: false,
            bypassCSP: false,
            viewport: {
                width: 1366,
                height: 900
            },
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) NeyroScanner/1.0 (+https://neyro.com/bot)'
        });
    }
    async closeContext(context) {
        try {
            await context.close();
        } catch (err) {
            this.logger.warn(`Failed to close context cleanly: ${err.message}`);
        }
    }
    constructor(){
        this.logger = new _common.Logger(BrowserManagerService.name);
        this.browser = null;
    }
};
BrowserManagerService = _ts_decorate([
    (0, _common.Injectable)()
], BrowserManagerService);

//# sourceMappingURL=browser-manager.service.js.map