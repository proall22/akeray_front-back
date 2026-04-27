import { Injectable, NotFoundException ,BadRequestException} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PurchasePayment } from './PurchasePayment.entity';
import { CreatePurchasePaymentDto } from './dto/create-purchase-payment.dto';
import { Sale } from 'src/sales/sales.entity';
import { Property } from 'src/properties/entities/property.entity';
import { Unit } from 'src/units/entities/unit.entity';
import { Invoice } from 'src/invoice/invoice.entity';

import { Cron, CronExpression } from '@nestjs/schedule';
import { LessThan, Not } from 'typeorm';
import { Logger } from '@nestjs/common';

@Injectable()
export class PurchasePaymentService {
   private readonly logger = new Logger(PurchasePaymentService.name);
  constructor(
    @InjectRepository(PurchasePayment)
    private readonly paymentRepository: Repository<PurchasePayment>,

    @InjectRepository(Sale)
    private readonly saleRepository: Repository<Sale>,

    @InjectRepository(Property)
    private readonly propertyRepository: Repository<Property>,

    @InjectRepository(Unit)
    private readonly unitRepository: Repository<Unit>,

     @InjectRepository(Invoice)
    private readonly invoiceRepository: Repository<Invoice>,
  ) {}


async createPayment(dto: CreatePurchasePaymentDto): Promise<PurchasePayment> {
  const sale = await this.saleRepository.findOne({
    where: { id: dto.saleId },
  });

  if (!sale) {
    throw new NotFoundException('Sale not found');
  }

  if (typeof sale.salePrice !== 'number' || isNaN(sale.salePrice)) {
    throw new BadRequestException('Sale price missing or invalid');
  }

  const totalCost =
    Number(sale.salePrice) +
    Number(sale.registrationFee ?? 0) +
    Number(sale.legalFee ?? 0) +
    Number(sale.titleTransferFee ?? 0);

  if (isNaN(totalCost) || totalCost <= 0) {
    throw new BadRequestException('Total cost calculation failed or is invalid');
  }

  const existingPayment = await this.paymentRepository.findOne({
    where: { sale: { id: dto.saleId } },
  });

  if (existingPayment) {
    existingPayment.status = 'pending';
    existingPayment.amount = dto.amount;
    existingPayment.paymentMethod = dto.paymentMethod;
    existingPayment.referenceNumber = dto.referenceNumber;
    existingPayment.notes = dto.notes ?? null;
    existingPayment.totalCost = totalCost;
    return this.paymentRepository.save(existingPayment);
  }

  const payment = this.paymentRepository.create({
    sale,
    amount: dto.amount,
    totalCost,
    paymentMethod: dto.paymentMethod,
    referenceNumber: dto.referenceNumber,
    notes: dto.notes ?? null,
    status: dto.status || 'pending',
    uploadedDocuments: (dto as any).uploadedDocuments || null,
  });

  return this.paymentRepository.save(payment);
}

