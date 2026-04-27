import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { Owner } from './entities/owner.entity';
import { AccountStatus } from 'src/iam/users/enums/account-status.enum';
import * as bcrypt from 'bcrypt';
import { CreateOwnerDto } from './dto/create-owner.dto';
import { Property } from '../properties/entities/property.entity';
import { MaintenanceRequest } from '../tenant/maintenance/maintenance.entity';
import { PurchasePayment } from '../purchase/PurchasePayment.entity';
import { Lease } from '../leases/lease.entity'; 
import { Payment } from '../payments/payment.entity';
import { Invoice } from '../invoice/invoice.entity';

@Injectable()
export class OwnerService {
  constructor(
    @InjectRepository(Owner)
    private ownerRepo: Repository<Owner>,
    @InjectRepository(Property)
    
    private propertyRepo: Repository<Property>,
    @InjectRepository(MaintenanceRequest)
    private maintenanceRepo: Repository<MaintenanceRequest>,
    @InjectRepository(Lease)
    private leaseRepo: Repository<Lease>,
    @InjectRepository(Payment)
    private paymentRepo: Repository<Payment>,

     @InjectRepository(Invoice)
    private readonly invoiceRepo: Repository<Invoice>,

      @InjectRepository(PurchasePayment)
      private readonly purchasePaymentRepo: Repository<PurchasePayment>,
  ) {}

  async findByEmail(email: string): Promise<Owner | null> {
    return this.ownerRepo.findOne({ where: { email } });
  }

  async createOwner(dto: CreateOwnerDto) {
    const email = dto.email.trim().toLowerCase();
    const exists = await this.findByEmail(email);
    if (exists) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const owner = this.ownerRepo.create({
      ...dto,
      email,
      password: hashedPassword,
      status: AccountStatus.PENDING,
    });
    return this.ownerRepo.save(owner);
  }

  async deleteOwner(id: number) {
    return this.ownerRepo.delete(id);
  }

  async verifyOwner(id: number) {
    const owner = await this.findById(id);
    owner.status = AccountStatus.APPROVED;
    owner.verified = true;
    return this.ownerRepo.save(owner);
  }

  async saveOwner(owner: Owner) {
    return this.ownerRepo.save(owner);
  }

  async findPendingOwners() {
    return this.ownerRepo.find({
      where: { status: AccountStatus.PENDING },
    });
  }

  async updateRefreshToken(id: number, refreshToken: string) {
    const owner = await this.findById(id);
    owner.refreshToken = refreshToken;
    await this.ownerRepo.save(owner);
  }

  async findAll() {
    return this.ownerRepo.find();
  }

async findById(id: number): Promise<Owner> {
  const owner = await this.ownerRepo.findOne({ where: { id } });
  if (!owner) throw new NotFoundException('Owner not found');
  if (owner.profileImage) {
    owner.profileImage = `http://localhost:5000${owner.profileImage}`;
  }

  return owner;
}


