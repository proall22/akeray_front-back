import { PurchasePaymentService } from './purchase-payment.service';
import { CreatePurchasePaymentDto } from './dto/create-purchase-payment.dto';
import { PurchasePayment } from './PurchasePayment.entity';
export declare class PurchasePaymentController {
    private readonly paymentService;
    constructor(paymentService: PurchasePaymentService);
    create(dto: CreatePurchasePaymentDto): Promise<PurchasePayment>;
    getMyRequests(req: any): Promise<PurchasePayment[]>;
    getMyRequestById(req: any, id: string): Promise<PurchasePayment>;
    getMyPurchasePayments(req: any): Promise<PurchasePayment[]>;
    getMyRequestsById(req: any, id: string): Promise<PurchasePayment>;
    getBySale(saleId: string): Promise<PurchasePayment[]>;
    verify(id: string, body: {
        status: 'verified' | 'rejected';
        rejectionReason?: string;
    }): Promise<PurchasePayment>;
    updatePurchasePayment(id: string, uploadedDocuments: Express.Multer.File[], dto: CreatePurchasePaymentDto, req: any): Promise<PurchasePayment>;
    getAll(): Promise<PurchasePayment[]>;
}
