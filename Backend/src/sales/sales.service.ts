import { Injectable, NotFoundException ,BadRequestException} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, Not } from 'typeorm';
import { Sale } from './sales.entity';
import { CreateSaleDto } from './dto/create-sale.dto';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
import { PurchasePaymentService } from '../purchase/purchase-payment.service';
import { InvoiceService } from '../invoice/invoice.service';
import { InvoiceStatus } from '../shared/enums/invoice-status.enum';
import { ConfirmSalePayload } from './types/confirm-sale-payload.interface';


@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,

    @InjectRepository(Property)
    private readonly propertyRepository: Repository<Property>,

    @InjectRepository(Unit)
    private readonly unitRepository: Repository<Unit>,

    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,

    private readonly purchasePaymentService: PurchasePaymentService,
    private readonly invoiceService: InvoiceService,
  ) {}

  async createSale(createSaleDto: CreateSaleDto, tenantId: string): Promise<Sale> {
    const sale = this.salesRepository.create({
      ...createSaleDto,
      propertyId: Number(createSaleDto.propertyId),
      ...(createSaleDto.unitId ? { unitId: Number(createSaleDto.unitId) } : {}),
      tenantId,
      status: 'unpaid',
    });

    return this.salesRepository.save(sale);
  }

  async getAllSales(): Promise<Sale[]> {
    return this.salesRepository.find();
  }
async saveSale(sale: Sale): Promise<Sale> {
    return this.salesRepository.save(sale);
  }

  async getSaleById(id: string, relations: string[] = []): Promise<Sale> {
    const sale = await this.salesRepository.findOne({
      where: { id },
      relations,
    });
    if (!sale) {
      throw new NotFoundException(`Sale with ID ${id} not found`);
    }
    return sale;
  }

  async findOne(where: FindOptionsWhere<Sale> | FindOptionsWhere<Sale>[]): Promise<Sale | null> {
    return this.salesRepository.findOne({ where });
  }

  async confirmSale(id: string, payload: ConfirmSalePayload): Promise<Sale> {
    const sale = await this.getSaleById(id);

    if (sale.status === 'confirmed') {
      throw new BadRequestException('This sale has already been confirmed.');
    }
    if (sale.status !== 'unpaid' && sale.status !== 'pending') {
      throw new BadRequestException('This sale has already been occupied by another customer.');
    }

    const totalCost =
      (sale.salePrice ?? 0) +
      (sale.agreement?.registrationFee ?? 0) +
      (sale.agreement?.legalFee ?? 0) +
      (sale.agreement?.titleTransferFee ?? 0);

    const updateData: Partial<Sale> = {
      agreeToTerms: payload.agreeToTerms,
      digitalSignature: payload.digitalSignature,
      confirmDetails: payload.confirmDetails,
      uploadedDocuments: payload.uploadedDocuments.map((file) => file.filename),
      totalCost,
      status: 'confirmed',
    };

    return this.updateSale(id, updateData);
  }

  async updateSale(id: string, updateData: Partial<CreateSaleDto>): Promise<Sale> {
    const sale = await this.getSaleById(id);
    const previousStatus = sale.status;

    Object.assign(sale, updateData);

    const updatedSale = await this.salesRepository.save(sale);

    if (
      updateData.status === 'confirmed' &&
      (previousStatus === 'unpaid' || previousStatus === 'pending')
    ) {
      const saleWithRelations = await this.salesRepository.findOne({
        where: { id: updatedSale.id },
        relations: ['property', 'unit'],
      });

      if (!saleWithRelations || !saleWithRelations.property) {
        throw new Error('Sale or related property not found for invoice generation');
      }

      const salePrice = saleWithRelations.salePrice ?? 0;
      const registrationFee = saleWithRelations.agreement?.registrationFee ?? 0;
      const legalFee = saleWithRelations.agreement?.legalFee ?? 0;
      const titleTransferFee = saleWithRelations.agreement?.titleTransferFee ?? 0;

      const totalCost = salePrice + registrationFee + legalFee + titleTransferFee;

      const vatAmount = totalCost * 0.15;

    const ownerId = saleWithRelations.property.ownerId;

if (!ownerId) {
  throw new Error('Cannot create invoice: Property has no owner.');
}

await this.invoiceService.createInvoice(ownerId, {
  tenantId: Number(saleWithRelations.tenantId),
  propertyId: saleWithRelations.propertyId,
  unitId: saleWithRelations.unitId ?? null,
  amount: totalCost,
  vatAmount,
  invoiceType: 'sale',
  status: InvoiceStatus.SENT,
  description: `Invoice for sale agreement ID ${saleWithRelations.id}`,
  dueDate: new Date(),
  vatIncluded: false,
});

      await this.purchasePaymentService.createPayment({
        saleId: saleWithRelations.id,
        amount: totalCost,
        paymentMethod: 'bank_transfer',
        referenceNumber: '',
        notes: 'Auto-generated unpaid purchase payment for sale agreement',
        status: 'unpaid',
      });
    }

    return updatedSale;
  }


  async findConfirmedConflict(
    currentSaleId: string,
    unitId?: number,
    propertyId?: number,
  ): Promise<Sale | null> {
    const whereClause: any = {
      status: 'confirmed',
      id: Not(currentSaleId),
    };

    if (unitId != null) {
      whereClause.unitId = unitId;
    } else if (propertyId != null) {
      whereClause.propertyId = propertyId;
    } else {
      return null;
    }

    return this.salesRepository.findOne({ where: whereClause });
  }


  async deleteSale(id: string): Promise<void> {
    const result = await this.salesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Sale with ID ${id} not found`);
    }
  }

  async getSalesByTenantAndStatus(tenantId: number, status: string): Promise<Sale[]> {
    return this.salesRepository.find({
      where: {
        tenant: { id: tenantId },
        status,
      },
      relations: ['property', 'unit'],
    });
  }

  async getSalesByOwnerAndStatus(ownerId: number, status: string): Promise<Sale[]> {
    return this.salesRepository.find({
      where: {
        property: { owner: { id: ownerId } },
        status,
      },
      relations: ['property', 'unit'],
    });
  }

  async getSalesByTenant(tenantId: string): Promise<Sale[]> {
    return this.salesRepository.find({
      where: { tenantId },
      relations: ['property', 'unit', 'tenant'],
    });
  }
}
