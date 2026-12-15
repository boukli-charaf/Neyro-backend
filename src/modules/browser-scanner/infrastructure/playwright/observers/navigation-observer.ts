import { Page } from 'playwright';
import { NavigationEventObservation } from 'src/modules/browser-scanner/types/scan-observation.types';

export class NavigationObserver {
  private readonly events: NavigationEventObservation[] = [];

  constructor(
    private readonly page: Page,
    private readonly scanStartedAt: number,
  ) {
    this.install();
  }

  private install(): void {
    this.page.on('domcontentloaded', () => this.record('DOM_CONTENT_LOADED'));
    this.page.on('load', () => this.record('LOAD'));
  }

  recordStart(url: string): void {
    this.record('STARTED', url);
  }

  recordCompleted(url: string): void {
    this.record('COMPLETED', url);
  }

  private record(
    phase: NavigationEventObservation['phase'],
    urlOverride?: string,
  ): void {
    const now = Date.now();
    this.events.push({
      phase,
      url: urlOverride ?? this.page.url(),
      timestamp: new Date(now).toISOString(),
      relativeTimeMs: now - this.scanStartedAt,
    });
  }

  getEvents(): NavigationEventObservation[] {
    return this.events;
  }
}
