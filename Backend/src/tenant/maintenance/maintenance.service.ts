import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { MaintenanceRequest } from "./maintenance.entity";
import { CreateMaintenanceRequestDto } from "./dto/maintenance-request.dto";
import { Tenant } from "../entities/tenant.entity";
import { Property } from "../../properties/entities/property.entity";
import { Landlord } from "../../landlord/landlord.entity";
import { User } from "../../iam/users/entities/user.entity";
import { Unit } from "../../units/entities/unit.entity"; 

@Injectable()
export class MaintenanceRequestService {
  constructor(
    @InjectRepository(MaintenanceRequest)
    private readonly maintenanceRequestRepository: Repository<MaintenanceRequest>,

    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,

    @InjectRepository(Property)
    private readonly propertyRepository: Repository<Property>,

     @InjectRepository(Unit)
    private readonly unitRepository: Repository<Unit>,  

    @InjectRepository(Landlord)
    private readonly landlordRepository: Repository<Landlord>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>
  ) {}

async createMaintenanceRequest(
  dto: CreateMaintenanceRequestDto & { tenantId: number; propertyId: number; unitId?: number }
): Promise<MaintenanceRequest> {

  const tenant = await this.tenantRepository.findOneBy({ id: dto.tenantId });
  if (!tenant) throw new NotFoundException(`Tenant with id ${dto.tenantId} not found`);

  const property = await this.propertyRepository.findOne({
    where: { id: dto.propertyId },
    relations: ['owner'],
  });
  if (!property) throw new NotFoundException(`Property with id ${dto.propertyId} not found`);
  if (!property.owner) throw new NotFoundException(`Owner for property ${dto.propertyId} not found`);

let unit: Unit | undefined = undefined;
if (dto.unitId) {
  const foundUnit = await this.unitRepository.findOneBy({ id: dto.unitId });
  if (!foundUnit) throw new NotFoundException(`Unit with id ${dto.unitId} not found`);
  unit = foundUnit;
}


  const maintenanceRequest = new MaintenanceRequest();
  maintenanceRequest.title = dto.title;
  maintenanceRequest.description = dto.description;
  maintenanceRequest.priority = dto.priority;
  maintenanceRequest.category = dto.category;
  maintenanceRequest.location = dto.location ?? '';
  maintenanceRequest.images = dto.images ?? [];
  maintenanceRequest.preferredTime = dto.preferredTime ?? '';
  maintenanceRequest.contactPhone = dto.contactPhone ?? '';
  maintenanceRequest.urgentContact = dto.urgentContact ?? '';
  maintenanceRequest.status = 'pending';

  maintenanceRequest.tenant = tenant;
  maintenanceRequest.property = property;
  maintenanceRequest.unit = unit;

  maintenanceRequest.assignedTo = property.owner;

  return this.maintenanceRequestRepository.save(maintenanceRequest);
}

  async getRequestsByTenant(tenantId: number): Promise<MaintenanceRequest[]> {
    return this.maintenanceRequestRepository.find({
      where: { tenant: { id: tenantId } },
      relations: ["property", "landlord", "assignedTo", "unit"],
      order: { createdAt: "DESC" },
    });
  }

async findAllForAdmin(): Promise<MaintenanceRequest[]> {
  const requests = await this.maintenanceRequestRepository.find({
    relations: ['tenant', 'property', 'landlord', 'assignedTo', 'unit'],
    order: { createdAt: 'DESC' },
  });
  return requests;
}


  async findByTenant(tenant: Tenant): Promise<MaintenanceRequest[]> {
    return this.maintenanceRequestRepository.find({
      where: { tenant: { id: tenant.id } },
      relations: ["property", "landlord", "assignedTo", "unit","owner"],
      order: { createdAt: "DESC" },
    });
  }


}
