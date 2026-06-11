import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { Notification, NotificationType, Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a notification. Failures never propagate to the caller because
   * notifications are an auxiliary side-effect of the primary domain action.
   */
  async create(input: CreateNotificationInput): Promise<Notification | null> {
    try {
      return await this.prisma.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          title: input.title,
          body: input.body,
          data: (input.data ?? undefined) as Prisma.InputJsonValue | undefined,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to create notification: ${String(err)}`);
      return null;
    }
  }

  async listMine(userId: string, options: { unreadOnly?: boolean; take?: number; skip?: number }) {
    const take = Math.min(options.take ?? 20, 100);
    const skip = options.skip ?? 0;
    const where: Prisma.NotificationWhereInput = {
      userId,
      ...(options.unreadOnly ? { readAt: null } : {}),
    };
    const [items, total, unread] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);
    return { items, total, unread, take, skip };
  }

  async unreadCount(userId: string) {
    const unread = await this.prisma.notification.count({
      where: { userId, readAt: null },
    });
    return { unread };
  }

  async markRead(userId: string, notificationId: string) {
    const existing = await this.prisma.notification.findUnique({ where: { id: notificationId } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy thông báo');
    }
    if (existing.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền truy cập thông báo này');
    }
    if (existing.readAt) {
      return existing;
    }
    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { readAt: new Date() },
    });
  }

  async markAllRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { updated: result.count };
  }

  async remove(userId: string, notificationId: string) {
    const existing = await this.prisma.notification.findUnique({ where: { id: notificationId } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy thông báo');
    }
    if (existing.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền truy cập thông báo này');
    }
    await this.prisma.notification.delete({ where: { id: notificationId } });
  }
}

