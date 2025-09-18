import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessSetup } from './business-setup.entity';
import { CreateBusinessSetupDto } from './dto/create-business-setup.dto';
import { Lease } from '../leases/lease.entity';
@Injectable()
export class BusinessSetupService {
  constructor(
    @InjectRepository(BusinessSetup)
    private readonly businessRepo: Repository<BusinessSetup>,

    @InjectRepository(Lease)
  private readonly leaseRepository: Repository<Lease>,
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

async findOwnerByTenantId(tenantId: number) {
  const lease = await this.leaseRepository.findOne({ 
    where: { tenantId }, 
    relations: ['property', 'property.owner'] 
  });

  if (!lease) return null;
  return lease.property.owner; 
}

async getByOwner(ownerId: number) {
  const setup = await this.businessRepo.findOne({ where: { ownerId } });
  if (!setup) {
    throw new NotFoundException(`Business setup not found for owner ${ownerId}`);
  }
  return setup;
}


}
