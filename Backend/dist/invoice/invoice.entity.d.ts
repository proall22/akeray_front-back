import { Tenant } from '../tenant/entities/tenant.entity';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { Owner } from '../owner/entities/owner.entity';
export declare class Invoice {
    id: string;
    tenant: Tenant;
    tenantId: number;
    property: Property;
    propertyId: number;
    unit?: Unit;
    unitId?: number;
    unitNumber?: string;
    ownerId: number;
    owner: Owner;
    invoiceType: string;
    status: string;
    amount: number;
    vatAmount?: number;
    totalAmount?: number;
    description?: string;
    notes?: string;
    sendImmediately: boolean;
    dueDate?: Date;
    createdAt: Date;
}
