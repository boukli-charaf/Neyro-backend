import { Page } from 'playwright';
import { StorageObservation } from 'src/modules/browser-scanner/types/scan-observation.types';

interface StorageKey {
  type: 'localStorage' | 'sessionStorage';
  key: string;
}

export class StorageObserver {
  private readonly items: StorageObservation[] = [];
  private readonly seen = new Set<string>();

  constructor(
    private readonly page: Page,
    private readonly scanStartedAt: number,
  ) {}

  async snapshot(): Promise<StorageObservation[]> {
    const now = Date.now();
    const observed: StorageObservation[] = [];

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
    `) as (t: string) => string[];
    const getFn = new Function('arg', `
      try {
        var storage = window[arg.type];
        var v = storage.getItem(arg.key);
        return typeof v === 'string' ? v : undefined;
      } catch (e) {
        return undefined;
      }
    `) as (arg: StorageKey) => string | undefined;

    for (const type of ['localStorage', 'sessionStorage'] as const) {
      try {
        const keys = await this.page.evaluate(keysFn, type);

        for (const key of keys) {
          const id = `${type}:${key}`;
          if (this.seen.has(id)) continue;
          this.seen.add(id);

          let value: string | undefined;
          try {
            value = await this.page.evaluate(getFn, { type, key } as StorageKey);
          } catch {
            value = undefined;
          }

          observed.push({
            type,
            key: key as string,
            valueLength: value?.length ?? 0,
            observedAt: new Date(now).toISOString(),
            relativeTimeMs: now - this.scanStartedAt,
          });
        }
      } catch {
        // Storage unavailable or origin is not a secure context
      }
    }

    this.items.push(...observed);
    return observed;
  }

  getItems(): StorageObservation[] {
    return this.items;
  }
}
