import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import psl from 'psl';
import {
  TrackerCategory,
  TrackerClassification,
  TrackerDetectionMethod,
  Necessity,
  Confidence,
  ClassificationBasis,
} from '../tracker.types';

interface TrackerRule {
  match: (hostname: string, path: string) => boolean;
  provider: string;
  product: string;
  category: TrackerCategory;
  necessity: Necessity;
  purposeCategory: string;
  confidence: number;
  classificationBasis: ClassificationBasis;
  confidenceLevel: Confidence;
}

interface ClassifyOptions {
  scannedDomain?: string;
  knownTrackerDomains?: Set<string>;
  cookiesSetByDomain?: Map<string, Set<string>>;
}

// Request paths that look like tracking/beacon endpoints on unknown hosts
const TRACKING_PATH_PATTERN =
  /\/(collect|tr|pagead|ccm|rmkt|ga-audiences|events|track|beacon|pixel|analytics|metrics|engagement|log|gen_204|rdp|td)(\/|\?|&|$)/i;

/**
 * Evidence-based tracker intelligence. A hostname/path is only classified
 * when it matches a known pattern; everything else stays UNKNOWN so the
 * product never over-claims. This is intentionally conservative.
 *
 * First-party requests (same registrable domain as scanned site) are classified
 * as FIRST_PARTY and never produce tracking findings.
 * Infrastructure providers (CDN, security, fonts) are classified as INFRASTRUCTURE
 * and produce LOW/INFO findings only.
 */
@Injectable()
export class TrackerClassifierService {
  private readonly logger = new Logger(TrackerClassifierService.name);

