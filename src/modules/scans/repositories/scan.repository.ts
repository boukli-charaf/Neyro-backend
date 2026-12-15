// src/modules/scans/scan.repository.ts
import { Injectable } from '@nestjs/common';
import { Scan } from '@prisma/client';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import {
  defaultScanMetadata,
  ScanMetadata,
  ScanStatus,
} from '../utils/scan.constants';

@Injectable()
export class ScanRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Scan | null> {
    return this.prisma.scan.findUnique({
      where: { id },
      include: { website: true },
    });
  }

  /** Scopes by ownerId stored inside metadata JSON — see note in scan.constants.ts.
   *  When ownerId is null (anonymous), only returns scans owned by null. */
  async findByIdAndOwner(
    scanId: string,
    ownerId: string | null,
  ): Promise<Scan | null> {
    const scan = await this.prisma.scan.findUnique({
      where: { id: scanId },
      include: { website: true },
    });
    if (!scan) return null;
    if (this.metadataOf(scan).ownerId !== ownerId) return null;
    return scan;
  }

  async create(
    websiteId: string,
    input: {
      targetUrl: string;
      origin: string;
      extensionVersion: string;
      ownerId: string | null;
      browser?: { name?: string; version?: string };
    },
  ): Promise<Scan> {
    return this.prisma.scan.create({
      data: {
        websiteId,
        status: ScanStatus.PENDING,
        metadata: defaultScanMetadata(input) as any,
      },
    });
  }

  async countByWebsite(websiteId: string): Promise<number> {
    return this.prisma.scan.count({ where: { websiteId } });
  }

  async findActive(): Promise<Scan[]> {
    return this.prisma.scan.findMany({
      where: {
        status: {
          in: [ScanStatus.PENDING, ScanStatus.RUNNING, ScanStatus.PROCESSING],
        },
      },
    });
  }

  async updateStatus(
    scanId: string,
    status: ScanStatus,
    patch: {
      newError?: { code: string; message: string; timestamp: string };
      clientCompletedAt?: Date;
      completedAt?: Date;
    } = {},
  ): Promise<Scan> {
    const scan = await this.prisma.scan.findUniqueOrThrow({
      where: { id: scanId },
    });
    const metadata = this.metadataOf(scan);

    if (patch.newError) metadata.errors = [...metadata.errors, patch.newError];
    if (patch.clientCompletedAt)
      metadata.clientCompletedAt = patch.clientCompletedAt.toISOString();

    return this.prisma.scan.update({
      where: { id: scanId },
      data: {
        status,
        completedAt: patch.completedAt,
        metadata: metadata as any,
      },
    });
  }

  /** Read-modify-write increment — metadata is JSON so this isn't atomic under heavy concurrency.
   *  Acceptable at extension-batch scale; move to dedicated int columns if contention appears. */
  async incrementCounters(
    scanId: string,
    delta: { received?: number; processed?: number; failed?: number },
  ): Promise<void> {
    const scan = await this.prisma.scan.findUniqueOrThrow({
      where: { id: scanId },
    });
    const metadata = this.metadataOf(scan);

    metadata.eventsReceived += delta.received ?? 0;
    metadata.eventsProcessed += delta.processed ?? 0;
    metadata.eventsFailed += delta.failed ?? 0;
    metadata.lastEventAt = new Date().toISOString();

    await this.prisma.scan.update({
      where: { id: scanId },
      data: { metadata: metadata as any },
    });
  }

  metadataOf(scan: Scan): ScanMetadata {
    return scan.metadata as unknown as ScanMetadata;
  }
}
