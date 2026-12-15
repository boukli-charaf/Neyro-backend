import type {
  KeywordIdeasParams,
  KeywordProviderResponse,
} from '../../types/keyword.types';
export type {
  KeywordIdeasParams,
  KeywordProviderResponse,
} from '../../types/keyword.types';

export interface KeywordProvider {
  readonly name: string;
  readonly status: string;

  generateIdeas(params: KeywordIdeasParams): Promise<KeywordProviderResponse>;
  checkConfiguration(): Promise<boolean>;
}
