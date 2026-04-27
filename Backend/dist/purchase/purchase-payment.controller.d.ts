import { Response } from 'express';
import { PurchasePaymentService } from './purchase-payment.service';
import { CreatePurchasePaymentDto } from './dto/create-purchase-payment.dto';
import { PurchasePayment } from './PurchasePayment.entity';
export declare class PurchasePaymentController {
    private readonly paymentService;
    constructor(paymentService: PurchasePaymentService);
    create(dto: CreatePurchasePaymentDto, uploadedDocuments: Express.Multer.File[]): Promise<PurchasePayment>;
    getMyRequests(req: any): Promise<PurchasePayment[]>;
    getMyRequestById(req: any, id: string): Promise<PurchasePayment>;
    getMyPurchasePayments(req: any): Promise<PurchasePayment[]>;
    getMyRequestsById(req: any, id: string): Promise<PurchasePayment>;
    downloadUploadedDocument(filename: string, res: Response): Promise<void>;
    getBySale(saleId: string): Promise<PurchasePayment[]>;
    verify(id: string, body: {
        status: 'verified' | 'rejected';
        rejectionReason?: string;
    }): Promise<PurchasePayment>;
    updatePurchasePayment(id: string, uploadedDocuments: Express.Multer.File[], dto: Partial<CreatePurchasePaymentDto>, req: any): Promise<PurchasePayment>;
    getAll(): Promise<PurchasePayment[]>;
    deletePurchasePayment(id: string, req: any): Promise<{
        message: string;
    }>;
}