  private readonly rules: TrackerRule[] = [
    // Infrastructure services (third-party but not tracking - LOW/INFO only)
    {
      match: (h) => h.includes('cloudflare.com') || h.includes('cloudflare.net'),
      provider: 'Cloudflare',
      product: 'Cloudflare CDN/Security',
      category: TrackerCategory.INFRASTRUCTURE,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'security',
      confidence: 0.98,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('maps.googleapis.com') || h.includes('maps.gstatic.com'),
      provider: 'Google',
      product: 'Google Maps',
      category: TrackerCategory.MAPS,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'maps',
      confidence: 0.97,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('googleapis.com') || h.includes('gstatic.com') || h.includes('fonts.googleapis.com') || h.includes('fonts.gstatic.com'),
      provider: 'Google',
      product: 'Google Fonts/API',
      category: TrackerCategory.INFRASTRUCTURE,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'fonts',
      confidence: 0.97,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('stripe.com') || h.includes('stripe.net'),
      provider: 'Stripe',
      product: 'Stripe Payments',
      category: TrackerCategory.PAYMENT,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'payment',
      confidence: 0.99,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('paypal.com'),
      provider: 'PayPal',
      product: 'PayPal Payments',
      category: TrackerCategory.PAYMENT,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'payment',
      confidence: 0.99,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('recaptcha.net') || h.includes('recaptcha.com'),
      provider: 'Google',
      product: 'reCAPTCHA',
      category: TrackerCategory.FRAUD_PROTECTION,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'fraud_protection',
      confidence: 0.98,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('hcaptcha.com'),
      provider: 'hCaptcha',
      product: 'hCaptcha',
      category: TrackerCategory.FRAUD_PROTECTION,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'fraud_protection',
      confidence: 0.98,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('jsdelivr.net') || h.includes('unpkg.com') || h.includes('cdn.jsdelivr.net'),
      provider: 'jsDelivr',
      product: 'CDN',
      category: TrackerCategory.INFRASTRUCTURE,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'cdn',
      confidence: 0.97,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('ajax.googleapis.com') || h.includes('code.jquery.com'),
      provider: 'Google/jQuery',
      product: 'Library CDN',
      category: TrackerCategory.INFRASTRUCTURE,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'cdn',
      confidence: 0.97,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('maps.googleapis.com') || h.includes('maps.gstatic.com'),
      provider: 'Google',
      product: 'Google Maps',
      category: TrackerCategory.MAPS,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'maps',
      confidence: 0.97,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('typekit.net') || h.includes('use.typekit.net'),
      provider: 'Adobe',
      product: 'Adobe Fonts',
      category: TrackerCategory.INFRASTRUCTURE,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'fonts',
      confidence: 0.97,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('fontawesome.com') || h.includes('kit.fontawesome.com'),
      provider: 'Font Awesome',
      product: 'Font Awesome',
      category: TrackerCategory.INFRASTRUCTURE,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'fonts',
      confidence: 0.97,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('intercom.io') || h.includes('intercomcdn.com'),
      provider: 'Intercom',
      product: 'Intercom Chat',
      category: TrackerCategory.CHAT_WIDGET,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'chat',
      confidence: 0.95,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('crisp.chat') || h.includes('client.crisp.im'),
      provider: 'Crisp',
      product: 'Crisp Chat',
      category: TrackerCategory.CHAT_WIDGET,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'chat',
      confidence: 0.95,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('zendesk.com') || h.includes('zopim.com'),
      provider: 'Zendesk',
      product: 'Zendesk Chat',
      category: TrackerCategory.CHAT_WIDGET,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'chat',
      confidence: 0.95,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('hubspot.com') || h.includes('hs-scripts.com'),
      provider: 'HubSpot',
      product: 'HubSpot CRM',
      category: TrackerCategory.CRM,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'crm',
      confidence: 0.95,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('segment.com') || h.includes('cdn.segment.com'),
      provider: 'Segment',
      product: 'Segment CDP',
      category: TrackerCategory.CDP,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'cdp',
      confidence: 0.95,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('mux.com') || h.includes('stream.mux.com'),
      provider: 'Mux',
      product: 'Mux Video',
      category: TrackerCategory.VIDEO,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'video',
      confidence: 0.95,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('vimeo.com') || h.includes('player.vimeo.com'),
      provider: 'Vimeo',
      product: 'Vimeo Player',
      category: TrackerCategory.VIDEO,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'video',
      confidence: 0.95,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('youtube.com') || h.includes('ytimg.com'),
      provider: 'YouTube',
      product: 'YouTube Embed',
      category: TrackerCategory.VIDEO,
      necessity: Necessity.ESSENTIAL,
      purposeCategory: 'video',
      confidence: 0.95,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },

    // Non-essential trackers (require consent)
    {
      match: (h) =>
        h.includes('google-analytics.com') || h.includes('analytics.google'),
      provider: 'Google',
      product: 'Google Analytics',
      category: TrackerCategory.ANALYTICS,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'analytics',
      confidence: 0.98,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('googletagmanager.com'),
      provider: 'Google',
      product: 'Google Tag Manager',
      category: TrackerCategory.ANALYTICS,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'analytics',
      confidence: 0.97,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) =>
        h.includes('doubleclick.net') ||
        h.includes('googleadservices.com') ||
        h.includes('adservice.google') ||
        h.includes('ads.google'),
      provider: 'Google',
      product: 'Google Ads',
      category: TrackerCategory.ADVERTISING,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'advertising',
      confidence: 0.97,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) =>
        h.includes('facebook.net') ||
        h.includes('fbcdn.net') ||
        h.includes('connect.facebook.net') ||
        h.includes('fbevents.net') ||
        h.includes('facebook.com'),
      provider: 'Meta',
      product: 'Meta Pixel',
      category: TrackerCategory.ADVERTISING,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'advertising',
      confidence: 0.97,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('hotjar.com'),
      provider: 'Hotjar',
      product: 'Hotjar',
      category: TrackerCategory.ANALYTICS,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'analytics',
      confidence: 0.95,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('mixpanel.com'),
      provider: 'Mixpanel',
      product: 'Mixpanel',
      category: TrackerCategory.ANALYTICS,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'analytics',
      confidence: 0.95,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('segment.io') || h.includes('segment.com'),
      provider: 'Segment',
      product: 'Segment',
      category: TrackerCategory.ANALYTICS,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'analytics',
      confidence: 0.95,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('clarity.ms') || h.includes('bing.com'),
      provider: 'Microsoft',
      product: 'Clarity',
      category: TrackerCategory.ANALYTICS,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'analytics',
      confidence: 0.95,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('linkedin.com'),
      provider: 'LinkedIn',
      product: 'LinkedIn Insight',
      category: TrackerCategory.ANALYTICS,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'analytics',
      confidence: 0.94,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) =>
        h.includes('twitter.com') || h.includes('t.co') || h.includes('x.com'),
      provider: 'Twitter',
      product: 'Twitter Pixel',
      category: TrackerCategory.SOCIAL,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'social',
      confidence: 0.93,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('pinterest.com'),
      provider: 'Pinterest',
      product: 'Pinterest Tag',
      category: TrackerCategory.SOCIAL,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'social',
      confidence: 0.93,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('adroll.com'),
      provider: 'AdRoll',
      product: 'AdRoll',
      category: TrackerCategory.ADVERTISING,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'advertising',
      confidence: 0.93,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('criteo.com'),
      provider: 'Criteo',
      product: 'Criteo',
      category: TrackerCategory.ADVERTISING,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'advertising',
      confidence: 0.93,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('quantserve.com'),
      provider: 'Quantcast',
      product: 'Quantcast',
      category: TrackerCategory.ANALYTICS,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'analytics',
      confidence: 0.92,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('mouseflow.com'),
      provider: 'Mouseflow',
      product: 'Mouseflow',
      category: TrackerCategory.ANALYTICS,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'analytics',
      confidence: 0.92,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('fullstory.com'),
      provider: 'FullStory',
      product: 'FullStory',
      category: TrackerCategory.ANALYTICS,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'analytics',
      confidence: 0.92,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('amplitude.com'),
      provider: 'Amplitude',
      product: 'Amplitude',
      category: TrackerCategory.ANALYTICS,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'analytics',
      confidence: 0.92,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },
    {
      match: (h) => h.includes('appsflyer.com'),
      provider: 'AppsFlyer',
      product: 'AppsFlyer',
      category: TrackerCategory.ADVERTISING,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'advertising',
      confidence: 0.92,
      classificationBasis: ClassificationBasis.CATALOG_MATCH,
      confidenceLevel: Confidence.HIGH,
    },

    // Meta Conversions API gateways and similar server-side tracking endpoints
    {
      match: (h) => h.includes('capig.datah04.com') || h.includes('datah04.com'),
      provider: 'Meta',
      product: 'Conversions API Gateway',
      category: TrackerCategory.ADVERTISING,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'advertising',
      confidence: 0.9,
      classificationBasis: ClassificationBasis.NAME_PATTERN,
      confidenceLevel: Confidence.MEDIUM,
    },

    // Google signal/beacon endpoints on regional Google domains
    // (www.google.com/ccm/collect, /rmkt/collect, /pagead/..., google.<tld>/ads/...).
    // These are gtag/GTM-fired tracking calls, not the Google homepage.
    {
      match: (h, p) =>
        /(^|\.)google\.[a-z.]{2,}$/.test(h) &&
        /\/(ccm|rmkt|pagead|ga-audiences|analytics|collect|gen_204|td|rdp)(\/|\?|$)/.test(p),
      provider: 'Google',
      product: 'Google Ads/Analytics signals',
      category: TrackerCategory.ADVERTISING,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'advertising',
      confidence: 0.9,
      classificationBasis: ClassificationBasis.NAME_PATTERN,
      confidenceLevel: Confidence.MEDIUM,
    },

    // Server-side GTM (sGTM) endpoints hosted on AWS/etc. — signature is the
    // /events?cee=... path used by sGTM/Stape-style containers.
    {
      match: (h, p) => /\.on\.aws$/.test(h) && /[?&]cee=/.test(p),
      provider: 'Google',
      product: 'Server-side GTM (sGTM)',
      category: TrackerCategory.ANALYTICS,
      necessity: Necessity.NON_ESSENTIAL,
      purposeCategory: 'analytics',
      confidence: 0.85,
      classificationBasis: ClassificationBasis.NAME_PATTERN,
      confidenceLevel: Confidence.MEDIUM,
    },
  ];

  /**
   * Get the registrable domain (eTLD+1) using the Public Suffix List.
   * E.g., "www.youchoz.com" → "youchoz.com", "api.sub.example.co.uk" → "example.co.uk"
   */
  private getRegistrableDomain(hostname: string): string | null {
    const parsed = psl.parse(hostname);
    if (parsed.error) return null;
    return parsed.domain ?? null;
  }

  /**
   * Check if a hostname is first-party relative to the scanned domain.
   * Compares registrable domains (eTLD+1), so subdomains like www., cdn., api. match.
   */
  isFirstParty(hostname: string, scannedDomain: string): boolean {
    const requestRegistrable = this.getRegistrableDomain(hostname);
    const scannedRegistrable = this.getRegistrableDomain(scannedDomain);
    if (!requestRegistrable || !scannedRegistrable) return false;
    return requestRegistrable === scannedRegistrable;
  }

  /**
   * Heuristic: unknown third-party is likely tracking when it sets
   * tracking-style cookies, or when its request path is a tracking endpoint
   * (collect/beacon/pixel-style). Merely appearing in the same scan as known
   * trackers is NOT enough — that flagged every CDN/asset host as
   * ADVERTISING.
   */
  private inferCategoryFromContext(
    hostname: string,
    path: string,
    options: ClassifyOptions
  ): TrackerCategory | null {
    const { knownTrackerDomains, cookiesSetByDomain } = options;

    // If this domain sets cookies and we've seen advertising/analytics trackers
    const cookies = cookiesSetByDomain?.get(hostname);
    if (cookies && cookies.size > 0) {
      // Check for tracking-style cookie names
      const trackingCookiePatterns = [
        /^_ga/,      // Google Analytics
        /^_gid/,
        /^_gat/,
        /^_fbp/,     // Meta Pixel
        /^_fbc/,
        /^cee/,      // capig.datah04.com cookie
        /^_ttp/,     // TikTok
        /^_tt/,      // TikTok
        /^_pin/,     // Pinterest
        /^_li_/,     // LinkedIn
        /^_tw/,      // Twitter
      ];
      const hasTrackingCookie = Array.from(cookies).some((cookie) =>
        trackingCookiePatterns.some((p) => p.test(cookie))
      );
      if (hasTrackingCookie) return TrackerCategory.ADVERTISING;

      // If unknown domain sets cookies near known trackers, flag as advertising
      if (knownTrackerDomains && knownTrackerDomains.size > 0) {
        return TrackerCategory.ADVERTISING;
      }
    }

    // Tracking-endpoint path patterns — strong signal even without cookies
    if (TRACKING_PATH_PATTERN.test(path)) {
      return TrackerCategory.ADVERTISING;
    }

    return null;
  }

  classify(hostname: string, path = '', options: ClassifyOptions = {}): TrackerClassification {
    const host = hostname.toLowerCase();
    const scannedDomain = options.scannedDomain?.toLowerCase();

    // 1. First-party check (highest priority)
    if (scannedDomain && this.isFirstParty(host, scannedDomain)) {
      return {
        provider: 'First-Party',
        product: 'First-Party Request',
        category: TrackerCategory.FIRST_PARTY,
        confidence: 1.0,
        necessity: Necessity.ESSENTIAL,
        purposeCategory: 'first_party',
        classificationBasis: ClassificationBasis.CATALOG_MATCH,
        confidenceLevel: Confidence.HIGH,
      };
    }

    // 2. Catalog match
    for (const rule of this.rules) {
      if (rule.match(host, path)) {
        return {
          provider: rule.provider,
          product: rule.product,
          category: rule.category,
          confidence: rule.confidence,
          necessity: rule.necessity,
          purposeCategory: rule.purposeCategory,
          classificationBasis: rule.classificationBasis,
          confidenceLevel: rule.confidenceLevel,
        };
      }
    }

    // 3. Context-aware heuristic for unknown third parties
    const inferredCategory = this.inferCategoryFromContext(host, path, options);
    if (inferredCategory) {
      return {
        provider: host,
        product: host,
        category: inferredCategory,
        confidence: 0.6,
        necessity: Necessity.NON_ESSENTIAL,
        purposeCategory: inferredCategory.toLowerCase(),
        classificationBasis: ClassificationBasis.HEURISTIC,
        confidenceLevel: Confidence.MEDIUM,
      };
    }

    // 4. Unknown - conservative fallback
    return {
      provider: host,
      product: host,
      category: TrackerCategory.UNKNOWN,
      confidence: 0,
      necessity: Necessity.UNKNOWN,
      purposeCategory: 'unknown',
      classificationBasis: ClassificationBasis.HEURISTIC,
      confidenceLevel: Confidence.LOW,
    };
  }

  detectionMethod(
    resourceType?: string,
    eventType?: string,
  ): TrackerDetectionMethod {
    if (eventType === 'SCRIPT_DETECTED') return 'SCRIPT';
    switch ((resourceType ?? '').toLowerCase()) {
      case 'fetch':
        return 'FETCH';
      case 'xhr':
        return 'XHR';
      case 'beacon':
        return 'BEACON';
      case 'image':
        return 'IMAGE';
      case 'script':
        return 'SCRIPT';
      default:
        return 'NETWORK_REQUEST';
    }
  }
}