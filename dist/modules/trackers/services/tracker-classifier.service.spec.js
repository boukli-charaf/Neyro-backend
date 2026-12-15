"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _testing = require("@nestjs/testing");
const _trackerclassifierservice = require("./tracker-classifier.service");
const _trackertypes = require("../tracker.types");
describe('TrackerClassifierService', ()=>{
    let service;
    beforeEach(async ()=>{
        const module = await _testing.Test.createTestingModule({
            providers: [
                _trackerclassifierservice.TrackerClassifierService
            ]
        }).compile();
        service = module.get(_trackerclassifierservice.TrackerClassifierService);
    });
    describe('First-party domain matching', ()=>{
        it('should classify same domain as FIRST_PARTY', ()=>{
            const result = service.classify('youchoz.com', '', {
                scannedDomain: 'youchoz.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.FIRST_PARTY);
            expect(result.provider).toBe('First-Party');
            expect(result.confidence).toBe(1.0);
        });
        it('should classify www subdomain as FIRST_PARTY', ()=>{
            const result = service.classify('www.youchoz.com', '', {
                scannedDomain: 'youchoz.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.FIRST_PARTY);
        });
        it('should classify api subdomain as FIRST_PARTY', ()=>{
            const result = service.classify('api.youchoz.com', '', {
                scannedDomain: 'youchoz.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.FIRST_PARTY);
        });
        it('should classify cdn subdomain as FIRST_PARTY', ()=>{
            const result = service.classify('cdn.youchoz.com', '', {
                scannedDomain: 'youchoz.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.FIRST_PARTY);
        });
        it('should handle multi-part TLD (.com.dz)', ()=>{
            const result = service.classify('www.example.com.dz', '', {
                scannedDomain: 'example.com.dz'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.FIRST_PARTY);
        });
        it('should handle multi-part TLD subdomain (.com.dz)', ()=>{
            const result = service.classify('api.example.com.dz', '', {
                scannedDomain: 'example.com.dz'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.FIRST_PARTY);
        });
        it('should handle co.uk TLD', ()=>{
            const result = service.classify('www.example.co.uk', '', {
                scannedDomain: 'example.co.uk'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.FIRST_PARTY);
        });
        it('should handle gov.uk TLD', ()=>{
            const result = service.classify('www.example.gov.uk', '', {
                scannedDomain: 'example.gov.uk'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.FIRST_PARTY);
        });
        it('should NOT classify different domain as FIRST_PARTY', ()=>{
            const result = service.classify('google-analytics.com', '', {
                scannedDomain: 'youchoz.com'
            });
            expect(result.category).not.toBe(_trackertypes.TrackerCategory.FIRST_PARTY);
        });
        it('should NOT classify subdomain of different domain as FIRST_PARTY', ()=>{
            const result = service.classify('analytics.google.com', '', {
                scannedDomain: 'youchoz.com'
            });
            expect(result.category).not.toBe(_trackertypes.TrackerCategory.FIRST_PARTY);
        });
    });
    describe('Infrastructure category', ()=>{
        it('should classify Cloudflare as INFRASTRUCTURE', ()=>{
            const result = service.classify('cloudflare.com', '', {
                scannedDomain: 'example.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.INFRASTRUCTURE);
            expect(result.necessity).toBe(_trackertypes.Necessity.ESSENTIAL);
        });
        it('should classify Google Fonts as INFRASTRUCTURE', ()=>{
            const result = service.classify('fonts.googleapis.com', '', {
                scannedDomain: 'example.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.INFRASTRUCTURE);
        });
        it('should classify jsDelivr CDN as INFRASTRUCTURE', ()=>{
            const result = service.classify('cdn.jsdelivr.net', '', {
                scannedDomain: 'example.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.INFRASTRUCTURE);
        });
        it('should classify Font Awesome as INFRASTRUCTURE', ()=>{
            const result = service.classify('fontawesome.com', '', {
                scannedDomain: 'example.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.INFRASTRUCTURE);
        });
        it('should classify Google Maps as MAPS (essential)', ()=>{
            const result = service.classify('maps.googleapis.com', '', {
                scannedDomain: 'example.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.MAPS);
            expect(result.necessity).toBe(_trackertypes.Necessity.ESSENTIAL);
        });
    });
    describe('Tracking categories', ()=>{
        it('should classify Google Analytics as ANALYTICS', ()=>{
            const result = service.classify('google-analytics.com', '', {
                scannedDomain: 'example.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.ANALYTICS);
            expect(result.necessity).toBe(_trackertypes.Necessity.NON_ESSENTIAL);
        });
        it('should classify Meta Pixel as ADVERTISING', ()=>{
            const result = service.classify('connect.facebook.net', '', {
                scannedDomain: 'example.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.ADVERTISING);
            expect(result.necessity).toBe(_trackertypes.Necessity.NON_ESSENTIAL);
        });
        it('should classify Google Tag Manager as ANALYTICS', ()=>{
            const result = service.classify('googletagmanager.com', '', {
                scannedDomain: 'example.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.ANALYTICS);
        });
        it('should classify Google Ads as ADVERTISING', ()=>{
            const result = service.classify('doubleclick.net', '', {
                scannedDomain: 'example.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.ADVERTISING);
        });
    });
    describe('capig.datah04.com heuristic', ()=>{
        it('should classify capig.datah04.com as ADVERTISING (Meta Conversions API)', ()=>{
            const result = service.classify('capig.datah04.com', '', {
                scannedDomain: 'example.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.ADVERTISING);
            expect(result.provider).toBe('Meta');
            expect(result.product).toBe('Conversions API Gateway');
            expect(result.necessity).toBe(_trackertypes.Necessity.NON_ESSENTIAL);
        });
        it('should classify datah04.com as ADVERTISING', ()=>{
            const result = service.classify('datah04.com', '', {
                scannedDomain: 'example.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.ADVERTISING);
        });
    });
    describe('Heuristic for unknown cookie-setters', ()=>{
        it('should classify unknown domain with tracking cookies as ADVERTISING', ()=>{
            const cookiesSetByDomain = new Map();
            cookiesSetByDomain.set('unknown-tracker.com', new Set([
                '_ga',
                '_fbp',
                'cee'
            ]));
            const result = service.classify('unknown-tracker.com', '', {
                scannedDomain: 'example.com',
                cookiesSetByDomain
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.ADVERTISING);
            expect(result.classificationBasis).toBe(_trackertypes.ClassificationBasis.HEURISTIC);
            expect(result.confidenceLevel).toBe(_trackertypes.Confidence.MEDIUM);
        });
        it('should classify unknown domain near known trackers as ADVERTISING', ()=>{
            const result = service.classify('unknown-near-tracker.com', '', {
                scannedDomain: 'example.com',
                knownTrackerDomains: new Set([
                    'google-analytics.com',
                    'connect.facebook.net'
                ])
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.ADVERTISING);
            expect(result.classificationBasis).toBe(_trackertypes.ClassificationBasis.HEURISTIC);
        });
        it('should remain UNKNOWN for unknown domain without context', ()=>{
            const result = service.classify('totally-unknown.com', '', {
                scannedDomain: 'example.com'
            });
            expect(result.category).toBe(_trackertypes.TrackerCategory.UNKNOWN);
            expect(result.necessity).toBe(_trackertypes.Necessity.UNKNOWN);
            expect(result.confidence).toBe(0);
        });
    });
    describe('isFirstParty helper', ()=>{
        it('should return true for same registrable domain', ()=>{
            expect(service.isFirstParty('www.youchoz.com', 'youchoz.com')).toBe(true);
            expect(service.isFirstParty('api.youchoz.com', 'youchoz.com')).toBe(true);
            expect(service.isFirstParty('youchoz.com', 'youchoz.com')).toBe(true);
        });
        it('should return true for multi-part TLD', ()=>{
            expect(service.isFirstParty('www.example.com.dz', 'example.com.dz')).toBe(true);
            expect(service.isFirstParty('api.example.co.uk', 'example.co.uk')).toBe(true);
        });
        it('should return false for different registrable domain', ()=>{
            expect(service.isFirstParty('google-analytics.com', 'youchoz.com')).toBe(false);
            expect(service.isFirstParty('www.google.com', 'youchoz.com')).toBe(false);
        });
    });
});

//# sourceMappingURL=tracker-classifier.service.spec.js.map