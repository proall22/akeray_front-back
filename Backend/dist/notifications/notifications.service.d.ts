import { Repository } from 'typeorm';
import { Notification } from './notification.entity';
import { NotificationType } from './notification.entity';
interface CreateNotificationInput {
    type: NotificationType;
    tenantId?: number;
    landlordId?: number;
    resourceId?: string;
    message: string;
}
export declare class NotificationService {
    private readonly notificationRepo;
    constructor(notificationRepo: Repository<Notification>);
    createNotification(data: CreateNotificationInput): Promise<Notification>;
    getNotificationsByTenant(tenantId: number): Promise<Notification[]>;
    getNotificationsByLandlord(landlordId: number): Promise<Notification[]>;
    markAsRead(id: string): Promise<Notification>;
    deleteNotification(id: string): Promise<void>;
}
export {};
