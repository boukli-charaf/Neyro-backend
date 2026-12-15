import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';
import { RequireAuth } from 'src/shared/decorators/require-auth.decorator';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { SnapshotService, SnapshotData } from './services/snapshot.service';
import { NotificationService } from './services/notification.service';
import { MonitoringService } from './services/monitoring.service';

@Controller({ path: 'dashboard', version: '1' })
export class MonitoringController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly snapshots: SnapshotService,
    private readonly notifications: NotificationService,
    private readonly monitoring: MonitoringService,
  ) {}

  private async resolveOwned(hostname: string, userId: string) {
    const normalized = hostname.trim().toLowerCase().replace(/\/+$/, '');
    const candidates = [normalized];
    if (normalized.startsWith('www.')) candidates.push(normalized.slice(4));
    else candidates.push(`www.${normalized}`);
    for (const domain of candidates) {
      const website = await this.prisma.website.findUnique({ where: { domain } });
      if (website) {
        if (website.ownerId !== userId) throw new ForbiddenException();
        return website;
      }
    }
    throw new NotFoundException(`Website '${hostname}' not found`);
  }

  private async loadSnapshots(websiteId: string): Promise<SnapshotData[]> {
    const rows = await this.prisma.scanSnapshot.findMany({
      where: { websiteId },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });
    return rows.map((r) => r.data as unknown as SnapshotData);
  }

  @Get('websites/:hostname/changes')
  @RequireAuth()
  async changes(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
  ) {
    const website = await this.resolveOwned(hostname, userId);
    await this.monitoring.ensureSnapshots(website.id);
    const snaps = await this.loadSnapshots(website.id);
    const diffs: any[] = [];
    for (let i = 0; i < snaps.length - 1; i++) {
      const curr = snaps[i];
      const prev = snaps[i + 1];
      diffs.push({
        ...this.snapshots.computeDiff(prev, curr),
        createdAt: curr.createdAt,
      });
    }
    return { changes: diffs };
  }

  @Get('websites/:hostname/timeline')
  @RequireAuth()
  async timeline(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
  ) {
    const website = await this.resolveOwned(hostname, userId);
    await this.monitoring.ensureSnapshots(website.id);
    const snaps = await this.loadSnapshots(website.id);
    return {
      timeline: snaps.map((s) => ({
        scanId: s.scanId,
        createdAt: s.createdAt,
        score: s.scores.overall,
        grade: s.scores.grade,
        consentVerdict: s.consentVerdict,
      })),
    };
  }

  @Get('websites/:hostname/trends')
  @RequireAuth()
  async trends(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
  ) {
    const website = await this.resolveOwned(hostname, userId);
    await this.monitoring.ensureSnapshots(website.id);
    const snaps = await this.loadSnapshots(website.id);
    const series = snaps
      .slice()
      .reverse()
      .map((s) => ({
        scanId: s.scanId,
        createdAt: s.createdAt,
        overall: s.scores.overall,
        consent: s.consentVerdict,
        trustFound: Object.values(s.trust).filter(Boolean).length,
        seoScore: s.seo?.score ?? null,
      }));
    return { series };
  }

  @Get('notifications')
  @RequireAuth()
  async listNotifications(
    @CurrentUser('id') userId: string,
    @Query('unread') unread?: string,
  ) {
    const rows = await this.notifications.list(userId, unread === 'true');
    return {
      notifications: rows,
      unreadCount: await this.notifications.unreadCount(userId),
    };
  }

  @Post('notifications/:id/read')
  @RequireAuth()
  async markRead(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    await this.notifications.markRead(userId, id);
    return { success: true };
  }

  @Post('notifications/read-all')
  @RequireAuth()
  async markAllRead(@CurrentUser('id') userId: string) {
    await this.notifications.markAllRead(userId);
    return { success: true };
  }

  @Put('websites/:hostname/schedule')
  @RequireAuth()
  async setSchedule(
    @CurrentUser('id') userId: string,
    @Param('hostname') hostname: string,
    @Body() body: { frequency?: string },
  ) {
    const website = await this.resolveOwned(hostname, userId);
    const frequency = (body.frequency ?? 'OFF').toUpperCase();
    if (!['OFF', 'DAILY', 'WEEKLY'].includes(frequency)) {
      throw new NotFoundException('Invalid frequency');
    }
    await this.prisma.website.update({
      where: { id: website.id },
      data: { scanFrequency: frequency },
    });
    return { success: true, frequency };
  }
}