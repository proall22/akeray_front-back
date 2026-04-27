import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Invoice } from './invoice.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { Owner } from '../owner/entities/owner.entity';
import { Lease } from '../leases/lease.entity';

@Injectable()
export class InvoiceService {
  constructor(
    @InjectRepository(Invoice)
    private readonly invoiceRepo: Repository<Invoice>,

    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,

    @InjectRepository(Owner)
    private readonly ownerRepo: Repository<Owner>,

    @InjectRepository(Property)
    private readonly propertyRepo: Repository<Property>,

    @InjectRepository(Unit)
    private readonly unitRepo: Repository<Unit>,

    @InjectRepository(Lease)
    private readonly leaseRepo: Repository<Lease>,
  ) {}

  async getTenantsByOwner(ownerId: number) {
    const tenants = await this.tenantRepo.find({
      relations: ['leases', 'leases.property', 'leases.unit'],
      where: { leases: { property: { ownerId } } },
    });

    if (!tenants.length) {
      throw new NotFoundException(`No tenants found for owner ${ownerId}`);
    }

    return tenants.map((t) => ({
      id: t.id,
      firstname: t.firstname,
      lastname: t.lastname,
      email: t.email,
      phone: t.phone,
      leases: t.leases.map((l) => ({
        leaseId: l.id,
        property: { id: l.property.id, name: l.property.name },
        unit: l.unit ? { id: l.unit.id, number: l.unit.unitNumber } : null,
        startDate: l.startDate,
        endDate: l.endDate,
        rentAmount: l.rentAmount,
      })),
    }));
  }

  async createInvoice(ownerId: number, data: CreateInvoiceDto) {
    if (!ownerId) {
      throw new Error('OwnerId must be provided');
    }
    const tenant = await this.tenantRepo.findOne({ where: { id: data.tenantId } });
    if (!tenant) {
      throw new NotFoundException(`Tenant with ID ${data.tenantId} not found`);
    }

    const property = await this.propertyRepo.findOne({ where: { id: data.propertyId }, relations: ['owner'] });
    if (!property) {
      throw new NotFoundException(`Property with ID ${data.propertyId} not found`);
    }

    if (!property.owner || property.owner.id !== ownerId) {
      throw new Error('Owner ID does not match property owner');
    }

    let unit: Unit | null = null;
    if (data.unitId) {
      unit = await this.unitRepo.findOne({ where: { id: data.unitId } });
      if (!unit) {
        throw new NotFoundException(`Unit with ID ${data.unitId} not found`);
      }
    }

    const amount = Number(data.amount);
    const vatAmount = data.vatIncluded ? amount * 0.15 : 0;
    const totalAmount = data.vatIncluded ? amount + vatAmount : amount;

    const invoice: Partial<Invoice> = {
      tenantId: data.tenantId,
      propertyId: data.propertyId,
      unitId: data.unitId ?? undefined,
      ownerId,
      unitNumber: unit?.unitNumber ?? undefined,
      invoiceType: data.invoiceType,
      status: data.status,
      amount,
      description: data.description ?? '',
      notes: data.notes ?? '',
      sendImmediately: data.sendImmediately ?? false,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      vatAmount,
      totalAmount,
    };

    return await this.invoiceRepo.save(this.invoiceRepo.create(invoice));
  }

  async getAllInvoices() {
    const invoices = await this.invoiceRepo.find({
      relations: ['tenant', 'property', 'property.owner', 'unit', 'owner'],
      order: { createdAt: 'DESC' },
    });
    return invoices;
  }

  async findInvoiceByLease(leaseId: string) {
    const lease = await this.leaseRepo.findOne({ where: { id: leaseId } });

    if (!lease) {
      throw new NotFoundException(`Lease with ID ${leaseId} not found`);
    }

    const whereCondition = {
      tenantId: lease.tenantId,
      propertyId: lease.propertyId,
      unitId: lease.unitId === null ? IsNull() : lease.unitId,
    };

    const invoice = await this.invoiceRepo.findOne({ where: whereCondition });

    if (!invoice) {
      throw new NotFoundException(`Invoice for lease ${leaseId} not found`);
    }

    return invoice;
  }

  async getInvoiceById(invoiceId: string) {
    const invoice = await this.invoiceRepo.findOne({
      where: { id: invoiceId },
      relations: ['tenant', 'property', 'unit', 'owner'],
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice ${invoiceId} not found`);
    }

    return invoice;
  }

  async getInvoicesByOwner(ownerId: number) {
    const invoices = await this.invoiceRepo.find({
      where: { ownerId },
      relations: ['tenant', 'property', 'unit', 'owner'],
      order: { createdAt: 'DESC' },
    });

    if (!invoices.length) {
      throw new NotFoundException(`No invoices found for owner ${ownerId}`);
    }

    return invoices;
  }

  async getOwnerById(ownerId: number) {
    const owner = await this.ownerRepo.findOne({ where: { id: ownerId } });
    if (!owner) {
      throw new NotFoundException(`Owner with ID ${ownerId} not found`);
    }
    return owner;
  }

  async getInvoicesByTenant(tenantId: number) {
    return this.invoiceRepo.find({
      where: { tenantId },
      relations: ['tenant', 'property', 'property.owner', 'unit', 'owner'],
    });
  }

 async deleteInvoice(invoiceId: string): Promise<void> {
  const result = await this.invoiceRepo.delete(invoiceId);

  if (result.affected === 0) {
    throw new NotFoundException(`Invoice with ID ${invoiceId} not found`);
  }
}

}
