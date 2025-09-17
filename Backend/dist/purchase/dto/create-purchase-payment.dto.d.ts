export declare class CreatePurchasePaymentDto {
    saleId: string;
    amount: number;
    paymentMethod: 'bank_transfer' | 'certified_check' | 'cash_deposit';
    referenceNumber: string;
    notes?: string;
    status?: 'pending' | 'approved' | 'rejected';
}
