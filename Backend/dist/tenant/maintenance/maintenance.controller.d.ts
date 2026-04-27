import { MaintenanceRequestService } from './maintenance.service';
import { CreateMaintenanceRequestDto } from './dto/maintenance-request.dto';
import { UpdateMaintenanceRequestDto } from './dto/update-request.dto';
import { TenantService } from '../tenant.service';
import { Request } from 'express';
export declare class MaintenanceRequestController {
    private readonly maintenanceService;
    private readonly tenantService;
    constructor(maintenanceService: MaintenanceRequestService, tenantService: TenantService);
    createMaintenance(dto: CreateMaintenanceRequestDto): Promise<import("./maintenance.entity").MaintenanceRequest>;
    getMaintenanceRequestsByTenant(req: Request & {
        user: any;
    }): Promise<import("./maintenance.entity").MaintenanceRequest[]>;
    getMaintenanceRequests(req: Request & {
        user: any;
    }, propertyId?: string, unitId?: string): Promise<import("./maintenance.entity").MaintenanceRequest[]>;
    getAllMaintenanceRequests(): Promise<import("./maintenance.entity").MaintenanceRequest[]>;
    getMaintenanceForOwner(req: Request & {
        user: any;
    }): Promise<import("./maintenance.entity").MaintenanceRequest[]>;
    getMaintenanceByTenantAndId(id: number, req: Request & {
        user: any;
    }): Promise<import("./maintenance.entity").MaintenanceRequest>;
    getMaintenanceByOwnerAndId(id: number, req: Request & {
        user: any;
    }): Promise<import("./maintenance.entity").MaintenanceRequest>;
    getMaintenanceByAdminAndId(id: number): Promise<import("./maintenance.entity").MaintenanceRequest>;
    updateMaintenanceRequest(id: number, dto: UpdateMaintenanceRequestDto, req: Request & {
        user: any;
    }): Promise<import("./maintenance.entity").MaintenanceRequest>;
    MaintenanceRequest(id: number, dto: UpdateMaintenanceRequestDto, req: Request & {
        user: any;
    }): Promise<import("./maintenance.entity").MaintenanceRequest>;
    deleteMaintenance(id: number): Promise<{
        message: string;
    }>;
}
