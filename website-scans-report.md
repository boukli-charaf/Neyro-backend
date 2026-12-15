# Website Scan Data for User: test charaf (charaf@pairix.digital)

**User ID:** a3c55ed8-efbe-4fdd-8ef8-d309ad580a50
**Created:** 11/12/2026, 01:05:29
**Updated:** 11/12/2026, 01:05:29

---

# Website 1: youchoz.com

**Website ID:** c282df4f-50e5-43bf-8159-45728a58fdd3
**Normalized URL:** https://youchoz.com
**Created:** 11/12/2026, 01:05:37
**Updated:** 11/12/2026, 01:08:45
**Scan Frequency:** OFF
**Business Type:** DIGITAL
**Primary Profile:** ALGERIA
**Markets:** None

---

## Scan 1: 665d204c-a11d-4602-b21b-2e2822b6aa92

**Status:** COMPLETED
**Started:** N/A
**Completed:** 11/12/2026, 01:08:46
**Created:** 11/12/2026, 01:08:40
**Updated:** 11/12/2026, 01:08:46
**Scanner Version:** N/A
**Rule Version:** N/A

### Metadata
```json
{
  "errors": [],
  "origin": "https://youchoz.com",
  "browser": {
    "name": "playwright"
  },
  "ownerId": "a3c55ed8-efbe-4fdd-8ef8-d309ad580a50",
  "targetUrl": "https://youchoz.com",
  "assessment": {
    "grade": "F",
    "score": 20,
    "tools": [
      {
        "product": "youchoz.com",
        "category": "UNKNOWN",
        "provider": "youchoz.com",
        "consentRelation": "CONSENT_UNKNOWN"
      },
      {
        "product": "Cloudflare CDN/Security",
        "category": "SECURITY",
        "provider": "Cloudflare",
        "consentRelation": "CONSENT_UNKNOWN"
      },
      {
        "product": "Google Fonts/API",
        "category": "FONTS",
        "provider": "Google",
        "consentRelation": "CONSENT_UNKNOWN"
      }
    ],
    "highCount": 3,
    "toolCount": 3,
    "generatedAt": "2026-12-11T00:08:43.270Z",
    "consentState": "NOT_GIVEN",
    "scoreVersion": "v1",
    "basedOnScanId": "665d204c-a11d-4602-b21b-2e2822b6aa92",
    "criticalCount": 1,
    "bannerDetected": false,
    "consentVerdict": "NO_BANNER",
    "violationCount": 4
  },
  "lastEventAt": null,
  "eventsFailed": 0,
  "consentVerdict": "NO_BANNER",
  "eventsReceived": 0,
  "consentEvidence": {
    "bannerDetected": false,
    "trackersUnknown": 3,
    "trackersBeforeConsent": 0
  },
  "eventsProcessed": 0,
  "extensionVersion": "server",
  "clientCompletedAt": null
}
```

### Progress
```json
{
  "stages": [
    {
      "key": "browser_start",
      "label": "Starting a clean browser",
      "detail": "Browser ready",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "startedAt": "2026-12-11T00:08:40.467Z",
      "finishedAt": "2026-12-11T00:08:40.475Z"
    },
    {
      "key": "page_load",
      "label": "Loading your website",
      "detail": "Website loaded",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "startedAt": "2026-12-11T00:08:40.544Z",
      "finishedAt": "2026-12-11T00:08:43.019Z"
    },
    {
      "key": "consent_banner",
      "label": "Checking your cookie banner",
      "detail": "No cookie banner found",
      "status": "done",
      "section": "consent",
      "severity": "warn",
      "startedAt": "2026-12-11T00:08:43.027Z",
      "finishedAt": "2026-12-11T00:08:43.074Z"
    },
    {
      "key": "consent_before",
      "label": "Testing what runs before a visitor chooses",
      "detail": "0 cookies before a choice",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "startedAt": "2026-12-11T00:08:43.079Z",
      "finishedAt": "2026-12-11T00:08:43.090Z"
    },
    {
      "key": "consent_accept",
      "label": "Testing what happens after \"Accept\"",
      "detail": "No banner to accept",
      "status": "skipped",
      "section": "consent",
      "severity": null,
      "finishedAt": "2026-12-11T00:08:43.093Z"
    },
    {
      "key": "consent_reject",
      "label": "Testing what happens after \"Reject\"",
      "detail": "No banner to reject",
      "status": "skipped",
      "section": "consent",
      "severity": null,
      "finishedAt": "2026-12-11T00:08:43.097Z"
    },
    {
      "key": "trackers_cookies",
      "label": "Identifying trackers and cookies",
      "detail": "0 cookies · 34 requests",
      "status": "done",
      "section": "consent",
      "severity": "warn",
      "startedAt": "2026-12-11T00:08:43.137Z",
      "finishedAt": "2026-12-11T00:08:43.273Z"
    },
    {
      "key": "trust_signals",
      "label": "Checking policies, phone and address",
      "detail": "Trust signals checked",
      "status": "done",
      "section": "trust",
      "severity": "ok",
      "startedAt": "2026-12-11T00:08:43.279Z",
      "finishedAt": "2026-12-11T00:08:46.011Z"
    },
    {
      "key": "score",
      "label": "Calculating your score",
      "detail": "Score ready",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "finishedAt": "2026-12-11T00:08:43.276Z"
    },
    {
      "key": "compare",
      "label": "Comparing with your last scan",
      "detail": "Compared",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "startedAt": "2026-12-11T00:08:46.014Z",
      "finishedAt": "2026-12-11T00:08:46.069Z"
    }
  ],
  "percent": 100,
  "startedAt": "2026-12-11T00:08:40.463Z",
  "currentStage": null
}
```

