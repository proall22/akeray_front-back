import { InvoiceService } from './invoice.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { Request } from 'express';
export declare class InvoiceController {
    private readonly invoiceService;
    constructor(invoiceService: InvoiceService);
    getTenants(req: Request): Promise<{
        id: number;
        firstname: string | null;
        lastname: string | null;
        email: string;
        phone: string | null;
        leases: {
            leaseId: string;
            property: {
                id: number;
                name: string;
            };
            unit: {
                id: number;
                number: string;
            } | null;
            startDate: Date;
            endDate: Date;
            rentAmount: number;
        }[];
    }[]>;
    createInvoice(req: Request, dto: CreateInvoiceDto): Promise<import("./invoice.entity").Invoice>;
    getAllInvoicesForAdmin(): Promise<import("./invoice.entity").Invoice[]>;
    getAdminInvoiceById(invoiceId: string): Promise<import("./invoice.entity").Invoice>;
    getOwnerInvoiceById(req: Request, invoiceId: string): Promise<import("./invoice.entity").Invoice>;
    getOwnerInvoices(req: Request): Promise<import("./invoice.entity").Invoice[]>;
    getTenantInvoices(req: Request): Promise<import("./invoice.entity").Invoice[]>;
    getTenantInvoiceById(req: Request, invoiceId: string): Promise<import("./invoice.entity").Invoice>;
    deleteInvoice(id: string): Promise<{
        message: string;
    }>;
}
