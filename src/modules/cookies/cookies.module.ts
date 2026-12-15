import { forwardRef, Module } from '@nestjs/common';
import { CookieRepository } from './repositories/cookie.repository';
import { CookieClassifierService } from './services/cookie-classifier.service';
import { CookieService } from './services/cookie.service';
import { CookieController } from './controller/cookie.controller';
import { ScansModule } from '../scans/scans.module';

@Module({
  imports: [forwardRef(() => ScansModule)],
  providers: [CookieRepository, CookieClassifierService, CookieService],
  controllers: [CookieController],
  exports: [CookieRepository, CookieClassifierService, CookieService],
})
export class CookiesModule {}
