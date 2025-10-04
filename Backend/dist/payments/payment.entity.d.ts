import { Tenant } from '../tenant/entities/tenant.entity';
import { Lease } from 'src/leases/lease.entity';
import { Invoice } from 'src/invoice/invoice.entity';
import { Property } from '../properties/entities/property.entity';
export declare class Payment {
    id: string;
    tenant: Tenant;
    lease: Lease;
    invoice: Invoice;
    property: Property;
    amount: number;
    MonthlyRent?: number;
    paymentMethod: string;
    status: 'paid' | 'unpaid' | 'verified' | 'rejected' | 'overdue' | 'pending';
    referenceNumber?: string;
    notes?: string;
    dueDate?: Date;
    paidDate?: Date;
    month?: string;
    createdAt: Date;
    date: Date;
    rejectionReason: string | null;
}
