import { Repository } from 'typeorm';
import { Payment } from './payment.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Lease } from '../leases/lease.entity';
import { Property } from '../properties/entities/property.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Invoice } from '../invoice/invoice.entity';
export declare class PaymentsService {
    private readonly paymentRepository;
    private readonly propertyRepository;
    private readonly tenantRepository;
    private readonly leaseRepository;
    private readonly invoiceRepository;
    private readonly logger;
    constructor(paymentRepository: Repository<Payment>, propertyRepository: Repository<Property>, tenantRepository: Repository<Tenant>, leaseRepository: Repository<Lease>, invoiceRepository: Repository<Invoice>);
    createPayment(dto: CreatePaymentDto): Promise<Payment>;
    markOverduePayments(): Promise<void>;
    updatePayment(paymentId: string, dto: Partial<CreatePaymentDto>): Promise<Payment>;
    verifyPaymentRequest(id: string, status: 'paid' | 'rejected', rejectionReason?: string): Promise<Payment>;
    deletePayment(id: string): Promise<void>;
    getUnpaidPaymentsByTenantAndProperty(tenantId: number, propertyId: number, unitId?: number): Promise<Payment[]>;
    getPaymentById(id: string): Promise<Payment>;
    getPaymentsByTenant(tenantId: number): Promise<Payment[]>;
    getPaymentsByOwner(ownerId: number): Promise<Payment[]>;
    countTenantsByOwner(ownerId: number): Promise<number>;
    getPaymentsByLease(leaseId: string): Promise<Payment[]>;
    getPaymentsByLeaseId(leaseId: string): Promise<Payment[]>;
    getAllPayments(): Promise<Payment[]>;
    getPaymentSummaryByOwner(ownerId: number): Promise<{
        month: any;
        collected: number;
        expected: number;
        rate: number;
    }[]>;
}
