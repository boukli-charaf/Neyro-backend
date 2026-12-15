import {
  BacklinkResearchParams,
  BacklinkProviderResponse,
} from '../../types/backlink.types';

export interface BacklinkProvider {
  readonly name: string;
  readonly status: string;

  getBacklinks(
    params: BacklinkResearchParams,
  ): Promise<BacklinkProviderResponse>;
  checkConfiguration(): Promise<boolean>;
}
