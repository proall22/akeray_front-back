import { Repository } from 'typeorm';
import { PurchasePayment } from './PurchasePayment.entity';
import { CreatePurchasePaymentDto } from './dto/create-purchase-payment.dto';
import { Sale } from 'src/sales/sales.entity';
import { Property } from 'src/properties/entities/property.entity';
import { Unit } from 'src/units/entities/unit.entity';
import { Invoice } from 'src/invoice/invoice.entity';
export declare class PurchasePaymentService {
    private readonly paymentRepository;
    private readonly saleRepository;
    private readonly propertyRepository;
    private readonly unitRepository;
    private readonly invoiceRepository;
    private readonly logger;
    constructor(paymentRepository: Repository<PurchasePayment>, saleRepository: Repository<Sale>, propertyRepository: Repository<Property>, unitRepository: Repository<Unit>, invoiceRepository: Repository<Invoice>);
    createPayment(dto: CreatePurchasePaymentDto): Promise<PurchasePayment>;
    getPaymentsBySale(saleId: string): Promise<PurchasePayment[]>;
    getPaymentByIdForTenant(id: string, tenantId: string): Promise<PurchasePayment | null>;
    getPaymentsForOwner(ownerId: string): Promise<PurchasePayment[]>;
    getPaymentById(id: string): Promise<PurchasePayment>;
    verifyPayment(id: string, decision: 'verified' | 'rejected', rejectionReason?: string): Promise<PurchasePayment>;
    autoMarkOverduePayments(): Promise<void>;
    updatePurchasePayment(id: string, dto: Partial<CreatePurchasePaymentDto>): Promise<PurchasePayment>;
    getPaymentsForTenant(tenantId: string): Promise<PurchasePayment[]>;
    getAllPayments(): Promise<PurchasePayment[]>;
    deletePayment(id: string): Promise<void>;
}
