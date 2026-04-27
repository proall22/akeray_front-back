import { Injectable, NotFoundException,BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository ,In} from 'typeorm';

import { Lease } from './lease.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { UpdateLeaseDto } from './dto/update-lease.dto';
import { User } from '../iam/users/entities/user.entity';
import { SignLeaseDto } from './dto/sign-lease.dto';
import {CreateLeaseDto} from './dto/create-lease.dto'
import { CreateInvoiceDto } from '../invoice/dto/create-invoice.dto';
import { CreatePaymentDto } from '../payments/dto/create-payment.dto';
import { PaymentsService } from '../payments/payments.service';
import { InvoiceService } from '../invoice/invoice.service';
import { InvoiceStatus } from '../shared/enums/invoice-status.enum';
import { PaymentStatus } from '../shared/enums/payment-status.enum';
import { Invoice } from '../invoice/invoice.entity';
import { Payment } from '../payments/payment.entity';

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
        @InjectRepository(Invoice) 
    private invoiceRepository: Repository<Invoice>,

    @InjectRepository(Payment) 
    private paymentRepository: Repository<Payment>,
    private readonly paymentsService: PaymentsService,
      private readonly invoiceService: InvoiceService, 
  ) {}

async createLease(
  leaseData: Omit<Partial<CreateLeaseDto>, 'tenantId'>,
  user: User,
): Promise<Lease> {
  const tenantId = user.id;

  const property = await this.propertyRepository.findOne({
    where: { id: leaseData.propertyId },
    relations: ['units'],
  });

  if (!property) {
    throw new BadRequestException('Property not found.');
  }
  if (property.units.length > 0 && !leaseData.unitId) {
    throw new BadRequestException('unitId is required for multi-unit properties.');
  }
  let lease = await this.leaseRepository.findOne({
    where: {
      propertyId: leaseData.propertyId,
      unitId: leaseData.unitId ?? undefined,
      tenantId: tenantId,
    },
  });

  if (!lease) {
    const startDate = leaseData.startDate ? new Date(leaseData.startDate) : new Date();

    if (!leaseData.endDate) {
      throw new BadRequestException('End date is required.');
    }
    const endDate = new Date(leaseData.endDate);

    lease = this.leaseRepository.create({
      tenantId,
      propertyId: leaseData.propertyId!,
      unitId: leaseData.unitId ?? undefined,
      digitalSignature: leaseData.digitalSignature,
      startDate,
      endDate,
      rentAmount: leaseData.rentAmount!,
      status: leaseData.status || 'pending',
    });
  } else {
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
  const savedLease = await this.leaseRepository.save(lease);
  await this.generateInvoiceAndPaymentForLease(savedLease);
  return savedLease;
} catch (error: any) {
  if (error.code === '23503' && error.detail?.includes('tenantId')) {
    throw new BadRequestException(
      'The selected tenant does not exist. Please select a valid tenant.',
    );
  }
  throw error;
}

}

async generateInvoiceAndPaymentForLease(lease: Lease) {
  const leaseWithRelations = await this.leaseRepository.findOne({
    where: { id: lease.id },
    relations: ['property', 'property.owner'],
  });

  if (!leaseWithRelations) {
    throw new BadRequestException('Lease not found');
  }

  const ownerId = leaseWithRelations.property?.owner?.id;
  if (!ownerId) {
    throw new BadRequestException('Owner ID not found on lease property');
  }

  if (!lease.tenantId || !lease.rentAmount) {
    throw new BadRequestException('Incomplete lease data for invoice and payment creation');
  }

  const now = new Date();
  const dueDate = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000); 

  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const amount = lease.rentAmount;

  const vatAmount = amount * 0.15;
  const invoiceWhere: any = {
    tenant: { id: lease.tenantId },
    property: { id: lease.propertyId },
    invoiceType: 'rent',
    description: `Rent invoice for lease ID ${lease.id}`,
    month: currentMonth,
    year: currentYear,
  };

  if (lease.unitId) {
    invoiceWhere.unit = { id: lease.unitId };
  }

  const existingInvoice = await this.invoiceRepository.findOne({
    where: invoiceWhere,
  });

  if (!existingInvoice) {
    const invoiceDto: CreateInvoiceDto = {
      tenantId: lease.tenantId,
      propertyId: lease.propertyId,
      unitId: lease.unitId ?? undefined,
      invoiceType: 'rent',
      status: InvoiceStatus.SENT,
      amount: amount,
      vatAmount: vatAmount,
      description: `Rent invoice for lease ID ${lease.id}`,
      dueDate: dueDate,
      month: currentMonth,
      year: currentYear,
    };

    await this.invoiceService.createInvoice(ownerId, invoiceDto);
  }

  const existingPayment = await this.paymentRepository.findOne({
    where: {
      tenant: { id: lease.tenantId },
      lease: { id: lease.id },
      status: In([PaymentStatus.UNPAID, PaymentStatus.OVERDUE, PaymentStatus.REJECTED]),
    },
  });

  if (!existingPayment) {
    const paymentDto: CreatePaymentDto = {
      tenantId: lease.tenantId,
      leaseId: lease.id,
      propertyId: lease.propertyId,
      amount: lease.rentAmount,
      paymentMethod: 'bank_transfer',
      status: PaymentStatus.UNPAID,
      notes: 'Please pay your payment.',
      dueDate: dueDate.toISOString(),
      date: now.toISOString(),
    };

    await this.paymentsService.createPayment(paymentDto);
  }
}


async updateAvailability(propertyId: number, status: 'vacant' | 'occupied') {
  const property = await this.propertyRepository.findOne({ where: { id: propertyId } });
  if (!property) throw new NotFoundException('Property not found');

  property.availability = status;
  return await this.propertyRepository.save(property);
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
    return this.leaseRepository.find({ relations: ['tenant', 'property', 'unit'] });  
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

async deleteLease(id: string): Promise<void> {
  await this.paymentRepository
    .createQueryBuilder()
    .delete()
    .where('leaseId = :leaseId', { leaseId: id })
    .execute();
  const result = await this.leaseRepository.delete(id);
  if (result.affected === 0) {
    throw new NotFoundException(`Lease with ID ${id} not found`);
  }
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
