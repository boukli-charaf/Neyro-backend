import { BlockList, isIP } from 'net';
import { lookup } from 'dns/promises';

/**
 * SSRF guard: reject URLs that resolve to loopback, private, link-local,
 * reserved or multicast ranges (IPv4 + IPv6). Re-checked after DNS resolution
 * so a public hostname that resolves to an internal IP is still blocked.
 *
 * Throws an Error with a stable `code` the caller can map to HTTP 400.
 */
const blockList = new BlockList();
// IPv4 private / reserved
for (const [addr, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as Array<[string, number]>) {
  blockList.addSubnet(addr, prefix, 'ipv4');
}
// IPv6 loopback / private / link-local / ULA
for (const [addr, prefix] of [
  ['::1', 128],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as Array<[string, number]>) {
  blockList.addSubnet(addr, prefix, 'ipv6');
}

function isBlockedIp(ip: string): boolean {
  const family = isIP(ip);
  if (family === 4) return blockList.check(ip, 'ipv4');
  if (family === 6) return blockList.check(ip, 'ipv6');
  return true;
}

export async function assertPublicUrl(rawUrl: string): Promise<void> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw Object.assign(new Error('INVALID_URL'), { code: 'INVALID_URL' });
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw Object.assign(new Error('UNSUPPORTED_PROTOCOL'), {
      code: 'UNSUPPORTED_PROTOCOL',
    });
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost')) {
    throw Object.assign(new Error('BLOCKED_HOST'), { code: 'BLOCKED_HOST' });
  }
  // IP literal in the URL itself.
  if (isIP(host)) {
    if (isBlockedIp(host)) {
      throw Object.assign(new Error('BLOCKED_HOST'), { code: 'BLOCKED_HOST' });
    }
    return;
  }
  // Resolve and verify every resolved address.
  let records: Array<{ address: string }>;
  try {
    records = await lookup(host, { all: true });
  } catch {
    throw Object.assign(new Error('DNS_FAILED'), { code: 'DNS_FAILED' });
  }
  if (records.length === 0) {
    throw Object.assign(new Error('DNS_FAILED'), { code: 'DNS_FAILED' });
  }
  for (const r of records) {
    if (isBlockedIp(r.address)) {
      throw Object.assign(new Error('BLOCKED_HOST'), { code: 'BLOCKED_HOST' });
    }
  }
}