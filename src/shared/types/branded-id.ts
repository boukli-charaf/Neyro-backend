export type Branded<T, B extends string> = T & { readonly __brand: B };

export type WebsiteId = Branded<string, 'WebsiteId'>;
export type ScanId = Branded<string, 'ScanId'>;
export type EventId = Branded<string, 'EventId'>;
export type TrackerId = Branded<string, 'TrackerId'>;
export type CookieId = Branded<string, 'CookieId'>;
export type FindingId = Branded<string, 'FindingId'>;

export function asId<T extends string>(value: string): Branded<string, T> {
  return value as Branded<string, T>;
}
