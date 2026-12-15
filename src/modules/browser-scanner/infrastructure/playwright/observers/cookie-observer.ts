import { BrowserContext } from 'playwright';
import { CookieObservationRaw } from 'src/modules/browser-scanner/types/scan-observation.types';

export class CookieObserver {
  constructor(
    private readonly context: BrowserContext,
    private readonly scanStartedAt: number,
  ) {}

  /** Cookie *existence* at inspection time — never claim exact creation timing. */
  async snapshot(): Promise<CookieObservationRaw[]> {
    const cookies = await this.context.cookies();
    const now = Date.now();

    return cookies.map((c) => ({
      name: c.name,
      domain: c.domain,
      path: c.path,
      secure: c.secure,
      httpOnly: c.httpOnly,
      sameSite:
        (c.sameSite as CookieObservationRaw['sameSite']) ?? 'Unspecified',
      expires: c.expires && c.expires > 0 ? c.expires : null,
      observedAt: new Date(now).toISOString(),
      observedRelativeMs: now - this.scanStartedAt,
      timingConfidence: 'OBSERVED',
    }));
  }
}
