export declare class CreatePurchasePaymentDto {
    saleId: string;
    amount: number;
    totalCost?: number;
    paymentMethod: 'bank_transfer' | 'certified_check' | 'cash_deposit' | 'mobile_money' | 'cash';
    referenceNumber: string;
    notes?: string;
    status?: 'unpaid' | 'paid' | 'rejected' | 'pending';
    rejectionReason?: string;
    tenantId?: string;
    date?: string;
    uploadedDocuments?: string[];
}
