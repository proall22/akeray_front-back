import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './notification.entity';
import { NotificationType, NotificationStatus } from './notification.entity';

interface CreateNotificationInput {
  type: NotificationType;
  tenantId?: number;
  landlordId?: number;
  resourceId?: string;
  message: string;
}

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
  ) {}

  async createNotification(data: CreateNotificationInput): Promise<Notification> {
    const notification = this.notificationRepo.create({
      type: data.type,
      tenantId: data.tenantId,
      landlordId: data.landlordId,
      resourceId: data.resourceId,
      message: data.message,
      status: NotificationStatus.UNREAD,
    });

    return this.notificationRepo.save(notification);
  }

  async getNotificationsByTenant(tenantId: number): Promise<Notification[]> {
    return this.notificationRepo.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
    });
  }

  async getNotificationsByLandlord(landlordId: number): Promise<Notification[]> {
    return this.notificationRepo.find({
      where: { landlordId },
      order: { createdAt: 'DESC' },
    });
  }

  async markAsRead(id: string): Promise<Notification> {
    const notification = await this.notificationRepo.findOne({ where: { id } });
    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }
    notification.status = NotificationStatus.READ;
    return this.notificationRepo.save(notification);
  }

  async deleteNotification(id: string): Promise<void> {
    const result = await this.notificationRepo.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }
  }
}
