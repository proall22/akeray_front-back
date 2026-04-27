import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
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
    private readonly userRepository: Repository<User>,

    @InjectRepository(Owner) 
    private readonly ownerRepository: Repository<Owner>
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

async findById(id: number): Promise<MaintenanceRequest | null> {
  const maintenance = await this.maintenanceRequestRepository.findOne({
    where: { id },
    relations: ['tenant', 'property', 'landlord', 'assignedTo', 'unit', 'property.owner'],
  });
  return maintenance;
}

  async findByTenant(tenant: Tenant): Promise<MaintenanceRequest[]> {
    return this.maintenanceRequestRepository.find({
      where: { tenant: { id: tenant.id } },
      relations: ["property", "landlord", "assignedTo", "unit","owner"],
      order: { createdAt: "DESC" },
    });
  }
async findByOwner(ownerId: number): Promise<MaintenanceRequest[]> {
  return this.maintenanceRequestRepository.find({
    where: {
      property: {
        owner: { id: ownerId },
      },
    },
    relations: ['tenant', 'property', 'landlord', 'assignedTo', 'unit', 'property.owner'],
    order: { createdAt: 'DESC' },
  });
}

  async updateMaintenanceRequest(
    id: number,
    dto: UpdateMaintenanceRequestDto
  ): Promise<MaintenanceRequest> {
    const maintenanceRequest = await this.maintenanceRequestRepository.findOne({
      where: { id },
      relations: ['tenant', 'property', 'landlord', 'assignedTo', 'unit', 'property.owner'],
    });

    if (!maintenanceRequest) {
      throw new NotFoundException(`Maintenance request with id ${id} not found`);
    }

    if (dto.title !== undefined) maintenanceRequest.title = dto.title;
    if (dto.description !== undefined) maintenanceRequest.description = dto.description;
    if (dto.priority !== undefined) maintenanceRequest.priority = dto.priority;
    if (dto.category !== undefined) maintenanceRequest.category = dto.category;
    if (dto.location !== undefined) maintenanceRequest.location = dto.location;
    if (dto.images !== undefined) maintenanceRequest.images = dto.images;
    if (dto.preferredTime !== undefined) maintenanceRequest.preferredTime = dto.preferredTime;
    if (dto.contactPhone !== undefined) maintenanceRequest.contactPhone = dto.contactPhone;
    if (dto.urgentContact !== undefined) maintenanceRequest.urgentContact = dto.urgentContact;
    if (dto.status !== undefined) maintenanceRequest.status = dto.status;

    if (dto.assignedToId !== undefined) {
      const assignedOwner = await this.ownerRepository.findOneBy({ id: dto.assignedToId });
      if (!assignedOwner) {
        throw new NotFoundException(`Owner with id ${dto.assignedToId} not found`);
      }
      maintenanceRequest.assignedTo = assignedOwner;
    }

    if (dto.tenantId !== undefined) {
      const tenant = await this.tenantRepository.findOneBy({ id: dto.tenantId });
      if (!tenant) {
        throw new NotFoundException(`Tenant with id ${dto.tenantId} not found`);
      }
      maintenanceRequest.tenant = tenant;
    }

    if (dto.propertyId !== undefined) {
      const property = await this.propertyRepository.findOne({
        where: { id: dto.propertyId },
        relations: ['owner'],
      });
      if (!property) {
        throw new NotFoundException(`Property with id ${dto.propertyId} not found`);
      }
      maintenanceRequest.property = property;
    }

    if (dto.unitId !== undefined) {
      if (dto.unitId === null) {
        maintenanceRequest.unit = undefined; 
      } else {
        const unit = await this.unitRepository.findOneBy({ id: dto.unitId });
        if (!unit) {
          throw new NotFoundException(`Unit with id ${dto.unitId} not found`);
        }
        maintenanceRequest.unit = unit;
      }
    }

    if (dto.landlordId !== undefined) {
      if (dto.landlordId === null) {
        maintenanceRequest.landlord = undefined; 
      } else {
        const landlord = await this.landlordRepository.findOneBy({ id: dto.landlordId });
        if (!landlord) {
          throw new NotFoundException(`Landlord with id ${dto.landlordId} not found`);
        }
        maintenanceRequest.landlord = landlord;
      }
    }

    return this.maintenanceRequestRepository.save(maintenanceRequest);
  }
async getRequestsByTenantPropertyUnit(
  tenantId: number,
  propertyId?: number,
  unitId?: number,
): Promise<MaintenanceRequest[]> {
  const queryBuilder = this.maintenanceRequestRepository.createQueryBuilder('request')
    .leftJoinAndSelect('request.property', 'property')
    .leftJoinAndSelect('request.unit', 'unit')
    .leftJoinAndSelect('request.tenant', 'tenant')
    .where('tenant.id = :tenantId', { tenantId });

  if (propertyId !== undefined) {
    queryBuilder.andWhere('property.id = :propertyId', { propertyId });
  }

  if (unitId !== undefined) {
    queryBuilder.andWhere('unit.id = :unitId', { unitId });
  }

  return queryBuilder
    .orderBy('request.createdAt', 'DESC')
    .getMany();
}

async findByTenantAndPropertyUnit(tenantId: number, propertyId?: string, unitId?: string) {
  const query = this.maintenanceRequestRepository.createQueryBuilder('request')
    .leftJoinAndSelect('request.property', 'property')
    .leftJoinAndSelect('request.unit', 'unit')
    .where('request.tenantId = :tenantId', { tenantId });

  if (propertyId) {
    query.andWhere('request.propertyId = :propertyId', { propertyId });
  }

  if (unitId) {
    query.andWhere('request.unitId = :unitId', { unitId });
  }

  return query.getMany();
}

async delete(id: number): Promise<void> {
  const result = await this.maintenanceRequestRepository.delete(id);
  if (result.affected === 0) {
    throw new NotFoundException(`Maintenance with ID ${id} not found`);
  }
}


}
