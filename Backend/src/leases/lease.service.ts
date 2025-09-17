import { Injectable, NotFoundException,BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Lease } from './lease.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { UpdateLeaseDto } from './dto/update-lease.dto';
import { User } from '../iam/users/entities/user.entity';
import { SignLeaseDto } from './dto/sign-lease.dto';
import {CreateLeaseDto} from './dto/create-lease.dto'

@Injectable()
export class LeaseService {
  constructor(
    @InjectRepository(Lease)
    private leaseRepository: Repository<Lease>,

    @InjectRepository(Tenant)
    private tenantRepository: Repository<Tenant>,

    @InjectRepository(Property)
    private propertyRepository: Repository<Property>,

    @InjectRepository(Unit)
    private unitRepository: Repository<Unit>,
  ) {}

async createLease(
  leaseData: Omit<Partial<CreateLeaseDto>, 'tenantId'>,
  user: User,
): Promise<Lease> {
  const tenantId = user.id;

  // Fetch property to check if it has units
  const property = await this.propertyRepository.findOne({
    where: { id: leaseData.propertyId },
    relations: ['units'],
  });

  if (!property) {
    throw new BadRequestException('Property not found.');
  }

  // If property has units, unitId is required
  if (property.units.length > 0 && !leaseData.unitId) {
    throw new BadRequestException('unitId is required for multi-unit properties');
  }

  // Check for existing lease
  let lease = await this.leaseRepository.findOne({
    where: {
      propertyId: leaseData.propertyId,
      unitId: leaseData.unitId ?? undefined,// allow null for standalone
      tenantId: tenantId,
    },
  });

  // If no existing lease, create a new one
  if (!lease) {
    if (!leaseData.startDate || !leaseData.endDate) {
      throw new BadRequestException('Start and end dates are required.');
    }

    lease = this.leaseRepository.create({
      tenantId,
      propertyId: leaseData.propertyId!,
       unitId: leaseData.unitId ?? undefined,
      digitalSignature: leaseData.digitalSignature,
      startDate: new Date(leaseData.startDate),
      endDate: new Date(leaseData.endDate),
      rentAmount: leaseData.rentAmount!,
      status: leaseData.status || 'pending',
    });
  } else {
    // Update existing lease
    if (leaseData.digitalSignature !== undefined) {
      lease.digitalSignature = leaseData.digitalSignature;
    }
    if (leaseData.status !== undefined) {
      lease.status = leaseData.status;
    }
    if (leaseData.startDate) {
      lease.startDate = new Date(leaseData.startDate);
    }
    if (leaseData.endDate) {
      lease.endDate = new Date(leaseData.endDate);
    }
    if (leaseData.rentAmount !== undefined) {
      lease.rentAmount = leaseData.rentAmount;
    }
  }

  try {
    // Save lease
    return await this.leaseRepository.save(lease);
  } catch (error: any) {
    // Check for FK violation on tenantId
    if (error.code === '23503' && error.detail?.includes('tenantId')) {
      throw new BadRequestException(
        'The selected tenant does not exist. Please select a valid tenant.',
      );
    }

    throw error;
  }
}

async findByProperty(propertyId: number): Promise<Lease> {
  const lease = await this.leaseRepository.findOne({
    where: { propertyId },
    relations: ['tenant', 'property', 'unit'],  
  });

  if (!lease) {
    throw new NotFoundException(`Lease not found for property ${propertyId}`);
  }

  return lease;
}
 
  async findAllLeases(): Promise<Lease[]> {
    return this.leaseRepository.find({ relations: ['tenant', 'property', 'unit'] });  // removed 'user'
  }

  async updateLease(id: string, updateData: Partial<Lease>): Promise<Lease> {
    const lease = await this.leaseRepository.findOneBy({ id });
    if (!lease) {
      throw new NotFoundException(`Lease with id ${id} not found`);
    }

    const { id: _, ...fieldsToUpdate } = updateData;

    Object.assign(lease, fieldsToUpdate);

    return this.leaseRepository.save(lease);
  }

  async findByPropertyAndUnit(propertyId: number, unitId: number) {
    return this.leaseRepository.findOne({
      where: {
        propertyId,
        unitId,
      },
      relations: ['tenant', 'property', 'unit'],  
    });
  }


async getTenantsWithPropertyAndUnit() {
  const leases = await this.leaseRepository.find({
    relations: ['tenant', 'property', 'unit'],
  });

  return leases.map(lease => ({
    tenantId: lease.tenant.id,
    tenantFirstName: lease.tenant.firstname,
    tenantLastName: lease.tenant.lastname,
    propertyId: lease.property.id,
    unitId: lease.unit.id,
  }));
}

  async findLeaseById(id: string): Promise<Lease> {
    const lease = await this.leaseRepository.findOne({
      where: { id },
      relations: ['tenant', 'property', 'unit'],  
    });
    if (!lease) throw new NotFoundException(`Lease with ID ${id} not found`);
    return lease;
  }

  async deleteLease(id: number): Promise<void> {
    const result = await this.leaseRepository.delete(id);
    if (result.affected === 0) throw new NotFoundException(`Lease with ID ${id} not found`);
  }

  async findLeaseByPropertyAndUnit(propertyId: number, unitId: number): Promise<Lease> {
    const lease = await this.leaseRepository.findOne({
      where: { propertyId, unitId },
      relations: ['property', 'unit', 'tenant'],  
    });
    if (!lease) throw new NotFoundException(`Lease not found for property ${propertyId} and unit ${unitId}`);
    return lease;
  }

  async findLeasesByOwner(ownerId: number): Promise<Lease[]> {
    return this.leaseRepository.find({
      where: { property: { owner: { id: ownerId } } },
      relations: ['tenant', 'property', 'unit'],  
    });
  }

  async findLeasesByTenant(tenantId: number): Promise<Lease[]> {
    return this.leaseRepository.find({
      where: { tenantId },
      relations: ['tenant', 'property', 'unit'],  
    });
  }

async renewLease(leaseId: string, dto: UpdateLeaseDto) {
  const lease = await this.leaseRepository.findOne({ where: { id: leaseId } });
  if (!lease) {
    throw new NotFoundException('Lease not found');
  }

  if (dto.newStartDate) lease.startDate = new Date(dto.newStartDate);
  if (dto.newEndDate) lease.endDate = new Date(dto.newEndDate);
  if (dto.proposedRent) lease.rentAmount = dto.proposedRent;
  if (dto.proposedDeposit) lease.deposit = dto.proposedDeposit;
  if (dto.status) lease.status = dto.status;
  if (dto.renewalReason) lease.renewalReason = dto.renewalReason;
  if (dto.specialRequests) lease.specialRequests = dto.specialRequests;

  return this.leaseRepository.save(lease);
}


}
