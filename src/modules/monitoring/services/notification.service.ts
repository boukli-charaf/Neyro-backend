import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/prisma/prisma.service';

export interface NotificationInput {
  type: string;
  severity: string;
  title: string;
  message: string;
}

@Injectable()
export class NotificationService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    userId: string,
    websiteId: string | null,
    scanId: string | null,
    input: NotificationInput,
  ): Promise<void> {
    await this.prisma.notification.create({
      data: {
        userId,
        websiteId,
        scanId,
        type: input.type,
        severity: input.severity,
        title: input.title,
        message: input.message,
      },
    });
  }

  async list(userId: string, unreadOnly = false) {
    const rows = await this.prisma.notification.findMany({
      where: { userId, ...(unreadOnly ? { read: false } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows;
  }

  async unreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({ where: { userId, read: false } });
  }

  async markRead(userId: string, id: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { read: true },
    });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
  }
}