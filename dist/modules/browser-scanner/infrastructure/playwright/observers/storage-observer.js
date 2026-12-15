"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "StorageObserver", {
    enumerable: true,
    get: function() {
        return StorageObserver;
    }
});
let StorageObserver = class StorageObserver {
    async snapshot() {
        const now = Date.now();
        const observed = [];
        // `new Function` keeps serialized page functions free of transpiler
        // helpers (__name etc.) that do not exist inside the browser.
        const keysFn = new Function('t', `
      try {
        var storage = window[t];
        var out = [];
        for (var i = 0; i < storage.length; i++) {
          var k = storage.key(i);
          if (k !== null) out.push(k);
        }
        return out;
      } catch (e) {
        return [];
      }
    `);
        const getFn = new Function('arg', `
      try {
        var storage = window[arg.type];
        var v = storage.getItem(arg.key);
        return typeof v === 'string' ? v : undefined;
      } catch (e) {
        return undefined;
      }
    `);
        for (const type of [
            'localStorage',
            'sessionStorage'
        ]){
            try {
                const keys = await this.page.evaluate(keysFn, type);
                for (const key of keys){
                    const id = `${type}:${key}`;
                    if (this.seen.has(id)) continue;
                    this.seen.add(id);
                    let value;
                    try {
                        value = await this.page.evaluate(getFn, {
                            type,
                            key
                        });
                    } catch  {
                        value = undefined;
                    }
                    observed.push({
                        type,
                        key: key,
                        valueLength: value?.length ?? 0,
                        observedAt: new Date(now).toISOString(),
                        relativeTimeMs: now - this.scanStartedAt
                    });
                }
            } catch  {
            // Storage unavailable or origin is not a secure context
            }
        }
        this.items.push(...observed);
        return observed;
    }
    getItems() {
        return this.items;
    }
    constructor(page, scanStartedAt){
        this.page = page;
        this.scanStartedAt = scanStartedAt;
        this.items = [];
        this.seen = new Set();
    }
};

//# sourceMappingURL=storage-observer.js.map