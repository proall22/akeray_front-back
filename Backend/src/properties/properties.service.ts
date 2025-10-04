import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan , In} from 'typeorm';

import { Property } from './entities/property.entity';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { Role } from 'src/shared/enums/role.enum';
import { AccountStatus } from 'src/iam/users/enums/account-status.enum';
import { Owner } from 'src/owner/entities/owner.entity';
import { Admin } from 'src/admin/entities/admin.entity';
import { Lease } from 'src/leases/lease.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Payment } from '../payments/payment.entity';
import { Unit } from '../units/entities/unit.entity'; 

@Injectable()
export class OwnerPropertiesService {
  constructor(
    @InjectRepository(Property)
    private readonly propertyRepository: Repository<Property>,

    @InjectRepository(Owner)
    private readonly ownerRepository: Repository<Owner>,

    @InjectRepository(Admin)
    private readonly adminRepository: Repository<Admin>,

    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,

    @InjectRepository(Lease)
  private readonly leaseRepository: Repository<Lease>,

  @InjectRepository(Payment)
  private readonly paymentRepository: Repository<Payment>,

  @InjectRepository(Unit)
    private readonly unitRepository: Repository<Unit>,
  ) {}

async createProperty(
  userId: number,
  dto: CreatePropertyDto,
  userRole: Role,
): Promise<Property> {
  const user =
    userRole === Role.OWNER
      ? await this.ownerRepository.findOne({ where: { id: userId } })
      : await this.adminRepository.findOne({ where: { id: userId } });

  if (!user) {
    throw new NotFoundException(`${userRole} not found`);
  }
  if (userRole === Role.OWNER) {
    const owner = user as Owner;
    if (owner.status !== AccountStatus.APPROVED || !owner.verified) {
      throw new ForbiddenException(
        'Your account must be approved and verified by admin before adding properties',
      );
    }
  }

  const units: Unit[] = dto.units?.map(unitDto =>
    this.unitRepository.create({
      unitNumber: unitDto.unitNumber,
      listingType: unitDto.listingType,
      unitType: unitDto.unitType,
      size: unitDto.size,
      bedrooms: unitDto.bedrooms,
      bathrooms: unitDto.bathrooms,
      monthlyRent: unitDto.monthlyRent,
      salePrice: unitDto.salePrice,
      deposit: unitDto.securityDeposit ?? 60000, 
      status: unitDto.status,
      description: unitDto.description,
      images: unitDto.images,
      availableFrom: unitDto.availableFrom,
    }),
  ) || [];

  const propertyData: Partial<Property> = {
    name: dto.name,
    description: dto.description,
    type: dto.type,
    address: dto.address,
    city: dto.city,
    area: dto.area,
    googleMapLink: dto.googleMapLink,
    totalUnits: dto.totalUnits,
    pricePerUnit: dto.pricePerUnit,
    yearBuilt: dto.yearBuilt,
    bedrooms: dto.bedrooms,
    bathrooms: dto.bathrooms,
    squareMeters: dto.squareMeters,
    amenities: dto.amenities,
    minLeaseTerm: dto.minLeaseTerm,
    images: dto.images,
    featured: dto.featured,
    status: dto.status || 'active',
    payForFeatured: dto.payForFeatured,
    featuredDuration: dto.featuredDuration,
    role: userRole,
    units,
    listingType: dto.listingType,
    monthlyRent: dto.monthlyRent,
    salePrice: dto.salePrice,
  };

  if (userRole === Role.OWNER) {
    propertyData.owner = user as Owner;
  } else if (userRole === Role.ADMIN) {
     propertyData.owner = undefined;
  }

  const property = this.propertyRepository.create(propertyData);
  return this.propertyRepository.save(property);
}

async updateProperty(
  propertyId: number,
  userId: number,
  userRole: Role,
  dto: UpdatePropertyDto,
): Promise<Property> {
  const property = await this.propertyRepository.findOne({
    where: { id: propertyId },
    relations: ['owner'],
  });

  if (!property) {
    throw new NotFoundException('Property not found');
  }

  if (userRole === Role.OWNER && property.owner?.id !== userId) {
    throw new ForbiddenException('You do not own this property, Access Denied');
  }
  if (dto.images && dto.images.length > 0) {
    property.images = dto.images;
  }

  delete dto.images; 

  Object.assign(property, dto);

  return this.propertyRepository.save(property);
}


async deleteProperty(
  propertyId: number,
  userId: number,
  userRole: Role,
): Promise<void> {
  const property = await this.propertyRepository.findOne({
    where: { id: propertyId },
    relations: ['owner'],
  });

  if (!property) {
    throw new NotFoundException('Property not found');
  }

  if (userRole === Role.OWNER && property.owner?.id !== userId) {
    throw new ForbiddenException('You do not own this property');
  }

  const leases = await this.leaseRepository.find({
    where: { property: { id: propertyId } },
  });

  const leaseIds = leases.map(lease => lease.id);

  if (leaseIds.length > 0) {
    await this.paymentRepository.delete({ lease: In(leaseIds) });
  }

  await this.leaseRepository.delete({ property: { id: propertyId } });

  await this.propertyRepository.remove(property);
}


