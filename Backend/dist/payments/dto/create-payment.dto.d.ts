export declare enum PaymentStatus {
    UNPAID = "unpaid",
    PAID = "paid",
    REJECTED = "rejected",
    PENDING = "pending",
    OVERDUE = "overdue"
}
export declare class CreatePaymentDto {
    id?: string;
    tenantId?: number;
    leaseId?: string;
    amount: number;
    paymentMethod: string;
    status?: PaymentStatus;
    referenceNumber?: string;
    notes?: string;
    dueDate?: string;
    paidDate?: string;
    month?: string;
    date: string;
    propertyId: number;
    unitId?: number;
    rejectionReason?: string;
}
