export type SearchEngineType =
  | 'GOOGLE'
  | 'BING'
  | 'BAIDU'
  | 'YANDEX'
  | 'DUCKDUCKGO';

export type DeviceType = 'DESKTOP' | 'MOBILE' | 'TABLET';

export type TrackingStatus = 'ACTIVE' | 'PAUSED' | 'ARCHIVED';

export type CheckFrequency = 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';

export type ProviderStatus =
  | 'SUCCESS'
  | 'RATE_LIMITED'
  | 'AUTH_ERROR'
  | 'INVALID_REQUEST'
  | 'QUOTA_EXCEEDED'
  | 'TIMEOUT'
  | 'TEMPORARY_ERROR'
  | 'PROVIDER_UNAVAILABLE'
  | 'NOT_CONFIGURED'
  | 'PARTIAL_SUCCESS';

export type SerpFeatureType =
  | 'FEATURED_SNIPPET'
  | 'PEOPLE_ALSO_ASK'
  | 'LOCAL_PACK'
  | 'KNOWLEDGE_PANEL'
  | 'IMAGE_PACK'
  | 'VIDEO_PACK'
  | 'NEWS_PACK'
  | 'SHOPPING_PACK'
  | 'TOP_STORIES'
  | 'RECIPE_PACK'
  | 'SITELINKS'
  | 'TWITTER'
  | 'FAQ'
  | 'RELATED_SEARCHES'
  | 'ANSWER_BOX';

export type ContentCoverageStatus =
  | 'COVERED'
  | 'PARTIALLY_COVERED'
  | 'NOT_DETECTED'
  | 'UNCERTAIN';

export type SearchIntent =
  | 'INFORMATIONAL'
  | 'COMMERCIAL'
  | 'TRANSACTIONAL'
  | 'NAVIGATIONAL'
  | 'LOCAL'
  | 'UNKNOWN';

export type GscConnectionStatus =
  | 'NOT_CONNECTED'
  | 'CONNECTED'
  | 'ERROR'
  | 'EXPIRED';

export type GscPropertyType = 'URL_PREFIX' | 'DOMAIN';

export type SearchAppearance =
  | 'WEB'
  | 'IMAGE'
  | 'VIDEO'
  | 'NEWS'
  | 'SHOPPING'
  | 'MAP'
  | 'OTHER';

export type BacklinkStatus =
  | 'AVAILABLE'
  | 'UNAVAILABLE'
  | 'PROVIDER_NOT_CONFIGURED'
  | 'PROVIDER_ERROR'
  | 'NO_BACKLINKS_RETURNED';

export type DomainType =
  | 'NEWS'
  | 'INDUSTRY_PUBLICATION'
  | 'BLOG'
  | 'DIRECTORY'
  | 'GOVERNMENT'
  | 'EDUCATIONAL'
  | 'FORUM'
  | 'SOCIAL'
  | 'BUSINESS_LISTING'
  | 'UNKNOWN';

export type RankingChangeType =
  | 'NEW'
  | 'IMPROVED'
  | 'DECLINED'
  | 'LOST'
  | 'UNCHANGED';
