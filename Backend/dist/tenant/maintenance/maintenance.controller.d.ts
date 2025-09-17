import { MaintenanceRequestService } from './maintenance.service';
import { CreateMaintenanceRequestDto } from './dto/maintenance-request.dto';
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
    getMaintenanceRequests(tenantId: number): Promise<import("./maintenance.entity").MaintenanceRequest[]>;
    getAllMaintenanceRequests(): Promise<import("./maintenance.entity").MaintenanceRequest[]>;
}