  async getMaintenanceNotifications(ownerId: number) {
    const owner = await this.ownerRepo.findOne({
      where: { id: ownerId },
      relations: ['properties'],
    });

    if (!owner) {
      throw new NotFoundException('Owner not found');
    }

    const propertyIds = owner.properties.map((property) => property.id);

    const maintenanceRequests = await this.maintenanceRepo.find({
      where: {
        property: { id: In(propertyIds) },
      },
      relations: ['tenant', 'property'],
      order: { createdAt: 'DESC' },
    });

    const notifications = maintenanceRequests.map((req) => ({
      id: req.id,
      title: `Maintenance Request from ${req.tenant?.firstname ?? ''} ${req.tenant?.lastname ?? ''}`,
      message: req.description,
      date: req.createdAt,
      type: 'maintenance',
      priority: req.priority,
      status: req.status === 'completed' ? 'read' : 'unread',
      property: req.property?.name ?? 'Unknown',
    }));

    return notifications;
  }

async getRecentActivities(ownerId: number) {
  const properties = await this.propertyRepo.find({
    where: { owner: { id: ownerId } },
  });
  const propertyIds = properties.map((p) => p.id);
  if (propertyIds.length === 0) return [];

  const payments = await this.paymentRepo
    .createQueryBuilder('payment')
    .innerJoinAndSelect('payment.lease', 'lease')
    .innerJoinAndSelect('lease.tenant', 'tenant')
    .innerJoin('lease.property', 'property')
    .where('property.id IN (:...propertyIds)', { propertyIds })
    .orderBy('payment.date', 'DESC')
    .limit(10)
    .getMany();

  const paymentActivities = payments.map((p) => {
    const tenantName = `${p.lease.tenant?.firstname ?? ''} ${p.lease.tenant?.lastname ?? ''}`.trim() || 'Tenant';
    return {
      id: p.id,
      type: 'Payment Received',
      message: `Payment of ${p.amount.toLocaleString()} ETB from ${tenantName}`,
      date: p.date.toISOString(),
      status: p.status,
      amount: `${p.amount}`,
      tenantName,
    };
  });

  const maintenanceRequests = await this.maintenanceRepo.find({
    where: { property: { id: In(propertyIds) } },
    relations: ['tenant', 'property', 'unit'],
    order: { createdAt: 'DESC' },
    take: 10,
  });

  const maintenanceActivities = maintenanceRequests.map((req) => {
    const tenantName = `${req.tenant?.firstname ?? ''} ${req.tenant?.lastname ?? ''}`.trim() || 'Unknown Tenant';
    const propertyName = req.property?.name || 'Unknown Property';

    const unitNumber = req.unit
      ? req.unit.unitNumber || 'Unknown Unit'
      : 'Standalone';

    return {
      id: req.id,
      type: 'Maintenance Request',
      message: `${req.title}, maintenance request from ${tenantName} for unit ${unitNumber} at ${propertyName}`,
      date: req.createdAt.toISOString(),
      priority: req.priority,
      status: req.status === 'completed' ? 'completed' : 'pending',
      tenantName,
      property: propertyName,
      unit: unitNumber,
    };
  });

  const purchasePayments = await this.purchasePaymentRepo
    .createQueryBuilder('payment')
    .innerJoinAndSelect('payment.sale', 'sale')
    .innerJoinAndSelect('sale.tenant', 'tenant')
    .innerJoinAndSelect('sale.property', 'property')
    .leftJoinAndSelect('sale.unit', 'unit') 
    .innerJoinAndSelect('property.owner', 'owner')
    .where('sale.propertyId IN (:...propertyIds)', { propertyIds })
    .orderBy('payment.createdAt', 'DESC')
    .limit(10)
    .getMany();

  const purchaseActivities = purchasePayments.map((p) => {
    const sale = p.sale;
    const buyerName = `${sale.tenant?.firstname ?? ''} ${sale.tenant?.lastname ?? ''}`.trim() || 'Buyer';
    const propertyName = sale.property?.name || 'Unknown Property';

    // Handle standalone unit
    const unitNumber = sale.unit
      ? sale.unit.unitNumber || 'Unknown Unit'
      : 'Standalone';

    const salePrice = sale.salePrice?.toLocaleString() || 'Unknown Price';
    const owner = sale.property?.owner;
    const ownerName = owner?.firstname && owner?.lastname
      ? `${owner.firstname} ${owner.lastname}`
      : 'Owner (Not Available)';

    return {
      id: `${p.id}`,
      type: 'Purchase Payment',
      message: `Purchase payment of ${p.amount.toLocaleString()} ETB from ${buyerName} for unit ${unitNumber} at ${propertyName}.`,
      date: p.createdAt?.toISOString() || new Date().toISOString(),
      status: p.status,
      priority: p.status === 'paid' ? 'normal' : 'high',
      recipient: ownerName,
    };
  });

  const combined = [...paymentActivities, ...maintenanceActivities, ...purchaseActivities].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return combined.slice(0, 10);
}


async getPropertyPerformance(ownerId: number, startDate?: Date, endDate?: Date) {
  const properties = await this.propertyRepo.find({
    where: { owner: { id: ownerId } },
    relations: ['units'],
  });

  if (properties.length === 0) return [];

  const today = new Date();

  const performances = await Promise.all(
    properties.map(async (property) => {
      const revenueResult = await this.paymentRepo
        .createQueryBuilder('payment')
        .innerJoin('payment.lease', 'lease')
        .where('lease.propertyId = :propertyId', { propertyId: property.id })
        .andWhere('payment.createdAt BETWEEN :start AND :end', {
          start: startDate ?? new Date('2000-01-01'),
          end: endDate ?? new Date(),
        })
        .select('SUM(payment.amount)', 'total')
        .getRawOne();

      const totalRevenue = Number(revenueResult.total) || 0;

      const activeLeasesCount = await this.leaseRepo.count({
        where: {
          property: { id: property.id },
          startDate: LessThanOrEqual(today),
          endDate: MoreThanOrEqual(today),
        },
      });

      const totalUnits = property.units?.length || 0;

      const occupancyRate = totalUnits
        ? Math.round((activeLeasesCount / totalUnits) * 100)
        : 0;

      const trend = occupancyRate > 80 ? 'up' : occupancyRate > 50 ? 'stable' : 'down';

      return {
        property: property.name,
        revenue: totalRevenue,
        occupancy: occupancyRate,
        trend,
        totalUnits,
        pricePerUnit: property.pricePerUnit,
        units: property.units.map((unit) => ({
          id: unit.id,
          monthlyRent: unit.monthlyRent,
        })),
      };
    })
  );

  return performances;
}

async getPropertyPerformanceAdmin(startDate?: Date, endDate?: Date, ownerId?: number) {
  const whereClause = ownerId ? { owner: { id: ownerId } } : {};

  const properties = await this.propertyRepo.find({
    where: whereClause,
    relations: ['units'],
  });

  if (properties.length === 0) return [];

  const today = new Date();

  const performances = await Promise.all(
    properties.map(async (property) => {
      const revenueResult = await this.paymentRepo
        .createQueryBuilder('payment')
        .innerJoin('payment.lease', 'lease')
        .where('lease.propertyId = :propertyId', { propertyId: property.id })
        .andWhere('payment.createdAt BETWEEN :start AND :end', {
          start: startDate ?? new Date('2000-01-01'),
          end: endDate ?? new Date(),
        })
        .select('SUM(payment.amount)', 'total')
        .getRawOne();

      const totalRevenue = Number(revenueResult.total) || 0;

      const activeLeasesCount = await this.leaseRepo.count({
        where: {
          property: { id: property.id },
          startDate: LessThanOrEqual(today),
          endDate: MoreThanOrEqual(today),
        },
      });

      const totalUnits = property.units?.length || 0;

      const occupancyRate = totalUnits
        ? Math.round((activeLeasesCount / totalUnits) * 100)
        : 0;

      const trend = occupancyRate > 80 ? 'up' : occupancyRate > 50 ? 'stable' : 'down';

      return {
        property: property.name,
        revenue: totalRevenue,
        occupancy: occupancyRate,
        trend,
        totalUnits,
        pricePerUnit: property.pricePerUnit,
        units: property.units.map((unit) => ({
          id: unit.id,
          monthlyRent: unit.monthlyRent,
        })),
      };
    })
  );

  return performances;
}

async updateOwner(id: number, data: Partial<Owner>): Promise<Owner> {
  const owner = await this.findById(id);

  if (data.email && data.email !== owner.email) {
    const existing = await this.findByEmail(data.email.trim().toLowerCase());
    if (existing && existing.id !== id) {
      throw new ConflictException('Email already registered');
    }
    owner.email = data.email.trim().toLowerCase();
  }

  if (data.password) {
    owner.password = await bcrypt.hash(data.password, 10);
  }

  const updatableFields = [
    'firstname', 'lastname', 'phone', 'location', 'city', 'googleMapLink',
    'bio', 'company', 'businessLicense', 'taxId', 'profileImage',
    'bankAccount', 'bankName', 'tinNumber', 'businessName', 'vatNumber',
    'ownershipProofUrl', 'emergencyContact', 'emergencyPhone', 'rejectionReason',
    'agreementsAccepted'
  ];

  updatableFields.forEach((field) => {
    if (data[field] !== undefined) {
      owner[field] = data[field];
    }
  });

  return this.ownerRepo.save(owner);
}

async updatePassword(email: string, newHashedPassword: string): Promise<void> {
  await this.ownerRepo.update({ email }, { password: newHashedPassword });
}


}
