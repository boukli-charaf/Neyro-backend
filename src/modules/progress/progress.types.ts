export type StageStatus = 'pending' | 'running' | 'done' | 'failed' | 'skipped';
export type Severity = 'ok' | 'warn' | 'bad' | null;
export type ScanType = 'consent' | 'seo' | 'full';
export type Section = 'consent' | 'trust' | 'seo';

export interface StageCounts {
  done: number;
  total: number;
}

export interface Stage {
  key: string;
  label: string;
  section?: Section;
  status: StageStatus;
  startedAt?: string;
  finishedAt?: string;
  detail?: string;
  severity?: Severity;
  counts?: StageCounts;
}

export interface ScanProgressData {
  percent: number;
  currentStage: string | null;
  startedAt: string;
  stages: Stage[];
}

export interface StageDef {
  key: string;
  label: string;
  weight: number;
  section?: Section;
  critical?: boolean;
}