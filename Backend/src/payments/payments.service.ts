import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Payment } from './payment.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Lease } from '../leases/lease.entity';
import { Property } from '../properties/entities/property.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,

     @InjectRepository(Property)
    private readonly propertyRepository: Repository<Property>,

    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,

    @InjectRepository(Lease)
    private readonly leaseRepository: Repository<Lease>,
  ) {}

async createPayment(dto: CreatePaymentDto): Promise<Payment> {
  const tenantId = dto.tenantId;

  if (typeof tenantId !== 'number') {
    throw new BadRequestException('Invalid tenant ID');
  }

  const tenant = await this.tenantRepository.findOne({ 
    where: { id: tenantId },
    relations: ['leases'],
  });
  if (!tenant) throw new NotFoundException('Tenant not found');

  let lease: Lease | null = null;
  if (dto.leaseId) {
    lease = await this.leaseRepository.findOne({ where: { id: dto.leaseId }, relations: ['unit', 'property'] });
    if (!lease) throw new NotFoundException('Lease not found');
  } else {
    lease = tenant.leases.length > 0 ? tenant.leases[0] : null;
  }

  const toDate = (dateStr?: string): Date | undefined => {
    if (!dateStr) return undefined;
    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? undefined : date;
  };

  const paymentData: Partial<Payment> = {
    tenant,
    amount: dto.amount,
    paymentMethod: dto.paymentMethod,
    status: dto.status || 'unpaid',
    referenceNumber: dto.referenceNumber,
    notes: dto.notes,
    dueDate: toDate(dto.dueDate),
    paidDate: dto.status === 'paid' ? new Date() : toDate(dto.paidDate),
    month: dto.month,
    date: toDate(dto.date),
  };

  if (lease) {
    paymentData.lease = lease;

    if (lease.unit?.monthlyRent) {
      (paymentData as any).monthlyRent = lease.unit.monthlyRent;
    }
  }

  // Save the payment first
  const payment = await this.paymentRepository.save(this.paymentRepository.create(paymentData));

  // ✅ Automatically mark standalone property as occupied if payment is completed
  if (dto.status === 'paid') {
    // Use lease.unit.property or fallback
    const propertyId = lease?.unit?.property?.id || lease?.property?.id;
    if (propertyId) {
      const property = await this.propertyRepository.findOne({ where: { id: propertyId } });
      if (property && property.totalUnits === 0) {
        property.availability = 'occupied';
        await this.propertyRepository.save(property);
      }
    }
  }

  return payment;
}


  async deletePayment(id: string): Promise<void> {
    const payment = await this.paymentRepository.findOne({ where: { id } });
    if (!payment) throw new NotFoundException('Payment not found');
    await this.paymentRepository.remove(payment);
  }

  async getPaymentById(id: string): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: [
        'tenant',
        'lease',
        'lease.property',
        'lease.property.owner',
        'lease.unit',
      ],
    });
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  async getPaymentsByTenant(tenantId: number): Promise<Payment[]> {
    const id = Number(tenantId);
    if (isNaN(id)) throw new BadRequestException('Invalid tenant ID');

    return this.paymentRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.lease', 'lease')
      .leftJoinAndSelect('lease.tenant', 'tenant')
      .leftJoinAndSelect('lease.property', 'property')
      .leftJoinAndSelect('lease.unit', 'unit')
      .where('lease.tenantId = :id', { id })
      .orderBy('payment.date', 'DESC')
      .getMany();
  }
 async getPaymentsByOwner(ownerId: number): Promise<Payment[]> {
  const id = Number(ownerId);
  if (isNaN(id)) throw new BadRequestException('Invalid owner ID');

return this.paymentRepository
  .createQueryBuilder('payment')
  .leftJoinAndSelect('payment.lease', 'lease')
  .leftJoinAndSelect('lease.tenant', 'tenant')
  .leftJoinAndSelect('lease.property', 'property')
  .addSelect(['property.id'])
  .leftJoinAndSelect('lease.unit', 'unit')
  .addSelect(['unit.id'])
  .addSelect(['tenant.id', 'tenant.firstname', 'tenant.lastname' ,'tenant.profileImage'])  
  .where('property.ownerId = :id', { id }) 
  .orderBy('payment.date', 'DESC')
  .getMany();


}


async countTenantsByOwner(ownerId: number): Promise<number> {
  return this.tenantRepository
    .createQueryBuilder("tenant")
    .innerJoin("tenant.leases", "lease")
    .innerJoin("lease.property", "property")
    .where("property.ownerId = :ownerId", { ownerId })
    .getCount();
}

  async getPaymentsByLease(leaseId: string): Promise<Payment[]> {
    if (!leaseId) throw new BadRequestException('Invalid lease ID');

    return this.paymentRepository.find({
      where: { lease: { id: leaseId } },
      relations: [
        'tenant',
        'lease',
        'lease.property',
        'lease.property.owner',
        'lease.unit',
      ],
    });
  }
async getPaymentsByLeaseId(leaseId: string) {
  return this.paymentRepository.find({
    where: { lease: { id: leaseId } },
    relations: [
      'tenant',
      'lease',
      'lease.property',
      'lease.property.owner',
      'lease.unit',
    ],
  });
}


  async getAllPayments(): Promise<Payment[]> {
    return this.paymentRepository.find({
      relations: [
        'tenant',
        'lease',
        'lease.property',
        'lease.property.owner',
        'lease.unit',
      ],
    });
  }
  async getPaymentSummaryByOwner(ownerId: number) {
  if (isNaN(ownerId)) throw new BadRequestException('Invalid owner ID');

  const startDate = new Date(new Date().getFullYear(), 0, 1); 
  const endDate = new Date(new Date().getFullYear(), 11, 31);

  const rawData = await this.paymentRepository
    .createQueryBuilder('payment')
    .leftJoin('payment.lease', 'lease')
    .leftJoin('lease.property', 'property')
    .where('property.ownerId = :ownerId', { ownerId })
    .andWhere('payment.date BETWEEN :startDate AND :endDate', { startDate, endDate })
    .select([
      "TO_CHAR(payment.date, 'Mon') AS month",
      'SUM(payment.amount) AS collected',
      'SUM(COALESCE(lease.unit.monthlyRent, 0)) AS expected'
    ])
    .groupBy("TO_CHAR(payment.date, 'Mon')")
    .orderBy("MIN(payment.date)", 'ASC')
    .getRawMany();

  return rawData.map((item) => {
    const collected = Number(item.collected) || 0;
    const expected = Number(item.expected) || 0;
    const rate = expected === 0 ? 0 : Math.min(100, Math.round((collected / expected) * 100));
    return {
      month: item.month,
      collected,
      expected,
      rate,
    };
  });
}
}
