import { Injectable, Logger } from '@nestjs/common';
import { JurisdictionProfileRepository } from '../repositories/jurisdiction-profile.repository';

export interface JurisdictionInput {
  websiteId: string;
  name: string;
  regions: string[];
  regulatoryRegimes: string[];
  ruleVersion?: string;
}

@Injectable()
export class JurisdictionProfileService {
  private readonly logger = new Logger(JurisdictionProfileService.name);

  constructor(private readonly repository: JurisdictionProfileRepository) {}

  async setProfile(input: JurisdictionInput) {
    return this.repository.upsertByWebsiteId(input);
  }

  async getProfile(websiteId: string) {
    return this.repository.findActiveByWebsiteId(websiteId);
  }

  async listProfiles(websiteId: string) {
    return this.repository.findByWebsiteId(websiteId);
  }

  async deleteProfile(websiteId: string): Promise<void> {
    await this.repository.deleteByWebsiteId(websiteId);
  }

  getApplicableRules(websiteId: string): string[] {
    return [];
  }
}
