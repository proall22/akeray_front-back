import { Repository } from "typeorm";
import { MaintenanceRequest } from "./maintenance.entity";
import { CreateMaintenanceRequestDto } from "./dto/maintenance-request.dto";
import { UpdateMaintenanceRequestDto } from './dto/update-request.dto';
import { Tenant } from "../entities/tenant.entity";
import { Property } from "../../properties/entities/property.entity";
import { Landlord } from "../../landlord/landlord.entity";
import { User } from "../../iam/users/entities/user.entity";
import { Owner } from "../../owner/entities/owner.entity";
import { Unit } from "../../units/entities/unit.entity";
export declare class MaintenanceRequestService {
    private readonly maintenanceRequestRepository;
    private readonly tenantRepository;
    private readonly propertyRepository;
    private readonly unitRepository;
    private readonly landlordRepository;
    private readonly userRepository;
    private readonly ownerRepository;
    constructor(maintenanceRequestRepository: Repository<MaintenanceRequest>, tenantRepository: Repository<Tenant>, propertyRepository: Repository<Property>, unitRepository: Repository<Unit>, landlordRepository: Repository<Landlord>, userRepository: Repository<User>, ownerRepository: Repository<Owner>);
    createMaintenanceRequest(dto: CreateMaintenanceRequestDto & {
        tenantId: number;
        propertyId: number;
        unitId?: number;
    }): Promise<MaintenanceRequest>;
    getRequestsByTenant(tenantId: number): Promise<MaintenanceRequest[]>;
    findAllForAdmin(): Promise<MaintenanceRequest[]>;
    findById(id: number): Promise<MaintenanceRequest | null>;
    findByTenant(tenant: Tenant): Promise<MaintenanceRequest[]>;
    findByOwner(ownerId: number): Promise<MaintenanceRequest[]>;
    updateMaintenanceRequest(id: number, dto: UpdateMaintenanceRequestDto): Promise<MaintenanceRequest>;
    getRequestsByTenantPropertyUnit(tenantId: number, propertyId?: number, unitId?: number): Promise<MaintenanceRequest[]>;
    findByTenantAndPropertyUnit(tenantId: number, propertyId?: string, unitId?: string): Promise<MaintenanceRequest[]>;
    delete(id: number): Promise<void>;
}
