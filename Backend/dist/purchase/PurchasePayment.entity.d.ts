import { Sale } from '../sales/sales.entity';
export declare class PurchasePayment {
    id: string;
    sale: Sale;
    saleId: string;
    amount: number;
    paymentMethod: string;
    referenceNumber: string;
    notes: string;
    status: string;
    createdAt: Date;
}
