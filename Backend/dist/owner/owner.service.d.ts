import { Repository } from 'typeorm';
import { Owner } from './entities/owner.entity';
import { CreateOwnerDto } from './dto/create-owner.dto';
import { Property } from '../properties/entities/property.entity';
import { MaintenanceRequest } from '../tenant/maintenance/maintenance.entity';
import { PurchasePayment } from '../purchase/PurchasePayment.entity';
import { Lease } from '../leases/lease.entity';
import { Payment } from '../payments/payment.entity';
import { Invoice } from '../invoice/invoice.entity';
export declare class OwnerService {
    private ownerRepo;
    private propertyRepo;
    private maintenanceRepo;
    private leaseRepo;
    private paymentRepo;
    private readonly invoiceRepo;
    private readonly purchasePaymentRepo;
    constructor(ownerRepo: Repository<Owner>, propertyRepo: Repository<Property>, maintenanceRepo: Repository<MaintenanceRequest>, leaseRepo: Repository<Lease>, paymentRepo: Repository<Payment>, invoiceRepo: Repository<Invoice>, purchasePaymentRepo: Repository<PurchasePayment>);
    findByEmail(email: string): Promise<Owner | null>;
    createOwner(dto: CreateOwnerDto): Promise<Owner>;
    deleteOwner(id: number): Promise<import("typeorm").DeleteResult>;
    verifyOwner(id: number): Promise<Owner>;
    saveOwner(owner: Owner): Promise<Owner>;
    findPendingOwners(): Promise<Owner[]>;
    updateRefreshToken(id: number, refreshToken: string): Promise<void>;
    findAll(): Promise<Owner[]>;
    findById(id: number): Promise<Owner>;
    getMaintenanceNotifications(ownerId: number): Promise<{
        id: number;
        title: string;
        message: string;
        date: Date;
        type: string;
        priority: import("../tenant/maintenance/maintenance.entity").Priority;
        status: string;
        property: string;
    }[]>;
    getRecentActivities(ownerId: number): Promise<({
        id: string;
        type: string;
        message: string;
        date: string;
        status: "pending" | "rejected" | "unpaid" | "verified" | "paid" | "overdue";
        amount: string;
        tenantName: string;
    } | {
        id: number;
        type: string;
        message: string;
        date: string;
        priority: import("../tenant/maintenance/maintenance.entity").Priority;
        status: string;
        tenantName: string;
        property: string;
        unit: string;
    } | {
        id: string;
        type: string;
        message: string;
        date: string;
        status: string;
        priority: string;
        recipient: string;
    })[]>;
    getPropertyPerformance(ownerId: number, startDate?: Date, endDate?: Date): Promise<{
        property: string;
        revenue: number;
        occupancy: number;
        trend: string;
        totalUnits: number;
        pricePerUnit: number;
        units: {
            id: number;
            monthlyRent: number;
        }[];
    }[]>;
    getPropertyPerformanceAdmin(startDate?: Date, endDate?: Date, ownerId?: number): Promise<{
        property: string;
        revenue: number;
        occupancy: number;
        trend: string;
        totalUnits: number;
        pricePerUnit: number;
        units: {
            id: number;
            monthlyRent: number;
        }[];
    }[]>;
    updateOwner(id: number, data: Partial<Owner>): Promise<Owner>;
    updatePassword(email: string, newHashedPassword: string): Promise<void>;
}
