import { InvoiceStatus } from '../../shared/enums/invoice-status.enum';
export declare class CreateInvoiceDto {
    tenantId: number;
    propertyId: number;
    unitId?: number;
    invoiceType: string;
    status: InvoiceStatus;
    amount: number;
    vatAmount: number;
    description?: string;
    notes?: string;
    vatIncluded?: boolean;
    sendImmediately?: boolean;
    dueDate?: Date;
    month?: number;
    year?: number;
}
