"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
function _export(target, all) {
    for(var name in all)Object.defineProperty(target, name, {
        enumerable: true,
        get: Object.getOwnPropertyDescriptor(all, name).get
    });
}
_export(exports, {
    get STAGE_REGISTRY () {
        return STAGE_REGISTRY;
    },
    get registryFor () {
        return registryFor;
    }
});
const STAGE_REGISTRY = {
    consent: [
        {
            key: 'browser_start',
            label: 'Starting a clean browser',
            weight: 5,
            section: 'consent',
            critical: true
        },
        {
            key: 'page_load',
            label: 'Loading your website',
            weight: 15,
            section: 'consent',
            critical: true
        },
        {
            key: 'consent_banner',
            label: 'Checking your cookie banner',
            weight: 10,
            section: 'consent'
        },
        {
            key: 'consent_before',
            label: 'Testing what runs before a visitor chooses',
            weight: 12,
            section: 'consent'
        },
        {
            key: 'consent_accept',
            label: 'Testing what happens after "Accept"',
            weight: 8,
            section: 'consent'
        },
        {
            key: 'consent_reject',
            label: 'Testing what happens after "Reject"',
            weight: 12,
            section: 'consent'
        },
        {
            key: 'tracker_observation',
            label: 'Waiting for trackers to fire',
            weight: 10,
            section: 'consent'
        },
        {
            key: 'trackers_cookies',
            label: 'Identifying trackers and cookies',
            weight: 8,
            section: 'consent'
        },
        {
            key: 'trust_signals',
            label: 'Checking policies, phone and address',
            weight: 8,
            section: 'trust'
        },
        {
            key: 'score',
            label: 'Calculating your score',
            weight: 5,
            section: 'consent'
        },
        {
            key: 'compare',
            label: 'Comparing with your last scan',
            weight: 7,
            section: 'consent'
        }
    ],
    seo: [
        {
            key: 'robots_sitemap',
            label: 'Looking for robots.txt and sitemap.xml',
            weight: 8,
            section: 'seo'
        },
        {
            key: 'discover_pages',
            label: 'Finding all your pages',
            weight: 7,
            section: 'seo'
        },
        {
            key: 'analyze_pages',
            label: 'Analyzing pages',
            weight: 55,
            section: 'seo'
        },
        {
            key: 'onpage_checks',
            label: 'Checking titles, descriptions and headings',
            weight: 10,
            section: 'seo'
        },
        {
            key: 'links_images',
            label: 'Checking links and images',
            weight: 5,
            section: 'seo'
        },
        {
            key: 'score',
            label: 'Calculating your SEO score',
            weight: 8,
            section: 'seo'
        },
        {
            key: 'compare',
            label: 'Comparing with your last scan',
            weight: 7,
            section: 'seo'
        }
    ],
    full: [
        {
            key: 'browser_start',
            label: 'Starting a clean browser',
            weight: 4,
            section: 'consent',
            critical: true
        },
        {
            key: 'page_load',
            label: 'Loading your website',
            weight: 10,
            section: 'consent',
            critical: true
        },
        {
            key: 'consent_banner',
            label: 'Checking your cookie banner',
            weight: 6,
            section: 'consent'
        },
        {
            key: 'consent_before',
            label: 'Testing what runs before a visitor chooses',
            weight: 8,
            section: 'consent'
        },
        {
            key: 'consent_reject',
            label: 'Testing what happens after "Reject"',
            weight: 8,
            section: 'consent'
        },
        {
            key: 'trackers_cookies',
            label: 'Identifying trackers and cookies',
            weight: 6,
            section: 'consent'
        },
        {
            key: 'trust_signals',
            label: 'Checking policies, phone and address',
            weight: 6,
            section: 'trust'
        },
        {
            key: 'robots_sitemap',
            label: 'Looking for robots.txt and sitemap.xml',
            weight: 4,
            section: 'seo'
        },
        {
            key: 'discover_pages',
            label: 'Finding all your pages',
            weight: 4,
            section: 'seo'
        },
        {
            key: 'analyze_pages',
            label: 'Analyzing pages',
            weight: 30,
            section: 'seo'
        },
        {
            key: 'score',
            label: 'Calculating your score',
            weight: 6,
            section: 'consent'
        },
        {
            key: 'compare',
            label: 'Comparing with your last scan',
            weight: 8,
            section: 'consent'
        }
    ]
};
function registryFor(type) {
    return STAGE_REGISTRY[type] ?? STAGE_REGISTRY.consent;
}

//# sourceMappingURL=stage-registry.js.map