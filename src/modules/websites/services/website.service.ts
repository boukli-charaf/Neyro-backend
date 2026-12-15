// src/modules/websites/website.service.ts
import { Injectable } from '@nestjs/common';
import { WebsiteRepository } from '../repositories/website.repository';
import { UrlNormalizer } from 'src/shared/utils/url-normalizer';
import { ResolveWebsiteDto } from '../dto/resolve-website.dto';
@Injectable()
export class WebsiteService {
  constructor(private readonly websites: WebsiteRepository) {}

  async resolve(dto: ResolveWebsiteDto) {
    const normalized = UrlNormalizer.normalize(dto.url);
    const website = await this.websites.findOrCreate(
      normalized.hostname,
      normalized.origin,
    );

    return {
      website: {
        id: website.id,
        hostname: website.domain,
        origin: website.normalizedUrl,
      },
    };
  }

  /** Dashboard entry point: register a website owned by the calling user.
   *  Reuses the same normalization/resolution as the extension flow but
   *  persists the owner association so it shows up in "my websites". */
  async addForUser(dto: ResolveWebsiteDto, ownerId: string) {
    const normalized = UrlNormalizer.normalize(dto.url);
    const website = await this.websites.findOrCreateWithOwner(
      normalized.hostname,
      normalized.origin,
      ownerId,
    );

    return {
      id: website.id,
      hostname: website.domain,
      origin: website.normalizedUrl,
      ownerId: website.ownerId,
    };
  }
}
