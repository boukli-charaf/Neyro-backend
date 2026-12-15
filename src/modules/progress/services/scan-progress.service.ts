import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { registryFor } from '../stage-registry';
import {
  ScanProgressData,
  ScanType,
  Severity,
  Stage,
  StageCounts,
} from '../progress.types';

const TERMINAL = new Set(['done', 'failed', 'skipped']);

/**
 * Write-through per-stage progress on Scan.progress (JSON). Percent is derived
 * from stage weights + partial counts of the running stage and is monotonic.
 */
@Injectable()
export class ScanProgressService {
  private readonly logger = new Logger(ScanProgressService.name);

  constructor(private readonly prisma: PrismaService) {}

  private empty(type: ScanType): ScanProgressData {
    const stages: Stage[] = registryFor(type).map((d) => ({
      key: d.key,
      label: d.label,
      section: d.section,
      status: 'pending',
    }));
    return {
      percent: 0,
      currentStage: null,
      startedAt: new Date().toISOString(),
      stages,
    };
  }

  private async read(scanId: string): Promise<ScanProgressData | null> {
    const scan = await this.prisma.scan.findUnique({
      where: { id: scanId },
      select: { progress: true, metadata: true },
    });
    if (!scan) return null;
    return (scan.progress as unknown as ScanProgressData) ?? null;
  }

  private async write(
    scanId: string,
    data: ScanProgressData,
  ): Promise<void> {
    await this.prisma.scan.update({
      where: { id: scanId },
      data: { progress: data as unknown as object },
    });
  }

  /** Recompute percent from stage weights + partial running counts. Monotonic. */
  private computePercent(data: ScanProgressData, type: ScanType): number {
    const defs = registryFor(type);
    const weightOf = new Map(defs.map((d) => [d.key, d.weight]));
    let raw = 0;
    for (const s of data.stages) {
      const w = weightOf.get(s.key) ?? 0;
      if (s.status === 'done' || s.status === 'skipped') raw += w;
      else if (s.status === 'running' && s.counts && s.counts.total > 0) {
        raw += w * Math.min(1, s.counts.done / s.counts.total);
      }
    }
    return Math.max(data.percent ?? 0, Math.round(raw));
  }

  async init(scanId: string, type: ScanType): Promise<void> {
    try {
      await this.write(scanId, this.empty(type));
    } catch (err) {
      this.logger.debug(`progress init failed ${scanId}: ${(err as Error).message}`);
    }
  }

  async start(scanId: string, key: string, type: ScanType): Promise<void> {
    const data = await this.read(scanId);
    if (!data) return;
    const stage = data.stages.find((s) => s.key === key);
    if (!stage || stage.status === 'done' || stage.status === 'skipped') return;
    stage.status = 'running';
    stage.startedAt = new Date().toISOString();
    data.currentStage = key;
    data.percent = this.computePercent(data, type);
    await this.write(scanId, data);
  }

  async complete(
    scanId: string,
    key: string,
    type: ScanType,
    opts: { detail?: string; severity?: Severity; counts?: StageCounts } = {},
  ): Promise<void> {
    const data = await this.read(scanId);
    if (!data) return;
    const stage = data.stages.find((s) => s.key === key);
    if (!stage) return;
    const startedMs = stage.startedAt ? Date.parse(stage.startedAt) : 0;
    stage.status = 'done';
    stage.finishedAt = new Date().toISOString();
    if (opts.detail !== undefined) stage.detail = opts.detail;
    if (opts.severity !== undefined) stage.severity = opts.severity;
    if (opts.counts) stage.counts = opts.counts;
    data.percent = this.computePercent(data, type);
    this.logger.log(
      `stage ${key} done in ${startedMs ? Date.now() - startedMs : '?'}ms`,
    );
    await this.write(scanId, data);
  }

  async skip(scanId: string, key: string, type: ScanType, reason: string): Promise<void> {
    const data = await this.read(scanId);
    if (!data) return;
    const stage = data.stages.find((s) => s.key === key);
    if (!stage || stage.status === 'done') return;
    stage.status = 'skipped';
    stage.finishedAt = new Date().toISOString();
    stage.detail = reason;
    stage.severity = null;
    data.percent = this.computePercent(data, type);
    await this.write(scanId, data);
  }

  async fail(scanId: string, key: string, type: ScanType, reason: string): Promise<void> {
    const data = await this.read(scanId);
    if (!data) return;
    const stage = data.stages.find((s) => s.key === key);
    if (!stage) return;
    stage.status = 'failed';
    stage.finishedAt = new Date().toISOString();
    stage.detail = reason;
    stage.severity = 'bad';
    data.percent = this.computePercent(data, type);
    await this.write(scanId, data);
  }

  async counts(
    scanId: string,
    key: string,
    type: ScanType,
    done: number,
    total: number,
  ): Promise<void> {
    const data = await this.read(scanId);
    if (!data) return;
    const stage = data.stages.find((s) => s.key === key);
    if (!stage || stage.status === 'done') return;
    stage.counts = { done, total };
    data.percent = this.computePercent(data, type);
    await this.write(scanId, data);
  }

  /** Mark the whole scan complete (fills remaining, sets 100%). */
  async finish(scanId: string, type: ScanType): Promise<void> {
    const data = await this.read(scanId);
    if (!data) return;
    for (const s of data.stages) {
      if (s.status === 'pending' || s.status === 'running') {
        s.status = 'done';
        s.finishedAt = s.finishedAt ?? new Date().toISOString();
      }
    }
    data.percent = 100;
    data.currentStage = null;
    await this.write(scanId, data);
  }

  async get(scanId: string): Promise<ScanProgressData | null> {
    return this.read(scanId);
  }
}