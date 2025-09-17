import { Repository } from "typeorm";
import { MaintenanceRequest } from "./maintenance.entity";
import { CreateMaintenanceRequestDto } from "./dto/maintenance-request.dto";
import { Tenant } from "../entities/tenant.entity";
import { Property } from "../../properties/entities/property.entity";
import { Landlord } from "../../landlord/landlord.entity";
import { User } from "../../iam/users/entities/user.entity";
import { Unit } from "../../units/entities/unit.entity";
export declare class MaintenanceRequestService {
    private readonly maintenanceRequestRepository;
    private readonly tenantRepository;
    private readonly propertyRepository;
    private readonly unitRepository;
    private readonly landlordRepository;
    private readonly userRepository;
    constructor(maintenanceRequestRepository: Repository<MaintenanceRequest>, tenantRepository: Repository<Tenant>, propertyRepository: Repository<Property>, unitRepository: Repository<Unit>, landlordRepository: Repository<Landlord>, userRepository: Repository<User>);
    createMaintenanceRequest(dto: CreateMaintenanceRequestDto & {
        tenantId: number;
        propertyId: number;
        unitId?: number;
    }): Promise<MaintenanceRequest>;
    getRequestsByTenant(tenantId: number): Promise<MaintenanceRequest[]>;
    findAllForAdmin(): Promise<MaintenanceRequest[]>;
    findByTenant(tenant: Tenant): Promise<MaintenanceRequest[]>;
}
