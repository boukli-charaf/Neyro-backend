import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Browser, BrowserContext, chromium } from 'playwright';

/**
 * Owns the singleton Playwright browser process. Contexts (one per scan)
 * are always isolated from one another — never reuse a context.
 */
@Injectable()
export class BrowserManagerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BrowserManagerService.name);
  private browser: Browser | null = null;

  async onModuleInit(): Promise<void> {
    this.browser = await chromium.launch({
      headless: true,
    });
    this.logger.log('Playwright browser launched');
  }

  async onModuleDestroy(): Promise<void> {
    await this.browser?.close();
  }

  async createIsolatedContext(): Promise<BrowserContext> {
    if (!this.browser) {
      throw new Error('Browser not initialized');
    }
    return this.browser.newContext({
      javaScriptEnabled: true,
      ignoreHTTPSErrors: false,
      bypassCSP: false,
      viewport: { width: 1366, height: 900 },
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) NeyroScanner/1.0 (+https://neyro.com/bot)',
    });
  }

  async closeContext(context: BrowserContext): Promise<void> {
    try {
      await context.close();
    } catch (err) {
      this.logger.warn(
        `Failed to close context cleanly: ${(err as Error).message}`,
      );
    }
  }
}
