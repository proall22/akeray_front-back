import { Injectable, NotFoundException, BadRequestException ,Logger} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Payment } from './payment.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Lease } from '../leases/lease.entity';
import { Property } from '../properties/entities/property.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Invoice } from '../invoice/invoice.entity'; 
import { Cron, CronExpression } from '@nestjs/schedule';
import { In } from 'typeorm';
import { PaymentStatus } from '../shared/enums/payment-status.enum'; 


@Injectable()
export class PaymentsService {
   private readonly logger = new Logger(PaymentsService.name);
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,

     @InjectRepository(Property)
    private readonly propertyRepository: Repository<Property>,

    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,

    @InjectRepository(Lease)
    private readonly leaseRepository: Repository<Lease>,

      @InjectRepository(Invoice) 
    private readonly invoiceRepository: Repository<Invoice>,  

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
    lease = await this.leaseRepository.findOne({
      where: { id: dto.leaseId },
      relations: ['unit', 'property'],
    });
    if (!lease) throw new NotFoundException('Lease not found');
  } else {
    lease = tenant.leases.length > 0 ? tenant.leases[0] : null;
  }

  if (!lease) {
    throw new BadRequestException('No lease found for tenant');
  }

  const toDate = (dateStr?: string): Date | undefined => {
    if (!dateStr) return undefined;
    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? undefined : date;
  };

  const existingPayment = await this.paymentRepository.findOne({
    where: {
      tenant: { id: tenantId },
      lease: { id: lease.id },
      status: In(['unpaid', 'rejected', 'overdue']),
    },
  });

  if (existingPayment) {
    existingPayment.amount = dto.amount;
    existingPayment.paymentMethod = dto.paymentMethod;
    existingPayment.status = dto.status ?? PaymentStatus.PENDING; 
    existingPayment.referenceNumber = dto.referenceNumber;
    existingPayment.notes = dto.notes;
    existingPayment.dueDate = toDate(dto.dueDate);
    existingPayment.paidDate = dto.status === PaymentStatus.PAID ? new Date() : toDate(dto.paidDate);
    existingPayment.month = dto.month;

    return this.paymentRepository.save(existingPayment);
  } else {
    const paymentData: Partial<Payment> = {
      tenant,
      amount: dto.amount,
      paymentMethod: dto.paymentMethod,
      status: dto.status ?? PaymentStatus.UNPAID,
      referenceNumber: dto.referenceNumber,
      notes: dto.notes,
      dueDate: toDate(dto.dueDate),
      paidDate: dto.status === PaymentStatus.PAID ? new Date() : toDate(dto.paidDate),
      month: dto.month,
      date: toDate(dto.date),
      lease,
    };

    if (lease.unit?.monthlyRent) {
      (paymentData as any).monthlyRent = lease.unit.monthlyRent;
    }

    return this.paymentRepository.save(this.paymentRepository.create(paymentData));
  }
}

@Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
async markOverduePayments() {
const now = new Date();
const unpaidPayments = await this.paymentRepository.find({
where: { status: 'unpaid' },
});


const overduePayments = unpaidPayments.filter(payment => {
return payment.dueDate && new Date(payment.dueDate) < now;
});


for (const payment of overduePayments) {
payment.status = 'overdue';
await this.paymentRepository.save(payment);
this.logger.log(`Payment ID ${payment.id} marked as overdue.`);
}


if (overduePayments.length > 0) {
this.logger.log(`Marked ${overduePayments.length} payments as overdue.`);
}
}

async updatePayment(paymentId: string, dto: Partial<CreatePaymentDto>): Promise<Payment> {
  const existingPayment = await this.paymentRepository.findOne({
    where: { id: paymentId },
    relations: [
      'tenant',
      'lease',
      'lease.unit',
      'lease.unit.property',
      'lease.property',
    ],
  });

  if (!existingPayment) {
    throw new NotFoundException('Payment not found');
  }

  if (existingPayment.tenant.id !== dto.tenantId) {
    throw new BadRequestException('Unauthorized update attempt');
  }
  if (dto.amount !== undefined) existingPayment.amount = dto.amount;
  if (dto.paymentMethod) existingPayment.paymentMethod = dto.paymentMethod;
  if (dto.referenceNumber) existingPayment.referenceNumber = dto.referenceNumber;
  if (dto.notes) existingPayment.notes = dto.notes;
  if (dto.dueDate) existingPayment.dueDate = new Date(dto.dueDate);
  if (dto.month) existingPayment.month = dto.month;
  if (dto.date) existingPayment.date = new Date(dto.date);

  existingPayment.status = 'pending';

 existingPayment.date = new Date();
  if ((dto as any).uploadedDocuments) {
    (existingPayment as any).uploadedDocuments = (dto as any).uploadedDocuments;
  }

  return this.paymentRepository.save(existingPayment);
}



async verifyPaymentRequest(id: string, status: 'paid' | 'rejected', rejectionReason?: string) {
  const payment = await this.paymentRepository.findOne({
    where: { id },
    relations: ['lease', 'lease.property', 'lease.unit'], 
  });

  if (!payment) {
    throw new NotFoundException(`Payment with ID ${id} not found`);
  }

  if (!['paid', 'rejected'].includes(status)) {
    throw new BadRequestException('Invalid status provided');
  }

  payment.status = status;

  if (status === 'rejected') {
    payment.rejectionReason = rejectionReason || 'No reason provided';
  } else {
    payment.rejectionReason = null;
    payment.paidDate = new Date(); 
  }

  await this.paymentRepository.save(payment);

  if (status === 'paid') {
    const lease = payment.lease;

    console.log('Looking for invoice:', {
      tenantId: lease.tenantId,
      propertyId: lease.propertyId,
      unitId: lease.unitId,
    });

    const invoice = await this.invoiceRepository.findOne({
      where: {
        tenantId: lease.tenantId,
        propertyId: lease.propertyId,
        unitId: lease.unitId,
      },
    });

    console.log('Invoice found:', invoice);

    if (invoice) {
      invoice.status = 'paid';
      await this.invoiceRepository.save(invoice);
      console.log('Invoice status updated to paid');
    } else {
      console.warn(`Invoice not found for tenant ${lease.tenantId}, property ${lease.propertyId}, unit ${lease.unitId}`);
    }
  }

  return payment;
}




  async deletePayment(id: string): Promise<void> {
    const payment = await this.paymentRepository.findOne({ where: { id } });
    if (!payment) throw new NotFoundException('Payment not found');
    await this.paymentRepository.remove(payment);
  }

  async getUnpaidPaymentsByTenantAndProperty(
  tenantId: number,
  propertyId: number,
  unitId?: number
): Promise<Payment[]> {
  const query = this.paymentRepository
    .createQueryBuilder('payment')
    .leftJoin('payment.lease', 'lease')
    .where('lease.tenantId = :tenantId', { tenantId })
    .andWhere('lease.propertyId = :propertyId', { propertyId })
    .andWhere('payment.status = :status', { status: 'unpaid' });

  if (unitId) {
    query.andWhere('lease.unitId = :unitId', { unitId });
  }

  return query.getMany();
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
