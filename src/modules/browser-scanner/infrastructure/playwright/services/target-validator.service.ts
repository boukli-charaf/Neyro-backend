import { Injectable } from '@nestjs/common';
import { lookup } from 'dns/promises';
import { isIP } from 'net';
import { UnsafeTargetException } from 'src/shared/exceptions/domain.exceptions';

const BLOCKED_HOSTNAMES = new Set(['localhost']);

/** Guards against SSRF: scanned targets must resolve to public addresses only. */
@Injectable()
export class TargetValidatorService {
  async assertSafeTarget(rawUrl: string): Promise<void> {
    const url = new URL(rawUrl);

    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new UnsafeTargetException('Unsupported protocol for scan target');
    }

    let hostname = url.hostname.toLowerCase();
    // Strip IPv6 brackets so isIP() recognises the address.
    if (hostname.startsWith('[') && hostname.endsWith(']')) {
      hostname = hostname.slice(1, -1);
    }
    if (BLOCKED_HOSTNAMES.has(hostname)) {
      throw new UnsafeTargetException('Target hostname is not allowed');
    }

    if (isIP(hostname)) {
      this.assertPublicIp(hostname);
      return;
    }

    const records = await lookup(hostname, { all: true });
    for (const record of records) {
      this.assertPublicIp(record.address);
    }
  }

  private assertPublicIp(ip: string): void {
    if (this.isPrivateOrReserved(ip)) {
      throw new UnsafeTargetException(
        'Target resolves to a private/reserved network',
      );
    }
  }

  private isPrivateOrReserved(ip: string): boolean {
    const privateRanges = [
      /^127\./,
      /^10\./,
      /^169\.254\./,
      /^192\.168\./,
      /^172\.(1[6-9]|2\d|3[0-1])\./,
      /^0\./,
      /^::1$/,
      /^fc00:/i,
      /^fe80:/i,
      /^100\.64\./,
      /^169\.254\.169\.254$/, // cloud metadata
    ];
    return privateRanges.some((re) => re.test(ip));
  }

  /** Redirects must be re-validated — the final destination may differ from the input URL. */
  async assertSafeRedirectChain(urls: string[]): Promise<void> {
    for (const url of urls) {
      await this.assertSafeTarget(url);
    }
  }
}
