import {
  QuestionResearchParams,
  SearchQuestion,
} from '../../types/question.types';

export interface QuestionProvider {
  readonly name: string;
  readonly status: string;

  getQuestions(params: QuestionResearchParams): Promise<SearchQuestion[]>;
  checkConfiguration(): Promise<boolean>;
}
