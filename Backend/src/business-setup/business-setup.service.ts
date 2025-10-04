import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessSetup } from './business-setup.entity';
import { CreateBusinessSetupDto } from './dto/create-business-setup.dto';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Lease } from '../leases/lease.entity';
import { Sale } from '../sales/sales.entity';

@Injectable()
export class BusinessSetupService {
  constructor(
    @InjectRepository(BusinessSetup)
    private readonly businessRepo: Repository<BusinessSetup>,

      @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,

    @InjectRepository(Lease)
  private readonly leaseRepository: Repository<Lease>,

  @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,
  ) {}

  async createOrUpdate(ownerId: number, dto: CreateBusinessSetupDto) {
    let setup = await this.businessRepo.findOne({ where: { ownerId } });

    if (setup) {
      Object.assign(setup, dto);
    } else {
      setup = this.businessRepo.create({ ownerId, ...dto });
    }

    return await this.businessRepo.save(setup);
  }

async getBusinessSetupWithTenants(ownerId: number) {
    const setup = await this.businessRepo.findOne({ where: { ownerId } });
    if (!setup) {
      throw new NotFoundException(`Business setup not found for owner ${ownerId}`);
    }

    // Get tenants via leases
    const leaseTenants = await this.leaseRepository
      .createQueryBuilder('lease')
      .leftJoinAndSelect('lease.tenant', 'tenant')
      .leftJoin('lease.property', 'property')
      .where('property.ownerId = :ownerId', { ownerId })
      .select(['tenant.id', 'tenant.firstName', 'tenant.lastName', 'tenant.email']) // Adjust tenant fields as needed
      .getMany();

    // Extract tenant entities from leases
    const leaseTenantEntities = leaseTenants.map(l => l.tenant);

    // Get tenants via confirmed sales
    const saleTenants = await this.salesRepository
      .createQueryBuilder('sale')
      .leftJoinAndSelect('sale.tenant', 'tenant')
      .leftJoin('sale.property', 'property')
      .where('property.ownerId = :ownerId', { ownerId })
      .andWhere('sale.status = :status', { status: 'confirmed' })
      .select(['tenant.id', 'tenant.firstName', 'tenant.lastName', 'tenant.email'])
      .getMany();

    const saleTenantEntities = saleTenants.map(s => s.tenant);

    // Combine tenants, remove duplicates by tenant ID
    const combinedTenantsMap = new Map<number, Tenant>();

    leaseTenantEntities.forEach(t => combinedTenantsMap.set(t.id, t));
    saleTenantEntities.forEach(t => combinedTenantsMap.set(t.id, t));

    const combinedTenants = Array.from(combinedTenantsMap.values());

    return {
      businessSetup: setup,
      tenants: combinedTenants,
    };
  }

async getByOwner(ownerId: number) {
  const setup = await this.businessRepo.findOne({ where: { ownerId } });
  if (!setup) {
    throw new NotFoundException(`Business setup not found for owner ${ownerId}`);
  }
  return setup;
}


}
