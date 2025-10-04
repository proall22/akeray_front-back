import { Priority, Category } from '../maintenance.entity';
export declare class UpdateMaintenanceRequestDto {
    tenantId?: number;
    propertyId?: number;
    unitId?: number | null;
    landlordId?: number | null;
    assignedToId?: number;
    title?: string;
    description?: string;
    priority?: Priority;
    category?: Category;
    location?: string;
    images?: string[];
    preferredTime?: string;
    contactPhone?: string;
    urgentContact?: string;
    status?: 'completed' | 'in progress' | 'pending';
}
