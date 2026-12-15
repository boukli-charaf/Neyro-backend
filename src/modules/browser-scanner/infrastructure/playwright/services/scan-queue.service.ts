import {
  Injectable,
  Logger,
  Inject,
  OnModuleInit,
  Optional,
  forwardRef,
} from '@nestjs/common';
import type { BrowserScanner } from 'src/modules/browser-scanner/interfaces/browser-scanner.interface';
import { BROWSER_SCANNER } from 'src/modules/browser-scanner/interfaces/browser-scanner.interface';
import { ScanRepository } from 'src/modules/scans/repositories/scan.repository';
import { ScanStatus } from 'src/modules/scans/utils/scan.constants';
import { Scan } from '@prisma/client';
import { BrowserScanResult } from 'src/modules/browser-scanner/types/scan-observation.types';
import { ScanProgressService } from 'src/modules/progress/services/scan-progress.service';

const SCAN_CONCURRENCY = 3;
/** Overall wall-clock budget for a single browser scan (env-overridable).
 *  45s was too tight for heavy sites (consent interaction + reload phases). */
const SCAN_TIMEOUT_MS = Number(process.env.SCAN_TIMEOUT_MS ?? 90_000);
/** A single transient retry before the scan is marked FAILED. */
const SCAN_MAX_ATTEMPTS = Number(process.env.SCAN_MAX_ATTEMPTS ?? 2);

export abstract class AnalysisPipelineService {
  abstract processObservations(
    scan: Scan,
    result: BrowserScanResult,
  ): Promise<void>;
}

@Injectable()
export class ScanQueueService implements OnModuleInit {
  private readonly logger = new Logger(ScanQueueService.name);
  private readonly concurrency = SCAN_CONCURRENCY;
  private running = 0;
  private readonly queue: Array<() => Promise<void>> = [];

  constructor(
    @Inject(BROWSER_SCANNER) private readonly scanner: BrowserScanner,
    @Inject(forwardRef(() => ScanRepository))
    private readonly scans: ScanRepository,
    @Optional() private readonly analysisPipeline?: AnalysisPipelineService,
    @Optional() private readonly progress?: ScanProgressService,
  ) {}

  /** The queue is in-memory: scans left PENDING/RUNNING/PROCESSING by a
   *  previous process are orphaned forever. Fail them on boot so they stop
   *  blocking new scans and stop polling UIs. */
  async onModuleInit(): Promise<void> {
    try {
      const orphans = await this.scans.findActive();
      for (const scan of orphans) {
        await this.scans.updateStatus(scan.id, ScanStatus.FAILED, {
          newError: {
            code: 'SCAN_INTERRUPTED',
            message: 'Scan was interrupted by a server restart',
            timestamp: new Date().toISOString(),
          },
        });
      }
      if (orphans.length > 0) {
        this.logger.warn(
          `Marked ${orphans.length} orphaned scan(s) as FAILED after restart`,
        );
      }
    } catch (err) {
      this.logger.warn(
        `Orphan scan sweep failed: ${(err as Error).message}`,
      );
    }
  }

  async enqueueAnalysis(scanId: string): Promise<void> {
    this.queue.push(() => this.runScan(scanId));
    this.drain();
  }

  private drain(): void {
    while (this.running < this.concurrency && this.queue.length > 0) {
      const task = this.queue.shift()!;
      this.running++;
      task().finally(() => {
        this.running--;
        this.drain();
      });
    }
  }

  private async runScan(scanId: string): Promise<void> {
    const scan = await this.scans.findById(scanId);
    if (!scan) return;

    const targetUrl = this.scans.metadataOf(scan).targetUrl;

    await this.progress?.init(scanId, 'consent');

    let lastError: { code: string; message: string } | null = null;

    for (let attempt = 1; attempt <= SCAN_MAX_ATTEMPTS; attempt++) {
      try {
        const result = await this.withTimeout(
          this.scanner.scan({
            scanId,
            targetUrl,
            timeoutMs: SCAN_TIMEOUT_MS,
            attemptConsentInteraction: true,
          }),
          SCAN_TIMEOUT_MS,
        );

        if (result.outcome === 'FAILED') {
          lastError = {
            code: 'SCAN_EXECUTION_FAILED',
            message:
              result.errors[result.errors.length - 1]?.message ??
              'Browser scan failed before observations could be collected',
          };
          if (attempt < SCAN_MAX_ATTEMPTS) {
            this.logger.warn(
              `Scan ${scanId} attempt ${attempt} failed, retrying: ${lastError.message}`,
            );
            continue;
          }
          await this.failScan(scanId, lastError);
          return;
        }

        if (this.analysisPipeline) {
          await this.analysisPipeline.processObservations(scan, result);
        }

        // Guarantee progress reads 100% before the scan is marked COMPLETED.
        await this.progress?.finish(scanId, 'consent');

        await this.scans.updateStatus(scanId, ScanStatus.COMPLETED, {
          completedAt: new Date(),
        });
        return;
      } catch (err) {
        const message = (err as Error)?.message ?? 'Unknown error';
        this.logger.error(
          `Analysis failed for scan ${scanId} (attempt ${attempt})`,
          err as Error,
        );
        lastError = { code: 'ANALYSIS_PIPELINE_ERROR', message };
        if (attempt < SCAN_MAX_ATTEMPTS) continue;
        await this.failScan(scanId, lastError);
        return;
      }
    }

    // Exhausted all attempts without a terminal write — guarantee terminal state.
    await this.failScan(
      scanId,
      lastError ?? {
        code: 'SCAN_EXECUTION_FAILED',
        message: 'Scan did not complete within the time limit',
      },
    );
  }

  private async failScan(
    scanId: string,
    error: { code: string; message: string },
  ): Promise<void> {
    try {
      await this.scans.updateStatus(scanId, ScanStatus.FAILED, {
        newError: { ...error, timestamp: new Date().toISOString() },
      });
    } catch (err) {
      this.logger.error(
        `Failed to mark scan ${scanId} as FAILED`,
        err as Error,
      );
    }
  }

  /** Reject a promise that does not settle within `ms`. */
  private withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    let timer: NodeJS.Timeout;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`Scan timed out after ${ms}ms`)),
        ms,
      );
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  }
}
