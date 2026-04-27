import { Sale } from '../sales/sales.entity';
export declare class PurchasePayment {
    id: string;
    sale: Sale;
    saleId: string;
    amount: number;
    totalCost: number | null;
    paymentMethod: string;
    referenceNumber: string;
    notes: string | null;
    status: string;
    date?: Date;
    createdAt: Date;
    rejectionReason: string | null;
    uploadedDocuments?: string[];
}