  async getAllProperties(): Promise<Property[]> {
    return this.propertyRepository.find({
      relations: ['owner', 'units'],
    });
  }

async getPropertyById(
  id: number,
  userId: number,
  userRole: Role,
): Promise<Property> {
  const property = await this.propertyRepository.findOne({
    where: { id },
    relations: ['owner', 'units'],
  });

  if (!property) {
    console.log(`Property with ID ${id} not found`);
    throw new NotFoundException('Property not found');
  }

  console.log(`Property owner ID: ${property.owner?.id}, Request user ID: ${userId}, userRole: ${userRole}`);

  if (userRole === Role.OWNER && property.owner?.id !== userId) {
    console.log('Access denied: user does not own the property');
    throw new ForbiddenException('You do not have permission to access this property');
  }

  return property;
}

async findPropertyById(
  id: number,
  userId: number,
  userRole: Role,
): Promise<Property> {
  const property = await this.propertyRepository.findOne({
    where: { id },
    relations: ['tenant','owner', 'units'],
  });

  if (!property) {
    console.log(`Property with ID ${id} not found`);
    throw new NotFoundException('Property not found');
  }

  console.log(`Property owner ID: ${property.owner?.id}, Request user ID: ${userId}, userRole: ${userRole}`);

  if (userRole === Role.OWNER && property.owner?.id !== userId) {
    console.log('Access denied: user does not own the property');
    throw new ForbiddenException('You do not have permission to access this property');
  }

  return property;
}

 async countPropertiesByOwner(ownerId: number): Promise<number> {
    return this.propertyRepository.count({ where: { ownerId } });
  }


async getPropertiesByOwner(ownerId: number): Promise<Property[]> {
  return this.propertyRepository.find({
    where: { owner: { id: ownerId } },
    relations: ['units'], 
  });
}



async getTenantsByPropertyId(propertyId: number): Promise<Tenant[]> {
  const leases = await this.leaseRepository.find({
    where: { propertyId },
    relations: ['tenant'],  
  });
  const tenantsMap = new Map<number, Tenant>();
  for (const lease of leases) {
    if (lease.tenant && !tenantsMap.has(lease.tenant.id)) {
      tenantsMap.set(lease.tenant.id, lease.tenant);
    }
  }

  return Array.from(tenantsMap.values());
}

async getUnitsByPropertyId(propertyId: number): Promise<Unit[]> {
  return this.unitRepository.find({
    where: { property: { id: propertyId } },
    relations: ['property'],
  });
}


  async calculateTotalRevenue(ownerId: number): Promise<number> {
    const totalRevenue = 850000;
    return totalRevenue;
  }

  async calculateOccupancyRate(ownerId: number): Promise<number> {
    const occupancyRate = 92;
    return occupancyRate;
  }

async getPropertiesByTenant(tenantId: number): Promise<Property[]> {
  const tenant = await this.tenantRepository.findOne({
    where: { id: tenantId },
    relations: ['property', 'leases', 'leases.unit', 'leases.unit.property'],
  });

  if (!tenant) {
    throw new NotFoundException('Tenant not found');
  }

  const propertiesSet = new Map<number, Property>();

  if (tenant.property) {
    propertiesSet.set(tenant.property.id, tenant.property);
  }

  if (tenant.leases?.length) {
    for (const lease of tenant.leases) {
      const leaseProperty = lease.unit?.property;
      if (leaseProperty) {
        propertiesSet.set(leaseProperty.id, leaseProperty);
      }
    }
  }

  const properties = Array.from(propertiesSet.values());

  if (properties.length === 0) {
    throw new NotFoundException('No properties found for this tenant');
  }
  const propertyIds = properties.map(p => p.id);

const propertiesWithOwners = await this.propertyRepository.find({
  where: {
    id: In(propertyIds),
  },
  relations: ['owner'],
});


  return propertiesWithOwners;
}


async countPaidActiveTenants(ownerId: number): Promise<number> {
  const qb = this.tenantRepository.createQueryBuilder('tenant')
    .innerJoin('tenant.property', 'property', 'property.ownerId = :ownerId', { ownerId })
    .innerJoin('tenant.payments', 'payment', 'payment.status = :paidStatus', { paidStatus: 'paid' })
    .where('tenant.status = :approvedStatus', { approvedStatus: AccountStatus.APPROVED })
    .select('COUNT(DISTINCT tenant.id)', 'count');

  const result = await qb.getRawOne();
  return parseInt(result.count, 10);
}


async getAvailablePropertiesForTenants(): Promise<Property[]> {
  return this.propertyRepository
    .createQueryBuilder('property')
    .leftJoinAndSelect('property.units', 'unit')
    .leftJoinAndSelect('property.owner', 'owner')
    .where('property.status = :status', { status: 'active' })
    .andWhere(
      '(property.totalUnits = 0 OR unit.id IS NOT NULL AND unit.availability = :vacant)',
      { vacant: 'vacant' }
    )
    .getMany();
}

  async getPropertiesWithAvailableUnits() {
    const properties = await this.propertyRepository.find({ relations: ['units'] });

    return properties.map(property => {
      const availableUnits = property.units.filter(unit => unit.status === 'vacant').length;
      return {
        ...property,
        availableUnits,
      };
    });
  }
}
