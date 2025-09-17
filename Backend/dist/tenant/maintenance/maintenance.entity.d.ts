import { Tenant } from '../entities/tenant.entity';
import { Property } from '../../properties/entities/property.entity';
import { Landlord } from '../../landlord/landlord.entity';
import { Unit } from '../../units/entities/unit.entity';
import { Owner } from '../../owner/entities/owner.entity';
export declare enum Priority {
    HIGH = "High",
    MEDIUM = "Medium",
    LOW = "Low",
    EMERGENCY = "Emergency"
}
export declare enum Category {
    PLUMBING = "Plumbing",
    ELECTRICAL = "Electrical",
    HVAC = "HVAC",
    APPLIANCES = "Appliances",
    STRUCTURAL = "Structural",
    CLEANING = "Cleaning",
    SECURITY = "Security",
    OTHER = "Other",
    GENERAL = "general"
}
export declare class MaintenanceRequest {
    id: number;
    title: string;
    description: string;
    status: 'completed' | 'in progress' | 'pending';
    priority: Priority;
    category?: Category;
    location: string;
    images: string[];
    preferredTime: string;
    contactPhone: string;
    urgentContact?: string;
    tenant: Tenant;
    tenantId?: number;
    property?: Property;
    propertyId?: number;
    unit?: Unit;
    unitId?: number;
    landlord?: Landlord;
    landlordId?: number;
    assignedTo: Owner;
    assignedToId?: number;
    createdAt: Date;
    updatedAt: Date;
}
