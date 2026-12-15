# Database Schema - Table Relations for Use Case Diagram

Source: `prisma/schema.prisma` + migrations (`prisma/migrations/`)

## Table List

| # | Table | Description |
|---|-------|-------------|
| 1 | User | Account holder (email, name, password hash) |
| 2 | Website | Tracked website (domain, normalized URL) |
| 3 | Scan | Website scan run (status, timestamps) |
| 4 | ScanEvent | Client-side events captured during a scan |
| 5 | Tracker | Third-party tracker definition |
| 6 | ScanTracker | Tracker detected on a specific scan |
| 7 | Cookie | Cookie definition |
| 8 | ScanCookie | Cookie detected on a specific scan |
| 9 | ConsentEvent | Consent banner / state change event |
| 10 | Finding | Privacy/compliance finding from a scan |
| 11 | ScanSummary | Aggregated scan summary / privacy score |
| 12 | SubscriptionPlan | Subscription plan linked to a user |
| 13 | ComplianceDocument | Compliance policy document (privacy, terms, etc.) |
| 14 | JurisdictionProfile | Jurisdiction / regulatory regime profile |
| 15 | ComplianceRule | Compliance rule definition |
| 16 | LegalPage | Legal page discovered during a scan |
| 17 | FormObservation | Form field observation from a scan |
| 18 | ThirdPartyObservation | Third-party resource observation |
| 19 | PrivacyClaim | Privacy claim extracted from a page |
| 20 | PrivacyConsistencyFinding | Consistency finding between claims and runtime |
| 21 | SeoHistorySnapshot | Historical SEO snapshot per website |
| 22 | SeoRedirectRecord | Redirect record discovered during a scan |
| 23 | TrackedKeyword | Keyword tracked for a website |
| 24 | KeywordRankingSnapshot | Ranking snapshot for a tracked keyword |
| 25 | SerpSnapshot | SERP snapshot for a website keyword |
| 26 | SerpOrganicResult | Organic result within a SERP snapshot |
| 27 | SerpFeature | SERP feature within a SERP snapshot |
| 28 | KeywordIdea | Keyword research idea |
| 29 | SearchQuestion | Search question / people-also-ask |
| 30 | Backlink | Backlink record |
| 31 | ReferringDomain | Referring domain record |
| 32 | DigitalPrMention | Digital PR mention |
| 33 | SearchConsoleConnection | Google Search Console connection |
| 34 | SearchConsoleMetric | Search Console performance metric |
| 35 | SeoExternalData | External SEO data record |
| 36 | SeoContentOpportunity | SEO content opportunity |

## Entity Relationships

### Core Domain

