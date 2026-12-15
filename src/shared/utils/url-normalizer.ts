export interface NormalizedWebsite {
  hostname: string;
  origin: string;
  registrableDomain: string;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

export class UrlNormalizer {
  static normalize(rawUrl: string): NormalizedWebsite {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      throw new Error('INVALID_URL');
    }

    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      throw new Error('UNSUPPORTED_PROTOCOL');
    }

    const hostname = parsed.hostname.toLowerCase();
    const origin = `${parsed.protocol}//${parsed.host}`;

    return {
      hostname,
      origin,
      registrableDomain: this.registrableDomain(hostname),
    };
  }

  /** Naive eTLD+1 extraction — swap for `psl`/`tldts` in production. */
  static registrableDomain(hostname: string): string {
    const parts = hostname.split('.');
    if (parts.length <= 2) return hostname;
    return parts.slice(-2).join('.');
  }

  static isSameSite(hostA: string, hostB: string): boolean {
    return this.registrableDomain(hostA) === this.registrableDomain(hostB);
  }
}
