import { Module } from '@nestjs/common';
import { SeoController } from './seo.controller';
import { SeoService } from './seo.service';
import { EnhancedSeoController } from './enhanced-seo.controller';
import {
  GoogleAutocompleteSource,
  KeywordSuggestionService,
} from './services/keyword-suggestion.service';
import { EnhancedKeywordSuggestionService } from './services/enhanced-keyword-suggestion.service';
import { PageDiscoveryService } from './services/page-discovery.service';
import { SeoScanJobService } from './seo-scan-job.service';
import { KeywordSuggestionController } from './keyword-suggestion.controller';
import { LLM_CLIENT } from 'src/shared/llm/llm-client';
import { OpenRouterLlmClient } from 'src/shared/llm/openrouter.client';
import { ENHANCED_LLM_CLIENT } from 'src/shared/llm/enhanced-openrouter.client';
import { EnhancedOpenRouterLlmClient } from 'src/shared/llm/enhanced-openrouter.client';
import { BrowserScannerModule } from 'src/modules/browser-scanner/browser-scanner.module';

@Module({
  imports: [BrowserScannerModule],
  controllers: [SeoController, KeywordSuggestionController, EnhancedSeoController],
  providers: [
    SeoService,
    { provide: 'KeywordSource', useClass: GoogleAutocompleteSource },
    { provide: LLM_CLIENT, useClass: OpenRouterLlmClient },
    { provide: ENHANCED_LLM_CLIENT, useClass: EnhancedOpenRouterLlmClient },
    KeywordSuggestionService,
    EnhancedKeywordSuggestionService,
    PageDiscoveryService,
    SeoScanJobService,
  ],
  exports: [SeoService, SeoScanJobService],
})
export class SeoModule {}
