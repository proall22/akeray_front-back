import { AdminService } from './admin.services';
import { Request } from 'express';
import { OwnerPropertiesService } from '../properties/properties.service';
import { CreatePropertyDto } from 'src/properties/dto/create-property.dto';
import { ConfigService } from '@nestjs/config';
export declare class AdminController {
    private readonly adminService;
    private readonly configService;
    private readonly ownerPropertiesService;
    constructor(adminService: AdminService, configService: ConfigService, ownerPropertiesService: OwnerPropertiesService);
    getProfile(req: Request): Promise<import("./entities/admin.entity").Admin>;
    createPropertyAsAdmin(req: Request & {
        user: any;
    }, dto: CreatePropertyDto, files: Express.Multer.File[]): Promise<import("../properties/entities/property.entity").Property>;
    uploadProfileImage(file: Express.Multer.File, req: Request): Promise<{
        profileImageUrl: string;
    }>;
    getPropertyPerformanceAdmin(req: Request & {
        user: any;
    }, startDateStr?: string, endDateStr?: string, ownerIdStr?: string): Promise<{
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
    getAllActivities(): Promise<({
        id: string;
        type: string;
        title: string;
        message: string;
        date: string;
        status: "pending" | "rejected" | "unpaid" | "verified" | "paid" | "overdue";
        amount: string;
        tenantName: string;
    } | {
        id: number;
        type: string;
        title: string;
        message: string;
        date: string;
        priority: import("../tenant/maintenance/maintenance.entity").Priority;
        status: string;
        tenantName: string;
        property: string;
        unit: string;
    } | {
        id: string;
        title: string;
        message: string;
        messageOwner: string;
        type: string;
        status: string;
        date: string;
        createdAt: string;
        priority: string;
        recipient: string;
    })[]>;
    shutdown(secret: string): Promise<string>;
    getOccupancyOverview(req: Request & {
        user: any;
    }): Promise<{
        propertyId: any;
        property: any;
        occupied: number;
        total: number;
        vacant: number;
        rate: number;
        trend: string;
    }[]>;
    updateProfile(req: Request, body: any): Promise<import("./entities/admin.entity").Admin>;
    getAllPropertyActivities(): Promise<({
        id: string;
        type: string;
        title: string;
        message: string;
        date: string;
        status: "pending" | "rejected" | "unpaid" | "verified" | "paid" | "overdue";
        amount: string;
        tenantName: string;
    } | {
        id: number;
        type: string;
        title: string;
        message: string;
        date: string;
        priority: import("../tenant/maintenance/maintenance.entity").Priority;
        status: string;
        tenantName: string;
        property: string;
        unit: string;
    } | {
        id: string;
        title: string;
        message: string;
        messageOwner: string;
        type: string;
        status: string;
        date: string;
        createdAt: string;
        priority: string;
        recipient: string;
    })[]>;
    deleteNotification(id: string): Promise<{
        message: string;
    }>;
}