  async getPaymentsBySale(saleId: string): Promise<PurchasePayment[]> {
    return this.paymentRepository.find({
      where: { sale: { id: saleId } },
      relations: ['sale', 'sale.property', 'sale.unit'],
      order: { createdAt: 'DESC' },
    });
  }
async getPaymentByIdForTenant(id: string, tenantId: string): Promise<PurchasePayment | null> {
  return this.paymentRepository.findOne({
    where: {
      id,
      sale: {
        tenantId: tenantId,
      },
    },
    relations: ['sale', 'sale.property', 'sale.unit'],
  });
}
async getPaymentsForOwner(ownerId: string): Promise<PurchasePayment[]> {
  return this.paymentRepository.find({
    where: {
      sale: {
        property: {
          ownerId: Number(ownerId), 
        },
      },
    },
    relations: ['sale', 'sale.property', 'sale.unit'],
  });
}



async getPaymentById(id: string): Promise<PurchasePayment> {
  const payment = await this.paymentRepository.findOne({
    where: { id },
    relations: ['sale', 'sale.unit', 'sale.property'],
  });

  if (!payment) {
    throw new NotFoundException('Purchase payment not found');
  }

  return payment;
}


async verifyPayment(
  id: string,
  decision: 'verified' | 'rejected',
  rejectionReason?: string,
): Promise<PurchasePayment> {
  const payment = await this.paymentRepository.findOne({
    where: { id },
    relations: ['sale', 'sale.property', 'sale.unit', 'sale.property.units'],
  });

  if (!payment) throw new NotFoundException('Payment not found');

  const sale = payment.sale;

  payment.status = decision === 'verified' ? 'paid' : 'rejected';
  payment.rejectionReason = decision === 'rejected' ? rejectionReason || null : null;

  await this.paymentRepository.save(payment);

  sale.status = payment.status;
  await this.saleRepository.save(sale);

  if (decision === 'verified') {
    const invoice = await this.invoiceRepository.findOne({
      where: {
        tenantId: Number(sale.tenantId),
        propertyId: sale.propertyId,
        status: 'sent',
      },
    });

    if (invoice) {
      invoice.status = 'paid';
      await this.invoiceRepository.save(invoice);
    } else {
      console.warn(`Invoice not found for tenant ${sale.tenantId} property ${sale.propertyId} to mark as paid`);
    }

    if (sale.propertyId && !sale.unitId) {
      const property = await this.propertyRepository.findOne({ where: { id: sale.propertyId } });
      if (property) {
        property.availability = 'occupied';
        await this.propertyRepository.save(property);
      }
    }

    if (sale.unitId) {
      const unit = await this.unitRepository.findOne({
        where: { id: sale.unitId },
        relations: ['property'],
      });

      if (unit) {
        unit.availability = 'occupied';
        await this.unitRepository.save(unit);

        const property = await this.propertyRepository.findOne({
          where: { id: unit.property.id },
          relations: ['units'],
        });

        if (property && property.units.every((u) => u.availability === 'occupied')) {
          property.availability = 'occupied';
          await this.propertyRepository.save(property);
        }
      }
    }
  }

  return payment;
}
 @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async autoMarkOverduePayments() {
    const today = new Date();
    const tenDaysAgo = new Date();
    tenDaysAgo.setDate(today.getDate() - 10);

    const overduePayments = await this.paymentRepository.find({
      where: {
        status: Not('paid'),
        createdAt: LessThan(tenDaysAgo), 
      },
      relations: ['sale'],
    });

    if (overduePayments.length === 0) {
      this.logger.log('No overdue purchase payments found.');
      return;
    }

    for (const payment of overduePayments) {
      payment.status = 'overdue';
      await this.paymentRepository.save(payment);
      this.logger.warn(`Payment ${payment.id} marked as overdue.`);
    }
  }
async updatePurchasePayment(
  id: string,
  dto: Partial<CreatePurchasePaymentDto>,
): Promise<PurchasePayment> {
  const payment = await this.paymentRepository.findOne({
    where: { id },
    relations: ['sale', 'sale.property', 'sale.unit'],
  });

  if (!payment) {
    throw new NotFoundException('Purchase payment not found');
  }

  if (dto.tenantId && payment.sale.tenantId !== dto.tenantId) {
    throw new NotFoundException('Unauthorized update attempt');
  }
  
if ((dto as any).uploadedDocuments) {
  (payment as any).uploadedDocuments = (dto as any).uploadedDocuments;
}

  payment.status = 'pending';

  if (dto.amount !== undefined) payment.amount = Number(dto.amount);
  if (isNaN(payment.amount)) throw new BadRequestException('Amount must be a valid number');

  if (dto.paymentMethod) payment.paymentMethod = dto.paymentMethod;
  if (dto.referenceNumber) payment.referenceNumber = dto.referenceNumber;
  if (dto.notes) payment.notes = dto.notes;
  if (dto.date) payment.date = new Date(dto.date);
  if ((dto as any).uploadedDocuments) {
    (payment as any).uploadedDocuments = (dto as any).uploadedDocuments;
  }

  return this.paymentRepository.save(payment);
}


  async getPaymentsForTenant(tenantId: string): Promise<PurchasePayment[]> {
    return this.paymentRepository.find({
      where: { sale: { tenantId } },
      relations: ['sale', 'sale.property', 'sale.unit','sale.property.owner'],
      order: { createdAt: 'DESC' },
    });
  }

  async getAllPayments(): Promise<PurchasePayment[]> {
  return this.paymentRepository.find({
    relations: ['sale', 'sale.tenant', 'sale.property', 'sale.unit'],
    order: { createdAt: 'DESC' },
  });
}
async deletePayment(id: string): Promise<void> {
  const result = await this.paymentRepository.delete(id);
  if (result.affected === 0) {
    throw new NotFoundException(`Purchase payment with ID ${id} not found`);
  }
}


}