```
User 1 ──N Website      (Website.ownerId → User.id, ON DELETE SET NULL)
User 1 ──1 SubscriptionPlan (SubscriptionPlan.userId → User.id, ON DELETE SET NULL, UNIQUE)

Website 1 ──N Scan         (Scan.websiteId → Website.id, ON DELETE RESTRICT)
Website 1 ──N ComplianceDocument (ComplianceDocument.websiteId → Website.id, ON DELETE CASCADE)
Website 1 ──N JurisdictionProfile (JurisdictionProfile.websiteId → Website.id, ON DELETE CASCADE)
Website 1 ──N SeoHistorySnapshot (SeoHistorySnapshot.websiteId → Website.id, ON DELETE CASCADE)
Website 1 ──N TrackedKeyword (TrackedKeyword.websiteId → Website.id, ON DELETE CASCADE)
Website 1 ──N SerpSnapshot (SerpSnapshot.websiteId → Website.id, ON DELETE CASCADE)
Website 1 ──N KeywordIdea (KeywordIdea.websiteId → Website.id, ON DELETE CASCADE)
Website 1 ──N SearchQuestion (SearchQuestion.websiteId → Website.id, ON DELETE CASCADE)
Website 1 ──N Backlink (Backlink.websiteId → Website.id, ON DELETE CASCADE)
Website 1 ──N ReferringDomain (ReferringDomain.websiteId → Website.id, ON DELETE CASCADE)
Website 1 ──N DigitalPrMention (DigitalPrMention.websiteId → Website.id, ON DELETE CASCADE)
Website 1 ──N SearchConsoleConnection (SearchConsoleConnection.websiteId → Website.id, ON DELETE CASCADE)
Website 1 ──N SearchConsoleMetric (SearchConsoleMetric.websiteId → Website.id, ON DELETE RESTRICT)
Website 1 ──N SeoExternalData (SeoExternalData.websiteId → Website.id, ON DELETE CASCADE)
Website 1 ──N SeoContentOpportunity (SeoContentOpportunity.websiteId → Website.id, ON DELETE CASCADE)

Scan 1 ──N ScanEvent (ScanEvent.scanId → Scan.id, ON DELETE CASCADE)
Scan 1 ──N ScanTracker (ScanTracker.scanId → Scan.id, ON DELETE CASCADE)
Scan 1 ──N ScanCookie (ScanCookie.scanId → Scan.id, ON DELETE CASCADE)
Scan 1 ──N ConsentEvent (ConsentEvent.scanId → Scan.id, ON DELETE CASCADE)
Scan 1 ──N Finding (Finding.scanId → Scan.id, ON DELETE CASCADE)
Scan 1 ──1 ScanSummary (ScanSummary.scanId → Scan.id, ON DELETE CASCADE)
Scan 1 ──N LegalPage (LegalPage.scanId → Scan.id, ON DELETE CASCADE)
Scan 1 ──N FormObservation (FormObservation.scanId → Scan.id, ON DELETE CASCADE)
Scan 1 ──N ThirdPartyObservation (ThirdPartyObservation.scanId → Scan.id, ON DELETE CASCADE)
Scan 1 ──N PrivacyClaim (PrivacyClaim.scanId → Scan.id, ON DELETE CASCADE)
Scan 1 ──N PrivacyConsistencyFinding (PrivacyConsistencyFinding.scanId → Scan.id, ON DELETE CASCADE)
Scan 1 ──N SeoHistorySnapshot (SeoHistorySnapshot.scanId → Scan.id, ON DELETE CASCADE)
Scan 1 ──N SeoRedirectRecord (SeoRedirectRecord.scanId → Scan.id, ON DELETE CASCADE)

Tracker 1 ──N ScanTracker (ScanTracker.trackerId → Tracker.id, ON DELETE RESTRICT)
Cookie 1 ──N ScanCookie (ScanCookie.cookieId → Cookie.id, ON DELETE RESTRICT)

TrackedKeyword 1 ──N KeywordRankingSnapshot (KeywordRankingSnapshot.trackedKeywordId → TrackedKeyword.id, ON DELETE CASCADE)

SerpSnapshot 1 ──N SerpOrganicResult (SerpOrganicResult.serpSnapshotId → SerpSnapshot.id, ON DELETE CASCADE)
SerpSnapshot 1 ──N SerpFeature (SerpFeature.serpSnapshotId → SerpSnapshot.id, ON DELETE CASCADE)

SearchConsoleConnection 1 ──N SearchConsoleMetric (SearchConsoleMetric.connectionId → SearchConsoleConnection.id, ON DELETE CASCADE)
```

## Use Case Diagram Grouping (Suggested Actor → Tables)

### Actor: User / Account Owner
- User
- Website (owned)
- SubscriptionPlan

### Actor: Scanner / Scan Engine
- Scan
- ScanEvent
- ScanTracker
- ScanCookie
- ConsentEvent
- Finding
- ScanSummary
- LegalPage
- FormObservation
- ThirdPartyObservation
- PrivacyClaim
- PrivacyConsistencyFinding
- SeoRedirectRecord

### Actor: Tracker / Cookie Registry
- Tracker
- Cookie

### Actor: Compliance Manager
- ComplianceDocument
- JurisdictionProfile
- ComplianceRule

### Actor: SEO Analyst
- SeoHistorySnapshot
- TrackedKeyword
- KeywordRankingSnapshot
- SerpSnapshot
- SerpOrganicResult
- SerpFeature
- KeywordIdea
- SearchQuestion
- Backlink
- ReferringDomain
- DigitalPrMention
- SearchConsoleConnection
- SearchConsoleMetric
- SeoExternalData
- SeoContentOpportunity

## Mermaid ER Diagram (for visual reference)

