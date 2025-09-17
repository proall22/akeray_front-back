import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Sale } from './sales.entity';
import { CreateSaleDto } from './dto/create-sale.dto';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { Tenant } from '../tenant/entities/tenant.entity';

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
    
  ) {}

  async createSale(createSaleDto: CreateSaleDto, tenantId: string): Promise<Sale> {
    const sale = this.salesRepository.create({
      ...createSaleDto,
      propertyId: Number(createSaleDto.propertyId),
      ...(createSaleDto.unitId ? { unitId: Number(createSaleDto.unitId) } : {}),
      tenantId,
    });

    return this.salesRepository.save(sale);
  }

  async getAllSales(): Promise<Sale[]> {
    return this.salesRepository.find();
  }

  async getSaleById(id: string): Promise<Sale> {
    const sale = await this.salesRepository.findOne({ where: { id } });
    if (!sale) {
      throw new NotFoundException(`Sale with ID ${id} not found`);
    }
    return sale;
  }

  async updateSale(id: string, updateData: Partial<CreateSaleDto>): Promise<Sale> {
    const sale = await this.getSaleById(id);
    Object.assign(sale, updateData);

    const updatedSale = await this.salesRepository.save(sale);

    if (updateData.status === 'confirmed') {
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

    return updatedSale;
  }

  async deleteSale(id: string): Promise<void> {
    const result = await this.salesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Sale with ID ${id} not found`);
    }
  }

  async getSalesByTenant(tenantId: string): Promise<Sale[]> {
  return this.salesRepository.find({
    where: { tenantId },
    relations: ['property', 'unit', 'tenant'],
  });

}}
