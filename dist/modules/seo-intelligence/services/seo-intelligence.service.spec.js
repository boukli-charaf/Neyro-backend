"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _testing = require("@nestjs/testing");
const _serpnormalizerservice = require("./serp-normalizer.service");
const _rankinganalyzerservice = require("./ranking-analyzer.service");
const _questionanalyzerservice = require("./question-analyzer.service");
describe('SerpNormalizerService', ()=>{
    let service;
    beforeEach(async ()=>{
        const module = await _testing.Test.createTestingModule({
            providers: [
                _serpnormalizerservice.SerpNormalizerService
            ]
        }).compile();
        service = module.get(_serpnormalizerservice.SerpNormalizerService);
    });
    it('should be defined', ()=>{
        expect(service).toBeDefined();
    });
    it('should normalize raw SERP data correctly', ()=>{
        const rawData = {
            items: [
                {
                    type: 'organic',
                    rank_absolute: 1,
                    title: 'Result 1',
                    url: 'https://competitor-a.com',
                    description: 'Snippet 1'
                },
                {
                    type: 'organic',
                    rank_absolute: 2,
                    title: 'Result 2',
                    url: 'https://competitor-b.com',
                    description: 'Snippet 2'
                },
                {
                    type: 'organic',
                    rank_absolute: 4,
                    title: 'Result 4',
                    url: 'https://example.com/services/a',
                    description: 'Snippet 4'
                },
                {
                    type: 'people_also_ask',
                    rank_group: 5,
                    title: 'Question?',
                    url: 'https://example.com'
                }
            ]
        };
        const result = service.normalize(rawData, {
            keyword: 'test keyword',
            searchEngine: 'google',
            location: 'United States',
            language: 'en',
            device: 'desktop'
        });
        expect(result.keyword).toBe('test keyword');
        expect(result.searchEngine).toBe('google');
        expect(result.results).toHaveLength(3);
        expect(result.results[0].position).toBe(1);
        expect(result.results[0].domain).toBe('competitor-a.com');
        expect(result.results[2].position).toBe(4);
        expect(result.results[2].url).toBe('https://example.com/services/a');
        expect(result.features).toHaveLength(1);
        expect(result.features[0].featureType).toBe('PEOPLE_ALSO_ASK');
    });
    it('should mark target domain correctly', ()=>{
        const serp = {
            keyword: 'test',
            searchEngine: 'google',
            location: null,
            language: 'en',
            device: 'desktop',
            searchedAt: new Date(),
            results: [
                {
                    position: 1,
                    url: 'https://competitor-a.com',
                    domain: 'competitor-a.com',
                    isTargetDomain: false
                },
                {
                    position: 4,
                    url: 'https://example.com/services/a',
                    domain: 'example.com',
                    isTargetDomain: false
                }
            ],
            features: [],
            resultCount: 2
        };
        const marked = service.markTargetDomain(serp, 'example.com');
        expect(marked.results[0].isTargetDomain).toBe(false);
        expect(marked.results[1].isTargetDomain).toBe(true);
    });
    it('should find target ranking correctly', ()=>{
        const serp = {
            results: [
                {
                    position: 1,
                    url: 'https://competitor-a.com',
                    domain: 'competitor-a.com'
                },
                {
                    position: 4,
                    url: 'https://example.com/services/a',
                    domain: 'example.com'
                }
            ]
        };
        const ranking = service.findTargetRanking(serp, 'example.com');
        expect(ranking?.found).toBe(true);
        expect(ranking?.position).toBe(4);
        expect(ranking?.url).toBe('https://example.com/services/a');
    });
    it('should return not found when target domain is absent', ()=>{
        const serp = {
            results: [
                {
                    position: 1,
                    url: 'https://competitor-a.com',
                    domain: 'competitor-a.com'
                }
            ]
        };
        const ranking = service.findTargetRanking(serp, 'example.com');
        expect(ranking?.found).toBe(false);
    });
});
describe('RankingAnalyzerService', ()=>{
    let service;
    beforeEach(async ()=>{
        const module = await _testing.Test.createTestingModule({
            providers: [
                _rankinganalyzerservice.RankingAnalyzerService
            ]
        }).compile();
        service = module.get(_rankinganalyzerservice.RankingAnalyzerService);
    });
    it('should detect NEW ranking', ()=>{
        const change = service.analyzeChange(null, {
            position: 8,
            url: 'https://example.com/page',
            found: true
        });
        expect(change.type).toBe('NEW');
        expect(change.currentPosition).toBe(8);
    });
    it('should detect IMPROVED ranking', ()=>{
        const previous = {
            checkedAt: new Date('2026-10-01'),
            position: 18,
            url: 'https://example.com/page',
            found: true
        };
        const change = service.analyzeChange(previous, {
            position: 9,
            url: 'https://example.com/page',
            found: true
        });
        expect(change.type).toBe('IMPROVED');
        expect(change.change).toBe(9);
    });
    it('should detect DECLINED ranking', ()=>{
        const previous = {
            checkedAt: new Date('2026-10-01'),
            position: 5,
            url: 'https://example.com/page',
            found: true
        };
        const change = service.analyzeChange(previous, {
            position: 12,
            url: 'https://example.com/page',
            found: true
        });
        expect(change.type).toBe('DECLINED');
        expect(change.change).toBe(7);
    });
    it('should detect LOST ranking', ()=>{
        const previous = {
            checkedAt: new Date('2026-10-01'),
            position: 5,
            url: 'https://example.com/page',
            found: true
        };
        const change = service.analyzeChange(previous, {
            position: undefined,
            url: undefined,
            found: false
        });
        expect(change.type).toBe('LOST');
    });
    it('should detect UNCHANGED ranking', ()=>{
        const previous = {
            checkedAt: new Date('2026-10-01'),
            position: 10,
            url: 'https://example.com/page',
            found: true
        };
        const change = service.analyzeChange(previous, {
            position: 10,
            url: 'https://example.com/page',
            found: true
        });
        expect(change.type).toBe('UNCHANGED');
        expect(change.change).toBe(0);
    });
    it('should compute history stats correctly', ()=>{
        const snapshots = [
            {
                checkedAt: new Date('2026-10-01'),
                position: 18,
                found: true
            },
            {
                checkedAt: new Date('2026-10-08'),
                position: 15,
                found: true
            },
            {
                checkedAt: new Date('2026-10-15'),
                position: 11,
                found: true
            },
            {
                checkedAt: new Date('2026-10-22'),
                position: 8,
                found: true
            }
        ];
        const stats = service.computeHistoryStats(snapshots);
        expect(stats.currentPosition).toBe(8);
        expect(stats.previousPosition).toBe(11);
        expect(stats.bestPosition).toBe(8);
        expect(stats.worstPosition).toBe(18);
    });
});
describe('QuestionAnalyzerService', ()=>{
    let service;
    beforeEach(async ()=>{
        const module = await _testing.Test.createTestingModule({
            providers: [
                _questionanalyzerservice.QuestionAnalyzerService
            ]
        }).compile();
        service = module.get(_questionanalyzerservice.QuestionAnalyzerService);
    });
    it('should detect COVERED when question matches page content', ()=>{
        const result = service.assessCoverage({
            question: 'How much does a dental implant cost?',
            source: 'test'
        }, {
            title: 'Dental Implant Pricing',
            h1: 'Dental Implant Cost Guide',
            headings: [
                'Pricing Information',
                'Cost Breakdown'
            ],
            bodyText: 'Dental implant costs vary depending on the procedure and materials used. Our pricing starts at $1500.',
            faqQuestions: [],
            schemaTypes: []
        });
        expect(result.status).toBe('COVERED');
        expect(result.confidence).toBeGreaterThan(0.5);
    });
    it('should detect NOT_DETECTED when question has no coverage', ()=>{
        const result = service.assessCoverage({
            question: 'How much does a dental implant cost?',
            source: 'test'
        }, {
            title: 'Contact Us',
            h1: 'Get in Touch',
            headings: [
                'Address',
                'Phone'
            ],
            bodyText: 'Call us or email us for more information.',
            faqQuestions: [],
            schemaTypes: []
        });
        expect(result.status).toBe('NOT_DETECTED');
    });
    it('should detect PARTIALLY_COVERED for partial overlap', ()=>{
        const result = service.assessCoverage({
            question: 'What are the benefits of dental implants?',
            source: 'test'
        }, {
            title: 'Dental Clinic',
            h1: 'Welcome',
            headings: [
                'About Us'
            ],
            bodyText: 'We are a dental clinic. We have experienced dentists.',
            faqQuestions: [],
            schemaTypes: []
        });
        expect(result.status).toBe('PARTIALLY_COVERED');
    });
});

//# sourceMappingURL=seo-intelligence.service.spec.js.map