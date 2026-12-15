import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/shared/prisma/prisma.module';
import { SeoIntelligenceService } from './services/seo-intelligence.service';
import { SerpNormalizerService } from './services/serp-normalizer.service';
import { RankingAnalyzerService } from './services/ranking-analyzer.service';
import { QuestionAnalyzerService } from './services/question-analyzer.service';
import { KeywordSpecificityService } from './services/keyword-specificity.service';
import { CrawleeWebSearchCrawler } from './research/implementations/crawlee-web-search.provider';
import { CrawleeKeywordDiscoveryService } from './research/implementations/crawlee-keyword-discovery.service';
import { CrawleeBacklinkDiscoveryService } from './research/implementations/crawlee-backlink-discovery.service';
import { CrawleeDigitalPrDiscoveryService } from './research/implementations/crawlee-digital-pr-discovery.service';
import { GoogleSearchConsoleProvider } from './providers/implementations/google-search-console/google-search-console.provider';
import { SeoIntelligenceController } from './seo-intelligence.controller';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, ConfigModule, AuthModule],
  controllers: [SeoIntelligenceController],
  providers: [
    SeoIntelligenceService,
    SerpNormalizerService,
    RankingAnalyzerService,
    QuestionAnalyzerService,
    KeywordSpecificityService,
    CrawleeWebSearchCrawler,
    CrawleeKeywordDiscoveryService,
    CrawleeBacklinkDiscoveryService,
    CrawleeDigitalPrDiscoveryService,
    GoogleSearchConsoleProvider,
  ],
  exports: [SeoIntelligenceService],
})
export class SeoIntelligenceModule {}
