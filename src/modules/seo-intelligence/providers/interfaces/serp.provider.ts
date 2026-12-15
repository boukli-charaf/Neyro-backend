import type {
  SerpSearchParams,
  SerpProviderResponse,
} from '../../types/serp.types';
export type {
  SerpSearchParams,
  SerpProviderResponse,
} from '../../types/serp.types';

export interface SerpProvider {
  readonly name: string;
  readonly status: string;

  search(params: SerpSearchParams): Promise<SerpProviderResponse>;
  checkConfiguration(): Promise<boolean>;
}