```mermaid
erDiagram
    User ||--o{ Website : owns
    User ||--|| SubscriptionPlan : subscribes_to
    Website ||--o{ Scan : has
    Website ||--o{ ComplianceDocument : has
    Website ||--o{ JurisdictionProfile : has
    Website ||--o{ SeoHistorySnapshot : has
    Website ||--o{ TrackedKeyword : has
    Website ||--o{ SerpSnapshot : has
    Website ||--o{ KeywordIdea : has
    Website ||--o{ SearchQuestion : has
    Website ||--o{ Backlink : has
    Website ||--o{ ReferringDomain : has
    Website ||--o{ DigitalPrMention : has
    Website ||--o{ SearchConsoleConnection : has
    Website ||--o{ SearchConsoleMetric : has
    Website ||--o{ SeoExternalData : has
    Website ||--o{ SeoContentOpportunity : has

    Scan ||--o{ ScanEvent : produces
    Scan ||--o{ ScanTracker : produces
    Scan ||--o{ ScanCookie : produces
    Scan ||--o{ ConsentEvent : produces
    Scan ||--o{ Finding : produces
    Scan ||--|| ScanSummary : summarizes
    Scan ||--o{ LegalPage : discovers
    Scan ||--o{ FormObservation : records
    Scan ||--o{ ThirdPartyObservation : records
    Scan ||--o{ PrivacyClaim : extracts
    Scan ||--o{ PrivacyConsistencyFinding : validates
    Scan ||--o{ SeoHistorySnapshot : captures
    Scan ||--o{ SeoRedirectRecord : finds

    Tracker ||--o{ ScanTracker : appears_in
    Cookie ||--o{ ScanCookie : appears_in

    TrackedKeyword ||--o{ KeywordRankingSnapshot : ranks_for
    SerpSnapshot ||--o{ SerpOrganicResult : contains
    SerpSnapshot ||--o{ SerpFeature : contains
    SearchConsoleConnection ||--o{ SearchConsoleMetric : provides
```

## Relationship Summary (FK → PK)

| Child Table | FK Column | Parent Table | Parent PK | On Delete |
|-------------|-----------|--------------|-----------|-----------|
| Website | ownerId | User | id | SET NULL |
| SubscriptionPlan | userId | User | id | SET NULL |
| Scan | websiteId | Website | id | RESTRICT |
| ScanEvent | scanId | Scan | id | CASCADE |
| ScanTracker | scanId | Scan | id | CASCADE |
| ScanTracker | trackerId | Tracker | id | RESTRICT |
| ScanCookie | scanId | Scan | id | CASCADE |
| ScanCookie | cookieId | Cookie | id | RESTRICT |
| ConsentEvent | scanId | Scan | id | CASCADE |
| Finding | scanId | Scan | id | CASCADE |
| ScanSummary | scanId | Scan | id | CASCADE |
| LegalPage | scanId | Scan | id | CASCADE |
| FormObservation | scanId | Scan | id | CASCADE |
| ThirdPartyObservation | scanId | Scan | id | CASCADE |
| PrivacyClaim | scanId | Scan | id | CASCADE |
| PrivacyConsistencyFinding | scanId | Scan | id | CASCADE |
| SeoHistorySnapshot | websiteId | Website | id | CASCADE |
| SeoHistorySnapshot | scanId | Scan | id | CASCADE |
| SeoRedirectRecord | scanId | Scan | id | CASCADE |
| ComplianceDocument | websiteId | Website | id | CASCADE |
| JurisdictionProfile | websiteId | Website | id | CASCADE |
| TrackedKeyword | websiteId | Website | id | CASCADE |
| KeywordRankingSnapshot | trackedKeywordId | TrackedKeyword | id | CASCADE |
| SerpSnapshot | websiteId | Website | id | CASCADE |
| SerpOrganicResult | serpSnapshotId | SerpSnapshot | id | CASCADE |
| SerpFeature | serpSnapshotId | SerpSnapshot | id | CASCADE |
| KeywordIdea | websiteId | Website | id | CASCADE |
| SearchQuestion | websiteId | Website | id | CASCADE |
| Backlink | websiteId | Website | id | CASCADE |
| ReferringDomain | websiteId | Website | id | CASCADE |
| DigitalPrMention | websiteId | Website | id | CASCADE |
| SearchConsoleConnection | websiteId | Website | id | CASCADE |
| SearchConsoleMetric | connectionId | SearchConsoleConnection | id | CASCADE |
| SearchConsoleMetric | websiteId | Website | id | RESTRICT |
| SeoExternalData | websiteId | Website | id | CASCADE |
| SeoContentOpportunity | websiteId | Website | id | CASCADE |
