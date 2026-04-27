import { Repository } from 'typeorm';
import { Invoice } from './invoice.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { Owner } from '../owner/entities/owner.entity';
import { Lease } from '../leases/lease.entity';
export declare class InvoiceService {
    private readonly invoiceRepo;
    private readonly tenantRepo;
    private readonly ownerRepo;
    private readonly propertyRepo;
    private readonly unitRepo;
    private readonly leaseRepo;
    constructor(invoiceRepo: Repository<Invoice>, tenantRepo: Repository<Tenant>, ownerRepo: Repository<Owner>, propertyRepo: Repository<Property>, unitRepo: Repository<Unit>, leaseRepo: Repository<Lease>);
    getTenantsByOwner(ownerId: number): Promise<{
        id: number;
        firstname: string | null;
        lastname: string | null;
        email: string;
        phone: string | null;
        leases: {
            leaseId: string;
            property: {
                id: number;
                name: string;
            };
            unit: {
                id: number;
                number: string;
            } | null;
            startDate: Date;
            endDate: Date;
            rentAmount: number;
        }[];
    }[]>;
    createInvoice(ownerId: number, data: CreateInvoiceDto): Promise<Invoice>;
    getAllInvoices(): Promise<Invoice[]>;
    findInvoiceByLease(leaseId: string): Promise<Invoice>;
    getInvoiceById(invoiceId: string): Promise<Invoice>;
    getInvoicesByOwner(ownerId: number): Promise<Invoice[]>;
    getOwnerById(ownerId: number): Promise<Owner>;
    getInvoicesByTenant(tenantId: number): Promise<Invoice[]>;
    deleteInvoice(invoiceId: string): Promise<void>;
}
