import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PurchasePayment } from './PurchasePayment.entity';
import { CreatePurchasePaymentDto } from './dto/create-purchase-payment.dto';
import { Sale } from 'src/sales/sales.entity';
import { Property } from 'src/properties/entities/property.entity';
import { Unit } from 'src/units/entities/unit.entity';

@Injectable()
export class PurchasePaymentService {
  constructor(
    @InjectRepository(PurchasePayment)
    private readonly paymentRepository: Repository<PurchasePayment>,

    @InjectRepository(Sale)
    private readonly saleRepository: Repository<Sale>,

    @InjectRepository(Property)
    private readonly propertyRepository: Repository<Property>,

    @InjectRepository(Unit)
    private readonly unitRepository: Repository<Unit>,
  ) {}


  async createPayment(dto: CreatePurchasePaymentDto): Promise<PurchasePayment> {
    const sale = await this.saleRepository.findOne({
      where: { id: dto.saleId },
      relations: ['property', 'unit'],
    });

    if (!sale) throw new NotFoundException('Sale not found');

    const payment = this.paymentRepository.create({
      sale,
      amount: dto.amount,
      paymentMethod: dto.paymentMethod,
      referenceNumber: dto.referenceNumber,
      notes: dto.notes,
      status: dto.status || 'pending',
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

async verifyPayment(
  id: string,
  decision: 'verified' | 'rejected',
): Promise<PurchasePayment> {
  const payment = await this.paymentRepository.findOne({
    where: { id },
    relations: ['sale', 'sale.property', 'sale.unit'],
  });

  if (!payment) throw new NotFoundException('Payment not found');

  const sale = payment.sale;
  payment.status = decision;
  await this.paymentRepository.save(payment);

  if (decision === 'verified') {
    sale.status = 'approved';
    await this.saleRepository.save(sale);

    if (sale.propertyId && !sale.unitId) {
      const property = await this.propertyRepository.findOne({
        where: { id: sale.propertyId },
      });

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
  } else {
    sale.status = 'rejected';
    await this.saleRepository.save(sale);
  }

  return payment;
}

  async getPaymentsForTenant(tenantId: string): Promise<PurchasePayment[]> {
    return this.paymentRepository.find({
      where: { sale: { tenantId } },
      relations: ['sale', 'sale.property', 'sale.unit'],
      order: { createdAt: 'DESC' },
    });
  }

  async getAllPayments(): Promise<PurchasePayment[]> {
  return this.paymentRepository.find({
    relations: ['sale', 'sale.tenant', 'sale.property', 'sale.unit'],
    order: { createdAt: 'DESC' },
  });
}

}