### Events (57)
- **NETWORK_REQUEST** at 11/12/2026, 01:08:40 (85ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/","frameUrl":"about:blank","hostname":"youchoz.com","initiator":"about:blank","isThirdParty":false,"resourceType":"document"}
- **NETWORK_REQUEST** at 11/12/2026, 01:08:40 (466ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css","frameUrl":"https://youchoz.com/","hostname":"cdnjs.cloudflare.com","initiator":"https://youchoz.com/","isThirdParty"... [truncated]
- **NETWORK_REQUEST** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/styles-WM2ZPWFP.css","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"stylesheet"}
- **NETWORK_REQUEST** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-UPGNUUGM.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-UPGNUUGM.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-P3F3FGX7.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-P3F3FGX7.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-IH2Q35XW.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-IH2Q35XW.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-ZCGQON4O.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-ZCGQON4O.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-QAVM3GOA.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-QAVM3GOA.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-OYSM6M66.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:08:40 (505ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-OYSM6M66.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:08:40 (506ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-MQDISILO.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:08:40 (506ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-MQDISILO.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:08:40 (506ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-QZP6CYU2.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:08:40 (506ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-QZP6CYU2.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:08:40 (506ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-QYLGVA6V.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
... and 37 more events

### Trackers (3)
- **youchoz.com / youchoz.com** (UNKNOWN)
  - First Seen: 11/12/2026, 01:08:40
  - Triggered: 11/12/2026, 01:08:41
  - Request Count: 51
  - Consent Relation: CONSENT_UNKNOWN
- **Cloudflare / Cloudflare CDN/Security** (SECURITY)
  - First Seen: 11/12/2026, 01:08:40
  - Triggered: 11/12/2026, 01:08:41
  - Request Count: 3
  - Consent Relation: CONSENT_UNKNOWN
- **Google / Google Fonts/API** (FONTS)
  - First Seen: 11/12/2026, 01:08:41
  - Triggered: 11/12/2026, 01:08:41
  - Request Count: 1
  - Consent Relation: CONSENT_UNKNOWN

### Cookies (0)
No cookies recorded.

### Consent Events (0)
No consent events recorded.

### Findings (7)
- **AL-01** [LOW] - Third-party services and trackers observed
  - Third-party services and trackers were observed contacting external domains during the scan.
  - Profile: ALGERIA, Criterion: AL-01
  - Status: OBSERVED, Needs Legal Validation: true
  - Confidence: HIGH
  - Detected: 11/12/2026, 01:08:40
- **AL-03** [MEDIUM] - Third-party providers likely operating outside Algeria
  - Non-essential third-party providers were observed that, based on their known headquarters, likely operate servers outside Algeria.
  - Profile: ALGERIA, Criterion: AL-03
  - Status: REVIEW_RECOMMENDED, Needs Legal Validation: true
  - Confidence: LOW
  - Detected: 11/12/2026, 01:08:40
- **AL-09** [MEDIUM] - Visible privacy contact
  - No dedicated privacy contact (email address or contact form) was found on the site.
  - Profile: ALGERIA, Criterion: AL-09
  - Status: REVIEW_RECOMMENDED, Needs Legal Validation: true
  - Confidence: MEDIUM
  - Detected: 11/12/2026, 01:08:40
- **NO_CONSENT_MECHANISM** [CRITICAL] - No consent mechanism offered
  - The site loaded trackers but offered no consent banner or privacy choice. There is no way to grant or deny consent before tracking starts.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:08:43
- **TRACKING_WITHOUT_CONSENT** [HIGH] - Tracking by youchoz.com / youchoz.com without consent
  - A tracking request from youchoz.com / youchoz.com was observed even though no consent mechanism was present on the page.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:08:40
- **TRACKING_WITHOUT_CONSENT** [HIGH] - Tracking by Cloudflare / Cloudflare CDN/Security without consent
  - A tracking request from Cloudflare / Cloudflare CDN/Security was observed even though no consent mechanism was present on the page.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:08:40
- **TRACKING_WITHOUT_CONSENT** [HIGH] - Tracking by Google / Google Fonts/API without consent
  - A tracking request from Google / Google Fonts/API was observed even though no consent mechanism was present on the page.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:08:41

### Scan Summary
- **Privacy Score:** 20
- **Grade:** F
- **Tracker Count:** 3
- **Cookie Count:** 0
- **Finding Count:** 4
- **Critical:** 1, **High:** 3, **Medium:** 0, **Low:** 0
- **Consent State:** NOT_GIVEN
- **Summary:** Overall score 34/100 (Grade F). Privacy: 20, Trust: N/A, SEO: 67, Tracking: 0, Consent: 45.
- **Score Version:** 2.0.0
- **Composite Score:** 34
- **Composite Grade:** F

### Legal Pages (2)
- **TERMS_CONDITIONS** - https://youchoz.com/usage-conditions
  - Confidence: 1, Source: business-legitimacy
  - Title: N/A, HTTP Status: 200
  - Final URL: https://youchoz.com/usage-conditions
- **COOKIE_POLICY** - https://youchoz.com/privacy
  - Confidence: 1, Source: business-legitimacy
  - Title: N/A, HTTP Status: 200
  - Final URL: https://youchoz.com/privacy

### Form Observations (0)
No form observations.

### Third Party Observations (0)
No third party observations.

### Privacy Claims (0)
No privacy claims.

### Privacy Consistency Findings (0)
No privacy consistency findings.

### SEO History Snapshots (0)
No SEO history snapshots.

### SEO Redirect Records (0)
No SEO redirect records.

### Business Signals (9)
- **PRIVACY_POLICY** [NOT_FOUND] - N/A
  - Detected: 11/12/2026, 01:08:45
- **TERMS** [FOUND] - https://youchoz.com/usage-conditions
  - Detected: 11/12/2026, 01:08:45
- **COOKIE_POLICY** [FOUND] - https://youchoz.com/privacy
  - Detected: 11/12/2026, 01:08:45
- **REFUND_POLICY** [NOT_FOUND] - N/A
  - Detected: 11/12/2026, 01:08:45
- **CONTACT** [FOUND] - https://youchoz.com/about
  - Detected: 11/12/2026, 01:08:46
- **PHONE** [NOT_FOUND] - N/A
  - Detected: 11/12/2026, 01:08:46
- **ADDRESS** [DIGITAL_BUSINESS] - N/A
  - Detected: 11/12/2026, 01:08:46
- **BUSINESS_EMAIL** [FOUND] - N/A
  - Detected: 11/12/2026, 01:08:46
- **HTTPS** [FOUND] - https://youchoz.com
  - Detected: 11/12/2026, 01:08:46

### Scan Snapshot
```json
{
  "seo": {
    "pages": [
      {
        "slug": "/annonces/location-villa/bejaia",
        "title": "Annonces location villa à Béjaïa | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/blida",
        "title": "Annonces location villa à Blida | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/tizi-ouzou",
        "title": "Annonces location villa à Tizi Ouzou | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/batna",
        "title": "Annonces location villa à Batna | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/tlemcen",
        "title": "Annonces location villa à Tlemcen | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/alger",
        "title": "Annonces location villa à Alger | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/oran",
        "title": "Annonces location villa à Oran | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/annaba",
        "title": "Annonces location villa à Annaba | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/constantine",
        "title": "Annonces location villa à Constantine | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/skikda",
        "title": "Annonces location villa à Skikda | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/tipaza",
        "title": "Annonces location villa à Tipaza | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/boumerdes",
        "title": "Annonces location villa à Boumerdès | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/jijel",
        "title": "Annonces location villa à Jijel | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-villa/setif",
        "title": "Annonces location villa à Sétif | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-bungalow/batna",
        "title": "Annonces location bungalow à Batna | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-bungalow/blida",
        "title": "Annonces location bungalow à Blida | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-bungalow/bejaia",
        "title": "Annonces location bungalow à Béjaïa | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-bungalow/tlemcen",
        "title": "Annonces location bungalow à Tlemcen | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-bungalow/tizi-ouzou",
        "title": "Annonces location bungalow à Tizi Ouzou | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-bungalow/alger",
        "title": "Annonces location bungalow à Alger | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-bungalow/annaba",
        "title": "Annonces location bungalow à Annaba | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-bungalow/oran",
        "title": "Annonces location bungalow à Oran | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-bungalow/skikda",
        "title": "Annonces location bungalow à Skikda | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-bungalow/boumerdes",
        "title": "Annonces location bungalow à Boumerdès | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-bungalow/constantine",
        "title": "Annonces location bungalow à Constantine | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/location-bungalow/setif",
        "title": "Annonces location bungalow à Sétif | Youchoz",
        "status": 200,
        "hasDescription": false
      },
      {
        "slug": "/annonces/loc
```

### Scan Evidence
**Observed:** 11/12/2026, 01:08:40
**Phases Run:** A
**Scanner Version:** 1.0.0
**Resources:** 55
**Cookies:** 0
**Technologies:** 3
**Banner:** {"detected":false,"cmpVendor":null,"acceptButtonFound":false,"rejectButtonFound":false,"rejectOnFirstLayer":false,"settingsButtonFound":false}
**Forms:** 0
**PII Indicators:** 0
**Policy Contact:** {"language":"en","privacyContact":null,"mentionsCookies":false,"mentionsPurposes":false,"privacyPolicyUrl":null,"mentionsThirdParties":false,"mentionsDataCollected":false,"mentionsVisitorRights":false

### Evaluation Result
**Profile:** ALGERIA
**Evaluated:** 11/12/2026, 01:08:43
**Findings:** 3 findings

- **Third-party services and trackers observed** [OBSERVED] - AL-01
  - Third-party services and trackers were observed contacting external domains during the scan.
  - Recommendation: Document all third-party services in your privacy policy. List their purposes, data collected, and whether they are essential for site operation.
  - Needs Legal Validation: true, Confidence: HIGH
  - Affected Resources: 4
- **Third-party providers likely operating outside Algeria** [REVIEW_RECOMMENDED] - AL-03
  - Non-essential third-party providers were observed that, based on their known headquarters, likely operate servers outside Algeria.
  - Recommendation: Identify which observed providers may receive personal data. Verify whether data transfer authorization from the ANPDP is needed. Consider using local/EU-based alternatives where possible.
  - Needs Legal Validation: true, Confidence: LOW
  - Affected Resources: 51
- **Visible privacy contact** [REVIEW_RECOMMENDED] - AL-09
  - No dedicated privacy contact (email address or contact form) was found on the site.
  - Recommendation: Add a dedicated privacy contact email (e.g., privacy@yourdomain.com) or a privacy-specific contact form. Link it in your privacy policy and footer.
  - Needs Legal Validation: true, Confidence: MEDIUM
  - Affected Resources: 0

---
## Scan 2: 58596fc7-1abb-492b-a943-e14c68381409

**Status:** COMPLETED
**Started:** N/A
**Completed:** 11/12/2026, 01:05:54
**Created:** 11/12/2026, 01:05:46
**Updated:** 11/12/2026, 01:07:53
**Scanner Version:** N/A
**Rule Version:** N/A

### Metadata
```json
{
  "completedAt": "2026-12-11T00:07:53.358Z"
}
```

### Progress
```json
{
  "stages": [
    {
      "key": "browser_start",
      "label": "Starting a clean browser",
      "detail": "Browser ready",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "startedAt": "2026-12-11T00:05:46.944Z",
      "finishedAt": "2026-12-11T00:05:46.958Z"
    },
    {
      "key": "page_load",
      "label": "Loading your website",
      "detail": "Website loaded",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "startedAt": "2026-12-11T00:05:47.021Z",
      "finishedAt": "2026-12-11T00:05:52.018Z"
    },
    {
      "key": "consent_banner",
      "label": "Checking your cookie banner",
      "detail": "No cookie banner found",
      "status": "done",
      "section": "consent",
      "severity": "warn",
      "startedAt": "2026-12-11T00:05:52.026Z",
      "finishedAt": "2026-12-11T00:05:52.087Z"
    },
    {
      "key": "consent_before",
      "label": "Testing what runs before a visitor chooses",
      "detail": "0 cookies before a choice",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "startedAt": "2026-12-11T00:05:52.092Z",
      "finishedAt": "2026-12-11T00:05:52.103Z"
    },
    {
      "key": "consent_accept",
      "label": "Testing what happens after \"Accept\"",
      "detail": "No banner to accept",
      "status": "skipped",
      "section": "consent",
      "severity": null,
      "finishedAt": "2026-12-11T00:05:52.106Z"
    },
    {
      "key": "consent_reject",
      "label": "Testing what happens after \"Reject\"",
      "detail": "No banner to reject",
      "status": "skipped",
      "section": "consent",
      "severity": null,
      "finishedAt": "2026-12-11T00:05:52.108Z"
    },
    {
      "key": "trackers_cookies",
      "label": "Identifying trackers and cookies",
      "detail": "0 cookies · 34 requests",
      "status": "done",
      "section": "consent",
      "severity": "warn",
      "startedAt": "2026-12-11T00:05:52.142Z",
      "finishedAt": "2026-12-11T00:05:52.308Z"
    },
    {
      "key": "trust_signals",
      "label": "Checking policies, phone and address",
      "detail": "Trust signals checked",
      "status": "done",
      "section": "trust",
      "severity": "ok",
      "finishedAt": "2026-12-11T00:05:54.896Z"
    },
    {
      "key": "score",
      "label": "Calculating your score",
      "detail": "Score ready",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "finishedAt": "2026-12-11T00:05:52.312Z"
    },
    {
      "key": "compare",
      "label": "Comparing with your last scan",
      "detail": "Compared",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "startedAt": "2026-12-11T00:05:54.899Z",
      "finishedAt": "2026-12-11T00:07:53.347Z"
    }
  ],
  "percent": 100,
  "startedAt": "2026-12-11T00:05:46.910Z",
  "currentStage": null
}
```

### Events (57)
- **NETWORK_REQUEST** at 11/12/2026, 01:05:47 (118ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/","frameUrl":"about:blank","hostname":"youchoz.com","initiator":"about:blank","isThirdParty":false,"resourceType":"document"}
- **NETWORK_REQUEST** at 11/12/2026, 01:05:49 (3054ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-UPGNUUGM.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:05:49 (3054ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-UPGNUUGM.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:05:49 (3054ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-P3F3FGX7.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:05:49 (3054ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-P3F3FGX7.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:05:49 (3054ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-IH2Q35XW.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:05:49 (3054ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-IH2Q35XW.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:05:49 (3054ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-ZCGQON4O.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:05:49 (3054ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-ZCGQON4O.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:05:49 (3054ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-QAVM3GOA.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:05:49 (3054ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-QAVM3GOA.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:05:49 (3055ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-OYSM6M66.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:05:49 (3055ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-OYSM6M66.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:05:49 (3055ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-MQDISILO.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:05:49 (3055ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-MQDISILO.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:05:49 (3055ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-QZP6CYU2.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:05:49 (3055ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-QZP6CYU2.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:05:49 (3055ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-QYLGVA6V.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:05:49 (3055ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://youchoz.com/chunk-QYLGVA6V.js","hostname":"youchoz.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:05:49 (3055ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://youchoz.com/chunk-AHCYXAUG.js","frameUrl":"https://youchoz.com/","hostname":"youchoz.com","initiator":"https://youchoz.com/","isThirdParty":false,"resourceType":"script"}
... and 37 more events

### Trackers (3)
- **youchoz.com / youchoz.com** (UNKNOWN)
  - First Seen: 11/12/2026, 01:05:47
  - Triggered: 11/12/2026, 01:05:50
  - Request Count: 51
  - Consent Relation: CONSENT_UNKNOWN
- **Cloudflare / Cloudflare CDN/Security** (SECURITY)
  - First Seen: 11/12/2026, 01:05:49
  - Triggered: 11/12/2026, 01:05:50
  - Request Count: 3
  - Consent Relation: CONSENT_UNKNOWN
- **Google / Google Fonts/API** (FONTS)
  - First Seen: 11/12/2026, 01:05:49
  - Triggered: 11/12/2026, 01:05:49
  - Request Count: 1
  - Consent Relation: CONSENT_UNKNOWN

### Cookies (0)
No cookies recorded.

### Consent Events (0)
No consent events recorded.

### Findings (7)
- **AL-01** [LOW] - Third-party services and trackers observed
  - Third-party services and trackers were observed contacting external domains during the scan.
  - Profile: ALGERIA, Criterion: AL-01
  - Status: OBSERVED, Needs Legal Validation: true
  - Confidence: HIGH
  - Detected: 11/12/2026, 01:05:46
- **AL-03** [MEDIUM] - Third-party providers likely operating outside Algeria
  - Non-essential third-party providers were observed that, based on their known headquarters, likely operate servers outside Algeria.
  - Profile: ALGERIA, Criterion: AL-03
  - Status: REVIEW_RECOMMENDED, Needs Legal Validation: true
  - Confidence: LOW
  - Detected: 11/12/2026, 01:05:46
- **AL-09** [MEDIUM] - Visible privacy contact
  - No dedicated privacy contact (email address or contact form) was found on the site.
  - Profile: ALGERIA, Criterion: AL-09
  - Status: REVIEW_RECOMMENDED, Needs Legal Validation: true
  - Confidence: MEDIUM
  - Detected: 11/12/2026, 01:05:46
- **NO_CONSENT_MECHANISM** [CRITICAL] - No consent mechanism offered
  - The site loaded trackers but offered no consent banner or privacy choice. There is no way to grant or deny consent before tracking starts.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:05:52
- **TRACKING_WITHOUT_CONSENT** [HIGH] - Tracking by youchoz.com / youchoz.com without consent
  - A tracking request from youchoz.com / youchoz.com was observed even though no consent mechanism was present on the page.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:05:47
- **TRACKING_WITHOUT_CONSENT** [HIGH] - Tracking by Cloudflare / Cloudflare CDN/Security without consent
  - A tracking request from Cloudflare / Cloudflare CDN/Security was observed even though no consent mechanism was present on the page.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:05:49
- **TRACKING_WITHOUT_CONSENT** [HIGH] - Tracking by Google / Google Fonts/API without consent
  - A tracking request from Google / Google Fonts/API was observed even though no consent mechanism was present on the page.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:05:49

### Scan Summary
- **Privacy Score:** 20
- **Grade:** F
- **Tracker Count:** 3
- **Cookie Count:** 0
- **Finding Count:** 4
- **Critical:** 1, **High:** 3, **Medium:** 0, **Low:** 0
- **Consent State:** NOT_GIVEN
- **Summary:** Overall score 14/100 (Grade F). Privacy: 20, Trust: N/A, SEO: N/A, Tracking: 0, Consent: 45.
- **Score Version:** 2.0.0
- **Composite Score:** 14
- **Composite Grade:** F

### Legal Pages (4)
- **TERMS_CONDITIONS** - https://youchoz.com/usage-conditions
  - Confidence: 1, Source: business-legitimacy
  - Title: N/A, HTTP Status: 200
  - Final URL: https://youchoz.com/usage-conditions
- **COOKIE_POLICY** - https://youchoz.com/privacy
  - Confidence: 1, Source: business-legitimacy
  - Title: N/A, HTTP Status: 200
  - Final URL: https://youchoz.com/privacy
- **TERMS_CONDITIONS** - https://youchoz.com/usage-conditions
  - Confidence: 1, Source: business-legitimacy
  - Title: N/A, HTTP Status: 200
  - Final URL: https://youchoz.com/usage-conditions
- **COOKIE_POLICY** - https://youchoz.com/privacy
  - Confidence: 1, Source: business-legitimacy
  - Title: N/A, HTTP Status: 200
  - Final URL: https://youchoz.com/privacy

### Form Observations (0)
No form observations.

### Third Party Observations (0)
No third party observations.

### Privacy Claims (0)
No privacy claims.

### Privacy Consistency Findings (0)
No privacy consistency findings.

### SEO History Snapshots (0)
No SEO history snapshots.

### SEO Redirect Records (0)
No SEO redirect records.

### Business Signals (9)
- **PRIVACY_POLICY** [NOT_FOUND] - N/A
  - Detected: 11/12/2026, 01:05:54
- **TERMS** [FOUND] - https://youchoz.com/usage-conditions
  - Detected: 11/12/2026, 01:05:54
- **COOKIE_POLICY** [FOUND] - https://youchoz.com/privacy
  - Detected: 11/12/2026, 01:05:54
- **REFUND_POLICY** [NOT_FOUND] - N/A
  - Detected: 11/12/2026, 01:05:54
- **CONTACT** [FOUND] - https://youchoz.com/about
  - Detected: 11/12/2026, 01:05:54
- **PHONE** [NOT_FOUND] - N/A
  - Detected: 11/12/2026, 01:05:54
- **ADDRESS** [DIGITAL_BUSINESS] - N/A
  - Detected: 11/12/2026, 01:05:54
- **BUSINESS_EMAIL** [FOUND] - N/A
  - Detected: 11/12/2026, 01:05:54
- **HTTPS** [FOUND] - https://youchoz.com
  - Detected: 11/12/2026, 01:05:54

### Scan Snapshot
```json
{
  "seo": null,
  "trust": {
    "HTTPS": true,
    "PHONE": false,
    "TERMS": true,
    "ADDRESS": false,
    "CONTACT": true,
    "COOKIE_POLICY": true,
    "BUSINESS_EMAIL": true,
    "PRIVACY_POLICY": false
  },
  "scanId": "58596fc7-1abb-492b-a943-e14c68381409",
  "scores": {
    "grade": "F",
    "overall": 20
  },
  "cookies": [],
  "findings": [
    {
      "type": "AL-01",
      "status": "OPEN",
      "severity": "LOW",
      "fingerprint": "31feff54386b2513e4493dfbe127b4f58bc13977"
    },
    {
      "type": "AL-03",
      "status": "OPEN",
      "severity": "MEDIUM",
      "fingerprint": "353108346ef0380452112e26ed333e459a788526"
    },
    {
      "type": "AL-09",
      "status": "OPEN",
      "severity": "MEDIUM",
      "fingerprint": "6ae62a5c97bd460f50d1203e638aedd84e9b508f"
    },
    {
      "type": "NO_CONSENT_MECHANISM",
      "status": "OPEN",
      "severity": "CRITICAL",
      "fingerprint": "c8fb9036187c23cd4a2440f81321e41352d81cea"
    },
    {
      "type": "TRACKING_WITHOUT_CONSENT",
      "status": "OPEN",
      "severity": "HIGH",
      "fingerprint": "cf7bc89b10c01f07c373694b833cb559d9815147"
    },
    {
      "type": "TRACKING_WITHOUT_CONSENT",
      "status": "OPEN",
      "severity": "HIGH",
      "fingerprint": "d7de7da9dcfbf6dcaa2f578eb2767daf590caf57"
    },
    {
      "type": "TRACKING_WITHOUT_CONSENT",
      "status": "OPEN",
      "severity": "HIGH",
      "fingerprint": "477dbd98e466b9f275cf97f6a2aab0b4160a717e"
    }
  ],
  "trackers": [
    {
      "key": "youchoz.com|youchoz.com",
      "domain": "youchoz.com",
      "provider": "youchoz.com",
      "consentRelation": "CONSENT_UNKNOWN"
    },
    {
      "key": "Cloudflare|Cloudflare",
      "domain": "Cloudflare",
      "provider": "Cloudflare",
      "consentRelation": "CONSENT_UNKNOWN"
    },
    {
      "key": "Google|Google",
      "domain": "Google",
      "provider": "Google",
      "consentRelation": "CONSENT_UNKNOWN"
    }
  ],
  "createdAt": "2026-12-11T00:05:46.890Z",
  "consentVerdict": "NO_BANNER"
}
```

### Scan Evidence
**Observed:** 11/12/2026, 01:05:46
**Phases Run:** A
**Scanner Version:** 1.0.0
**Resources:** 55
**Cookies:** 0
**Technologies:** 3
**Banner:** {"detected":false,"cmpVendor":null,"acceptButtonFound":false,"rejectButtonFound":false,"rejectOnFirstLayer":false,"settingsButtonFound":false}
**Forms:** 0
**PII Indicators:** 0
**Policy Contact:** {"language":"en","privacyContact":null,"mentionsCookies":false,"mentionsPurposes":false,"privacyPolicyUrl":null,"mentionsThirdParties":false,"mentionsDataCollected":false,"mentionsVisitorRights":false

### Evaluation Result
**Profile:** ALGERIA
**Evaluated:** 11/12/2026, 01:05:52
**Findings:** 3 findings

- **Third-party services and trackers observed** [OBSERVED] - AL-01
  - Third-party services and trackers were observed contacting external domains during the scan.
  - Recommendation: Document all third-party services in your privacy policy. List their purposes, data collected, and whether they are essential for site operation.
  - Needs Legal Validation: true, Confidence: HIGH
  - Affected Resources: 4
- **Third-party providers likely operating outside Algeria** [REVIEW_RECOMMENDED] - AL-03
  - Non-essential third-party providers were observed that, based on their known headquarters, likely operate servers outside Algeria.
  - Recommendation: Identify which observed providers may receive personal data. Verify whether data transfer authorization from the ANPDP is needed. Consider using local/EU-based alternatives where possible.
  - Needs Legal Validation: true, Confidence: LOW
  - Affected Resources: 51
- **Visible privacy contact** [REVIEW_RECOMMENDED] - AL-09
  - No dedicated privacy contact (email address or contact form) was found on the site.
  - Recommendation: Add a dedicated privacy contact email (e.g., privacy@yourdomain.com) or a privacy-specific contact form. Link it in your privacy policy and footer.
  - Needs Legal Validation: true, Confidence: MEDIUM
  - Affected Resources: 0

---
# Website 2: buyini.com

**Website ID:** 89ef6199-4de8-4846-bb5b-bb3ed3595ddf
**Normalized URL:** https://buyini.com
**Created:** 11/12/2026, 01:09:48
**Updated:** 11/12/2026, 01:10:19
**Scan Frequency:** OFF
**Business Type:** PHYSICAL
**Primary Profile:** ALGERIA
**Markets:** None

---

## Scan 1: 2583e8a2-02ea-4495-8d41-f98f7e95ab6d

**Status:** COMPLETED
**Started:** N/A
**Completed:** 11/12/2026, 01:10:19
**Created:** 11/12/2026, 01:10:11
**Updated:** 11/12/2026, 01:10:19
**Scanner Version:** N/A
**Rule Version:** N/A

### Metadata
```json
{
  "errors": [],
  "origin": "https://buyini.com",
  "browser": {
    "name": "playwright"
  },
  "ownerId": "a3c55ed8-efbe-4fdd-8ef8-d309ad580a50",
  "targetUrl": "https://buyini.com",
  "assessment": {
    "grade": "F",
    "score": 0,
    "tools": [
      {
        "product": "buyini.com",
        "category": "UNKNOWN",
        "provider": "buyini.com",
        "consentRelation": "CONSENT_UNKNOWN"
      },
      {
        "product": "Google Tag Manager",
        "category": "ANALYTICS",
        "provider": "Google",
        "consentRelation": "CONSENT_UNKNOWN"
      },
      {
        "product": "Google Fonts/API",
        "category": "FONTS",
        "provider": "Google",
        "consentRelation": "CONSENT_UNKNOWN"
      },
      {
        "product": "Meta Pixel",
        "category": "ADVERTISING",
        "provider": "Meta",
        "consentRelation": "CONSENT_UNKNOWN"
      },
      {
        "product": "Google Analytics",
        "category": "ANALYTICS",
        "provider": "Google",
        "consentRelation": "CONSENT_UNKNOWN"
      },
      {
        "product": "capig.datah04.com",
        "category": "UNKNOWN",
        "provider": "capig.datah04.com",
        "consentRelation": "CONSENT_UNKNOWN"
      }
    ],
    "highCount": 6,
    "toolCount": 6,
    "generatedAt": "2026-12-11T00:10:14.342Z",
    "consentState": "NOT_GIVEN",
    "scoreVersion": "v1",
    "basedOnScanId": "2583e8a2-02ea-4495-8d41-f98f7e95ab6d",
    "criticalCount": 1,
    "bannerDetected": false,
    "consentVerdict": "NO_BANNER",
    "violationCount": 7
  },
  "lastEventAt": null,
  "eventsFailed": 0,
  "consentVerdict": "NO_BANNER",
  "eventsReceived": 0,
  "consentEvidence": {
    "bannerDetected": false,
    "trackersUnknown": 6,
    "trackersBeforeConsent": 0
  },
  "eventsProcessed": 0,
  "extensionVersion": "server",
  "clientCompletedAt": null
}
```

### Progress
```json
{
  "stages": [
    {
      "key": "browser_start",
      "label": "Starting a clean browser",
      "detail": "Browser ready",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "startedAt": "2026-12-11T00:10:11.236Z",
      "finishedAt": "2026-12-11T00:10:11.247Z"
    },
    {
      "key": "page_load",
      "label": "Loading your website",
      "detail": "Website loaded",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "startedAt": "2026-12-11T00:10:11.315Z",
      "finishedAt": "2026-12-11T00:10:14.076Z"
    },
    {
      "key": "consent_banner",
      "label": "Checking your cookie banner",
      "detail": "No cookie banner found",
      "status": "done",
      "section": "consent",
      "severity": "warn",
      "startedAt": "2026-12-11T00:10:14.081Z",
      "finishedAt": "2026-12-11T00:10:14.149Z"
    },
    {
      "key": "consent_before",
      "label": "Testing what runs before a visitor chooses",
      "detail": "4 cookies before a choice",
      "status": "done",
      "section": "consent",
      "severity": "warn",
      "startedAt": "2026-12-11T00:10:14.156Z",
      "finishedAt": "2026-12-11T00:10:14.172Z"
    },
    {
      "key": "consent_accept",
      "label": "Testing what happens after \"Accept\"",
      "detail": "No banner to accept",
      "status": "skipped",
      "section": "consent",
      "severity": null,
      "finishedAt": "2026-12-11T00:10:14.176Z"
    },
    {
      "key": "consent_reject",
      "label": "Testing what happens after \"Reject\"",
      "detail": "No banner to reject",
      "status": "skipped",
      "section": "consent",
      "severity": null,
      "finishedAt": "2026-12-11T00:10:14.179Z"
    },
    {
      "key": "trackers_cookies",
      "label": "Identifying trackers and cookies",
      "detail": "4 cookies · 26 requests",
      "status": "done",
      "section": "consent",
      "severity": "warn",
      "startedAt": "2026-12-11T00:10:14.210Z",
      "finishedAt": "2026-12-11T00:10:14.345Z"
    },
    {
      "key": "trust_signals",
      "label": "Checking policies, phone and address",
      "detail": "Trust signals checked",
      "status": "done",
      "section": "trust",
      "severity": "ok",
      "startedAt": "2026-12-11T00:10:14.352Z",
      "finishedAt": "2026-12-11T00:10:19.468Z"
    },
    {
      "key": "score",
      "label": "Calculating your score",
      "detail": "Score ready",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "finishedAt": "2026-12-11T00:10:14.348Z"
    },
    {
      "key": "compare",
      "label": "Comparing with your last scan",
      "detail": "Compared",
      "status": "done",
      "section": "consent",
      "severity": "ok",
      "startedAt": "2026-12-11T00:10:19.476Z",
      "finishedAt": "2026-12-11T00:10:19.523Z"
    }
  ],
  "percent": 100,
  "startedAt": "2026-12-11T00:10:11.232Z",
  "currentStage": null
}
```

### Events (40)
- **COOKIE_DETECTED** at 11/12/2026, 01:10:14 (2930ms)
  - Source: N/A, Target: N/A
  - Metadata: {"name":"cee","path":"/events/38ddf27ec1b1da803ef22251faf7a6fca2269d4040df54f801718bf00845347f","domain":".capig.datah04.com","secure":true,"httpOnly":true,"sameSite":"None","expiration":"2027-03-11T0... [truncated]
- **COOKIE_DETECTED** at 11/12/2026, 01:10:14 (2930ms)
  - Source: N/A, Target: N/A
  - Metadata: {"name":"_ga","path":"/","domain":".buyini.com","secure":false,"httpOnly":false,"sameSite":"Lax","expiration":"2028-01-15T00:10:12.554Z","firstParty":true,"observedAt":"2026-12-11T00:10:14.164Z"}
- **COOKIE_DETECTED** at 11/12/2026, 01:10:14 (2930ms)
  - Source: N/A, Target: N/A
  - Metadata: {"name":"_ga_PZL7NSDNM6","path":"/","domain":".buyini.com","secure":false,"httpOnly":false,"sameSite":"Lax","expiration":"2028-01-15T00:10:12.562Z","firstParty":true,"observedAt":"2026-12-11T00:10:14.... [truncated]
- **COOKIE_DETECTED** at 11/12/2026, 01:10:14 (2930ms)
  - Source: N/A, Target: N/A
  - Metadata: {"name":"_fbp","path":"/","domain":".buyini.com","secure":false,"httpOnly":false,"sameSite":"Lax","expiration":"2027-03-11T00:10:13.000Z","firstParty":true,"observedAt":"2026-12-11T00:10:14.164Z"}
- **NETWORK_REQUEST** at 11/12/2026, 01:10:11 (89ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://buyini.com/","frameUrl":"about:blank","hostname":"buyini.com","initiator":"about:blank","isThirdParty":false,"resourceType":"document"}
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (810ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://buyini.com/_astro/a-propos.C3J3HySt.css","frameUrl":"https://buyini.com/","hostname":"buyini.com","initiator":"https://buyini.com/","isThirdParty":false,"resourceType":"stylesheet"}
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (810ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://www.googletagmanager.com/gtag/js?id=G-PZL7NSDNM6","frameUrl":"https://buyini.com/","hostname":"www.googletagmanager.com","initiator":"https://buyini.com/","isThirdParty":true,"resource... [truncated]
- **SCRIPT_DETECTED** at 11/12/2026, 01:10:12 (810ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://www.googletagmanager.com/gtag/js?id=G-PZL7NSDNM6","hostname":"www.googletagmanager.com"}
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (810ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap","frameUrl":... [truncated]
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (841ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://buyini.com/buyini-erp.png","frameUrl":"https://buyini.com/","hostname":"buyini.com","initiator":"https://buyini.com/","isThirdParty":false,"resourceType":"image"}
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (841ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://buyini.com/logos/pairix.svg","frameUrl":"https://buyini.com/","hostname":"buyini.com","initiator":"https://buyini.com/","isThirdParty":false,"resourceType":"image"}
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (842ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://buyini.com/logos/accy.png","frameUrl":"https://buyini.com/","hostname":"buyini.com","initiator":"https://buyini.com/","isThirdParty":false,"resourceType":"image"}
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (842ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://buyini.com/logos/youchoz.webp","frameUrl":"https://buyini.com/","hostname":"buyini.com","initiator":"https://buyini.com/","isThirdParty":false,"resourceType":"image"}
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (1195ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://fonts.gstatic.com/s/poppins/v24/pxiByp8kv8JHgFVrLEj6V1s.ttf","frameUrl":"https://buyini.com/","hostname":"fonts.gstatic.com","initiator":"https://buyini.com/","isThirdParty":true,"reso... [truncated]
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (1196ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://fonts.gstatic.com/s/poppins/v24/pxiByp8kv8JHgFVrLCz7V1s.ttf","frameUrl":"https://buyini.com/","hostname":"fonts.gstatic.com","initiator":"https://buyini.com/","isThirdParty":true,"reso... [truncated]
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (1198ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://fonts.gstatic.com/s/poppins/v24/pxiEyp8kv8JHgFVrFJA.ttf","frameUrl":"https://buyini.com/","hostname":"fonts.gstatic.com","initiator":"https://buyini.com/","isThirdParty":true,"resource... [truncated]
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (1198ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://fonts.gstatic.com/s/poppins/v24/pxiByp8kv8JHgFVrLGT9V1s.ttf","frameUrl":"https://buyini.com/","hostname":"fonts.gstatic.com","initiator":"https://buyini.com/","isThirdParty":true,"reso... [truncated]
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (1198ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://buyini.com/logo_full_black.svg","frameUrl":"https://buyini.com/","hostname":"buyini.com","initiator":"https://buyini.com/","isThirdParty":false,"resourceType":"image"}
- **NETWORK_REQUEST** at 11/12/2026, 01:10:12 (1202ms)
  - Source: N/A, Target: N/A
  - Metadata: {"url":"https://buyini.com/_astro/ContactForm.BeV6pCGj.js","frameUrl":"https://buyini.com/","hostname":"buyini.com","initiator":"https://buyini.com/","isThirdParty":false,"resourceType":"script"}
- **SCRIPT_DETECTED** at 11/12/2026, 01:10:12 (1202ms)
  - Source: N/A, Target: N/A
  - Metadata: {"src":"https://buyini.com/_astro/ContactForm.BeV6pCGj.js","hostname":"buyini.com"}
... and 20 more events

### Trackers (6)
- **buyini.com / buyini.com** (UNKNOWN)
  - First Seen: 11/12/2026, 01:10:11
  - Triggered: 11/12/2026, 01:10:12
  - Request Count: 15
  - Consent Relation: CONSENT_UNKNOWN
- **Google / Google Tag Manager** (ANALYTICS)
  - First Seen: 11/12/2026, 01:10:12
  - Triggered: 11/12/2026, 01:10:12
  - Request Count: 4
  - Consent Relation: CONSENT_UNKNOWN
- **Google / Google Fonts/API** (FONTS)
  - First Seen: 11/12/2026, 01:10:12
  - Triggered: 11/12/2026, 01:10:12
  - Request Count: 7
  - Consent Relation: CONSENT_UNKNOWN
- **Meta / Meta Pixel** (ADVERTISING)
  - First Seen: 11/12/2026, 01:10:12
  - Triggered: 11/12/2026, 01:10:13
  - Request Count: 5
  - Consent Relation: CONSENT_UNKNOWN
- **Google / Google Analytics** (ANALYTICS)
  - First Seen: 11/12/2026, 01:10:12
  - Triggered: 11/12/2026, 01:10:12
  - Request Count: 2
  - Consent Relation: CONSENT_UNKNOWN
- **capig.datah04.com / capig.datah04.com** (UNKNOWN)
  - First Seen: 11/12/2026, 01:10:13
  - Triggered: 11/12/2026, 01:10:13
  - Request Count: 1
  - Consent Relation: CONSENT_UNKNOWN

### Cookies (4)
- **cee** (.capig.datah04.com)
  - Party: Third
  - Secure: true, HttpOnly: true, SameSite: None
  - Expires: 11/03/2027, 00:10:13
  - Consent Relation: CONSENT_UNKNOWN
- **_ga** (.buyini.com)
  - Party: First
  - Secure: false, HttpOnly: false, SameSite: Lax
  - Expires: 15/01/2028, 01:10:12
  - Consent Relation: CONSENT_UNKNOWN
- **_ga_PZL7NSDNM6** (.buyini.com)
  - Party: First
  - Secure: false, HttpOnly: false, SameSite: Lax
  - Expires: 15/01/2028, 01:10:12
  - Consent Relation: CONSENT_UNKNOWN
- **_fbp** (.buyini.com)
  - Party: First
  - Secure: false, HttpOnly: false, SameSite: Lax
  - Expires: 11/03/2027, 00:10:13
  - Consent Relation: CONSENT_UNKNOWN

### Consent Events (0)
No consent events recorded.

### Findings (10)
- **AL-01** [LOW] - Third-party services and trackers observed
  - Third-party services and trackers were observed contacting external domains during the scan.
  - Profile: ALGERIA, Criterion: AL-01
  - Status: OBSERVED, Needs Legal Validation: true
  - Confidence: HIGH
  - Detected: 11/12/2026, 01:10:11
- **AL-03** [MEDIUM] - Third-party providers likely operating outside Algeria
  - Non-essential third-party providers were observed that, based on their known headquarters, likely operate servers outside Algeria.
  - Profile: ALGERIA, Criterion: AL-03
  - Status: REVIEW_RECOMMENDED, Needs Legal Validation: true
  - Confidence: LOW
  - Detected: 11/12/2026, 01:10:11
- **AL-09** [MEDIUM] - Visible privacy contact
  - No dedicated privacy contact (email address or contact form) was found on the site.
  - Profile: ALGERIA, Criterion: AL-09
  - Status: REVIEW_RECOMMENDED, Needs Legal Validation: true
  - Confidence: MEDIUM
  - Detected: 11/12/2026, 01:10:11
- **NO_CONSENT_MECHANISM** [CRITICAL] - No consent mechanism offered
  - The site loaded trackers and cookies but offered no consent banner or privacy choice. There is no way to grant or deny consent before tracking starts.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:10:14
- **TRACKING_WITHOUT_CONSENT** [HIGH] - Tracking by buyini.com / buyini.com without consent
  - A tracking request from buyini.com / buyini.com was observed even though no consent mechanism was present on the page.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:10:11
- **TRACKING_WITHOUT_CONSENT** [HIGH] - Tracking by Google / Google Tag Manager without consent
  - A tracking request from Google / Google Tag Manager was observed even though no consent mechanism was present on the page.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:10:12
- **TRACKING_WITHOUT_CONSENT** [HIGH] - Tracking by Google / Google Fonts/API without consent
  - A tracking request from Google / Google Fonts/API was observed even though no consent mechanism was present on the page.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:10:12
- **TRACKING_WITHOUT_CONSENT** [HIGH] - Tracking by Meta / Meta Pixel without consent
  - A tracking request from Meta / Meta Pixel was observed even though no consent mechanism was present on the page.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:10:12
- **TRACKING_WITHOUT_CONSENT** [HIGH] - Tracking by Google / Google Analytics without consent
  - A tracking request from Google / Google Analytics was observed even though no consent mechanism was present on the page.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:10:12
- **TRACKING_WITHOUT_CONSENT** [HIGH] - Tracking by capig.datah04.com / capig.datah04.com without consent
  - A tracking request from capig.datah04.com / capig.datah04.com was observed even though no consent mechanism was present on the page.
  - Profile: N/A, Criterion: N/A
  - Status: N/A, Needs Legal Validation: false
  - Confidence: N/A
  - Detected: 11/12/2026, 01:10:13

### Scan Summary
- **Privacy Score:** 0
- **Grade:** F
- **Tracker Count:** 6
- **Cookie Count:** 4
- **Finding Count:** 7
- **Critical:** 1, **High:** 6, **Medium:** 0, **Low:** 0
- **Consent State:** NOT_GIVEN
- **Summary:** Overall score 14/100 (Grade F). Privacy: 0, Trust: N/A, SEO: N/A, Tracking: 0, Consent: 45.
- **Score Version:** 2.0.0
- **Composite Score:** 14
- **Composite Grade:** F

### Legal Pages (0)
No legal pages discovered.

### Form Observations (0)
No form observations.

### Third Party Observations (0)
No third party observations.

### Privacy Claims (0)
No privacy claims.

### Privacy Consistency Findings (0)
No privacy consistency findings.

### SEO History Snapshots (0)
No SEO history snapshots.

### SEO Redirect Records (0)
No SEO redirect records.

### Business Signals (9)
- **PRIVACY_POLICY** [NOT_FOUND] - N/A
  - Detected: 11/12/2026, 01:10:19
- **TERMS** [NOT_FOUND] - N/A
  - Detected: 11/12/2026, 01:10:19
- **COOKIE_POLICY** [NOT_FOUND] - N/A
  - Detected: 11/12/2026, 01:10:19
- **REFUND_POLICY** [NOT_FOUND] - N/A
  - Detected: 11/12/2026, 01:10:19
- **CONTACT** [FOUND] - https://buyini.com/modules/support-client
  - Detected: 11/12/2026, 01:10:19
- **PHONE** [FOUND_VALID] - N/A
  - Detected: 11/12/2026, 01:10:19
- **ADDRESS** [FOUND] - N/A
  - Detected: 11/12/2026, 01:10:19
- **BUSINESS_EMAIL** [FOUND] - N/A
  - Detected: 11/12/2026, 01:10:19
- **HTTPS** [FOUND] - https://buyini.com
  - Detected: 11/12/2026, 01:10:19

### Scan Snapshot
```json
{
  "seo": null,
  "trust": {
    "HTTPS": true,
    "PHONE": true,
    "TERMS": false,
    "ADDRESS": true,
    "CONTACT": true,
    "COOKIE_POLICY": false,
    "BUSINESS_EMAIL": true,
    "PRIVACY_POLICY": false
  },
  "scanId": "2583e8a2-02ea-4495-8d41-f98f7e95ab6d",
  "scores": {
    "grade": "F",
    "overall": 0
  },
  "cookies": [
    "cee",
    "_ga",
    "_ga_PZL7NSDNM6",
    "_fbp"
  ],
  "findings": [
    {
      "type": "AL-01",
      "status": "OPEN",
      "severity": "LOW",
      "fingerprint": "f90183776ff2156642a384a9a79994faf0880edd"
    },
    {
      "type": "AL-03",
      "status": "OPEN",
      "severity": "MEDIUM",
      "fingerprint": "93681d71742d569913a5301d31acaceeeeb1f5af"
    },
    {
      "type": "AL-09",
      "status": "OPEN",
      "severity": "MEDIUM",
      "fingerprint": "900cda95572bf6f5a59512608d348499aa7bef7e"
    },
    {
      "type": "NO_CONSENT_MECHANISM",
      "status": "OPEN",
      "severity": "CRITICAL",
      "fingerprint": "083b962f7a4d68d08f44eb348316eda982a48f08"
    },
    {
      "type": "TRACKING_WITHOUT_CONSENT",
      "status": "OPEN",
      "severity": "HIGH",
      "fingerprint": "b8df8a18477f22b4c56bb6a88c7a85b6fe351992"
    },
    {
      "type": "TRACKING_WITHOUT_CONSENT",
      "status": "OPEN",
      "severity": "HIGH",
      "fingerprint": "0dcca8c2f02bdf7719674ad4052cb4b93d530fa4"
    },
    {
      "type": "TRACKING_WITHOUT_CONSENT",
      "status": "OPEN",
      "severity": "HIGH",
      "fingerprint": "48c7239241b5392d1083267378a7920d91bac089"
    },
    {
      "type": "TRACKING_WITHOUT_CONSENT",
      "status": "OPEN",
      "severity": "HIGH",
      "fingerprint": "fcf7d5d424c296c6760864706b6b01ebc2685bd1"
    },
    {
      "type": "TRACKING_WITHOUT_CONSENT",
      "status": "OPEN",
      "severity": "HIGH",
      "fingerprint": "6a4b9f303ce57ee4cf924a9af731f75efa1a6063"
    },
    {
      "type": "TRACKING_WITHOUT_CONSENT",
      "status": "OPEN",
      "severity": "HIGH",
      "fingerprint": "00a39b9a6d701bee58dbd9ade1cfb2f46c049f30"
    }
  ],
  "trackers": [
    {
      "key": "buyini.com|buyini.com",
      "domain": "buyini.com",
      "provider": "buyini.com",
      "consentRelation": "CONSENT_UNKNOWN"
    },
    {
      "key": "Google|Google",
      "domain": "Google",
      "provider": "Google",
      "consentRelation": "CONSENT_UNKNOWN"
    },
    {
      "key": "Google|Google",
      "domain": "Google",
      "provider": "Google",
      "consentRelation": "CONSENT_UNKNOWN"
    },
    {
      "key": "Meta|Meta",
      "domain": "Meta",
      "provider": "Meta",
      "consentRelation": "CONSENT_UNKNOWN"
    },
    {
      "key": "Google|Google",
      "domain": "Google",
      "provider": "Google",
      "consentRelation": "CONSENT_UNKNOWN"
    },
    {
      "key": "capig.datah04.com|capig.datah04.com",
      "domain": "capig.datah04.com",
      "provider": "capig.datah04.com",
      "consentRelation": "CONSENT_UNKNOWN"
    }
  ],
  "createdAt": "2026-12-11T00:10:11.220Z",
  "consentVerdict": "NO_BANNER"
}
```

### Scan Evidence
**Observed:** 11/12/2026, 01:10:11
**Phases Run:** A
**Scanner Version:** 1.0.0
**Resources:** 34
**Cookies:** 4
**Technologies:** 6
**Banner:** {"detected":false,"cmpVendor":null,"acceptButtonFound":false,"rejectButtonFound":false,"rejectOnFirstLayer":false,"settingsButtonFound":false}
**Forms:** 0
**PII Indicators:** 0
**Policy Contact:** {"language":"en","privacyContact":null,"mentionsCookies":false,"mentionsPurposes":false,"privacyPolicyUrl":null,"mentionsThirdParties":false,"mentionsDataCollected":false,"mentionsVisitorRights":false

### Evaluation Result
**Profile:** ALGERIA
**Evaluated:** 11/12/2026, 01:10:14
**Findings:** 3 findings

- **Third-party services and trackers observed** [OBSERVED] - AL-01
  - Third-party services and trackers were observed contacting external domains during the scan.
  - Recommendation: Document all third-party services in your privacy policy. List their purposes, data collected, and whether they are essential for site operation.
  - Needs Legal Validation: true, Confidence: HIGH
  - Affected Resources: 20
- **Third-party providers likely operating outside Algeria** [REVIEW_RECOMMENDED] - AL-03
  - Non-essential third-party providers were observed that, based on their known headquarters, likely operate servers outside Algeria.
  - Recommendation: Identify which observed providers may receive personal data. Verify whether data transfer authorization from the ANPDP is needed. Consider using local/EU-based alternatives where possible.
  - Needs Legal Validation: true, Confidence: LOW
  - Affected Resources: 27
- **Visible privacy contact** [REVIEW_RECOMMENDED] - AL-09
  - No dedicated privacy contact (email address or contact form) was found on the site.
  - Recommendation: Add a dedicated privacy contact email (e.g., privacy@yourdomain.com) or a privacy-specific contact form. Link it in your privacy policy and footer.
  - Needs Legal Validation: true, Confidence: MEDIUM
  - Affected Resources: 0

---
