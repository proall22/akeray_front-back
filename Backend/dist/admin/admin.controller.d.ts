import { AdminService } from './admin.services';
import { Request } from 'express';
import { ConfigService } from '@nestjs/config';
export declare class AdminController {
    private readonly adminService;
    private readonly configService;
    constructor(adminService: AdminService, configService: ConfigService);
    getProfile(req: Request): Promise<import("./entities/admin.entity").Admin>;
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
    getAdminActivities(req: Request & {
        user: any;
    }): Promise<({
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
    shutdown(secret: string): Promise<string>;
    getDashboardRecentActivities(req: Request & {
        user: any;
    }, limitStr?: string): Promise<({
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
}
