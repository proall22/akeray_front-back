export declare class CreateInvoiceDto {
    tenantId: number;
    propertyId: number;
    unitId?: number;
    invoiceType: string;
    status: string;
    amount: number;
    description?: string;
    notes?: string;
    vatIncluded?: boolean;
    sendImmediately?: boolean;
    dueDate?: string;
}
