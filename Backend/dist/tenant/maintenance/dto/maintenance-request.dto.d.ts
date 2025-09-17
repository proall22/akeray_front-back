import { Priority, Category } from '../maintenance.entity';
export declare class CreateMaintenanceRequestDto {
    tenantId: number;
    propertyId: number;
    unitId?: number;
    landlordId?: number;
    assignedToId: number;
    title: string;
    description: string;
    priority: Priority;
    category?: Category;
    location?: string;
    images?: string[];
    preferredTime?: string;
    contactPhone?: string;
    urgentContact?: string;
}
