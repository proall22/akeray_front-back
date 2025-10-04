import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
export declare class PaymentsController {
    private readonly paymentsService;
    constructor(paymentsService: PaymentsService);
    createPayment(propertyId: number, unitId: number, createPaymentDto: CreatePaymentDto, req: any): Promise<import("./payment.entity").Payment>;
    createStandalonePayment(propertyId: number, uploadedDocuments: Express.Multer.File[], createPaymentDto: CreatePaymentDto, req: any): Promise<import("./payment.entity").Payment>;
    updatePayment(paymentId: string, uploadedDocuments: Express.Multer.File[], updatePaymentDto: CreatePaymentDto, req: any): Promise<import("./payment.entity").Payment>;
    getAllPayments(): Promise<import("./payment.entity").Payment[]>;
    getPaymentById(paymentId: string): Promise<import("./payment.entity").Payment>;
    getOwnerPaymentById(paymentId: string): Promise<import("./payment.entity").Payment>;
    getAdminPaymentById(paymentId: string): Promise<import("./payment.entity").Payment>;
    getTenantPaymentById(paymentId: string): Promise<import("./payment.entity").Payment>;
    getPaymentsByTenant(req: Request & {
        user: any;
    }): Promise<import("./payment.entity").Payment[]>;
    verifyPaymentRequest(id: string, body: {
        status: 'paid' | 'rejected';
        rejectionReason?: string;
    }): Promise<import("./payment.entity").Payment>;
    getPaymentsByOwner(req: Request & {
        user: any;
    }): Promise<import("./payment.entity").Payment[]>;
    getPaymentsByLeaseId(leaseId: string): Promise<import("./payment.entity").Payment[]>;
    getPaymentsByLease(leaseId: string): Promise<import("./payment.entity").Payment[]>;
    deletePayment(paymentId: string): Promise<void>;
    getTenantCount(req: Request & {
        user: any;
    }): Promise<{
        count: number;
    }>;
    getPaymentSummary(req: Request & {
        user: any;
    }): Promise<{
        month: any;
        collected: number;
        expected: number;
        rate: number;
    }[]>;
    getPaymentsByLeaseForTenant(leaseId: string, req: Request & {
        user: any;
    }): Promise<import("./payment.entity").Payment[]>;
}
