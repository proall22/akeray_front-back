import { PurchasePaymentService } from './purchase-payment.service';
import { CreatePurchasePaymentDto } from './dto/create-purchase-payment.dto';
import { PurchasePayment } from './PurchasePayment.entity';
export declare class PurchasePaymentController {
    private readonly paymentService;
    constructor(paymentService: PurchasePaymentService);
    create(dto: CreatePurchasePaymentDto): Promise<PurchasePayment>;
    getMyRequests(req: any): Promise<PurchasePayment[]>;
    getBySale(saleId: string): Promise<PurchasePayment[]>;
    verify(id: string, status: 'verified' | 'rejected'): Promise<PurchasePayment>;
    getAll(): Promise<PurchasePayment[]>;
}
