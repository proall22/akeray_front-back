import { OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Admin } from './entities/admin.entity';
import { Owner } from '../owner/entities/owner.entity';
import { Property } from '../properties/entities/property.entity';
import { MaintenanceRequest } from '../tenant/maintenance/maintenance.entity';
import { Lease } from '../leases/lease.entity';
import { Payment } from '../payments/payment.entity';
export declare class AdminService implements OnModuleInit {
    private readonly adminRepository;
    private readonly ownerRepo;
    private readonly propertyRepo;
    private maintenanceRepo;
    private readonly leaseRepo;
    private readonly paymentRepo;
    private readonly logger;
    constructor(adminRepository: Repository<Admin>, ownerRepo: Repository<Owner>, propertyRepo: Repository<Property>, maintenanceRepo: Repository<MaintenanceRequest>, leaseRepo: Repository<Lease>, paymentRepo: Repository<Payment>);
    findByEmail(email: string): Promise<Admin | null>;
    createAdmin(email: string, password: string, firstname?: string, lastname?: string): Promise<Admin>;
    updateRefreshToken(id: number, refreshToken: string): Promise<void>;
    updateProfileImage(adminId: number, imagePath: string): Promise<void>;
    onModuleInit(): Promise<void>;
    getProfile(userId: number): Promise<Admin>;
    updateProfile(adminId: number, updateData: Partial<Admin>): Promise<Admin>;
    getRecentActivities(ownerId: number, limit?: number): Promise<({
        id: string;
        type: string;
        message: string;
        date: string;
        status: string;
        amount: string;
        tenantId: number;
    } | {
        id: number;
        type: string;
        message: string;
        date: string;
        priority: import("../tenant/maintenance/maintenance.entity").Priority;
        status: string;
        tenantName: string;
        property: string;
    })[]>;
    getAllRecentActivities(limit?: number): Promise<({
        id: string;
        type: string;
        message: string;
        date: string;
        status: "pending" | "rejected" | "paid" | "unpaid" | "verified" | "overdue";
        amount: string;
        tenantId: number;
        tenantName: string;
        property: string;
        unitNumber: string;
    } | {
        id: number;
        type: string;
        message: string;
        date: string;
        priority: import("../tenant/maintenance/maintenance.entity").Priority;
        status: string;
        tenantName: string;
        property: string;
    })[]>;
    getPropertyPerformance(startDate?: Date, endDate?: Date, ownerId?: number): Promise<{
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
    getOccupancyOverview(ownerId: number): Promise<{
        propertyId: any;
        property: any;
        occupied: number;
        total: number;
        vacant: number;
        rate: number;
        trend: string;
    }[]>;
    updatePassword(email: string, newHashedPassword: string): Promise<void>;
}
