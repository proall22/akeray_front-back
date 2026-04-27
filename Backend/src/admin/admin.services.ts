import {
  Injectable,
  ConflictException,
  NotFoundException,
  Logger,
  OnModuleInit,
  ForbiddenException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin } from './entities/admin.entity';
import {In, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { Owner } from '../owner/entities/owner.entity';
import { AccountStatus } from 'src/iam/users/enums/account-status.enum';
import * as bcrypt from 'bcrypt';
import { Property } from '../properties/entities/property.entity';
import { PurchasePayment } from '../purchase/PurchasePayment.entity';
import { MaintenanceRequest } from '../tenant/maintenance/maintenance.entity';
import { Lease } from '../leases/lease.entity'; 
import { Payment } from '../payments/payment.entity';
import { Notification } from '../notifications/notification.entity';
import { Role } from 'src/shared/enums/role.enum';


@Injectable()
export class AdminService implements OnModuleInit {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @InjectRepository(Admin)
    private readonly adminRepository: Repository<Admin>,
    @InjectRepository(Owner)
    private readonly ownerRepo: Repository<Owner>,

    @InjectRepository(Property)
    private readonly propertyRepo: Repository<Property>,
    
       @InjectRepository(MaintenanceRequest)
    private maintenanceRepo: Repository<MaintenanceRequest>,

    @InjectRepository(Lease)
    private readonly leaseRepo: Repository<Lease>,

    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,

    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,

    @InjectRepository(PurchasePayment)
  private readonly purchasePaymentRepo: Repository<PurchasePayment>,
  ) {}

  async findByEmail(email: string): Promise<Admin | null> {
    return this.adminRepository.findOne({ where: { email: email.toLowerCase().trim() } });
  }


  async createAdmin(
    email: string,
    password: string,
    firstname = 'Admin',
    lastname = 'User',
  ): Promise<Admin> {
    email = email.trim().toLowerCase();

    const existing = await this.findByEmail(email);
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = this.adminRepository.create({
      email,
      password: hashedPassword,
      firstname,
      lastname,
    });

    return await this.adminRepository.save(admin);
  }

  async updateRefreshToken(id: number, refreshToken: string) {
    const admin = await this.adminRepository.findOne({ where: { id } });
    if (!admin) throw new NotFoundException('Admin not found');
    admin.refreshToken = refreshToken;
    await this.adminRepository.save(admin);
  }

async updateProfileImage(adminId: number, imagePath: string): Promise<void> {
  const admin = await this.adminRepository.findOne({ where: { id: adminId } });
  if (!admin) throw new NotFoundException('Admin not found');

  admin.profileImage = imagePath;
  await this.adminRepository.save(admin);
}

  async onModuleInit(): Promise<void> {
    try {
      const seedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      const seedPassword = process.env.ADMIN_PASSWORD;

      if (!seedEmail || !seedPassword) {
        this.logger.warn('ADMIN_EMAIL or ADMIN_PASSWORD not set; skipping admin seed');
        return;
      }

      const existing = await this.findByEmail(seedEmail);
      if (existing) {
        this.logger.log(`Default admin already exists: ${seedEmail}`);
        return;
      }

      await this.createAdmin(seedEmail, seedPassword);
      this.logger.log(` Default admin created: ${seedEmail}`);
    } catch (error) {
      this.logger.error(
        ' Failed to seed default admin',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  async getProfile(userId: number) {
  const admin = await this.adminRepository.findOne({ where: { id: userId } });
  if (!admin) throw new ForbiddenException('Admin not found');
  return admin;
}

async updateProfile(adminId: number, updateData: Partial<Admin>) {
  const admin = await this.adminRepository.findOne({ where: { id: adminId } });
  if (!admin) throw new NotFoundException('Admin not found');

  const allowedFields: (keyof Admin)[] = [
    'firstname','lastname', 'email', 'phone', 'address', 'city', 'bio','department','employeeId',
  ];

  for (const key of allowedFields) {
    if (updateData[key] !== undefined) {
      (admin[key] as any) = updateData[key];
    }
  }

  return this.adminRepository.save(admin);
}

async getAllRecentActivities(limit = 10) {
  const properties = await this.propertyRepo.find({ relations: ['owner'] });
  const propertyIds = properties.map(p => p.id);
  if (propertyIds.length === 0) return [];

  const payments = await this.paymentRepo
    .createQueryBuilder('payment')
    .innerJoinAndSelect('payment.lease', 'lease')
    .innerJoin('lease.property', 'property')
    .innerJoinAndSelect('lease.tenant', 'tenant')
    .where('property.id IN (:...propertyIds)', { propertyIds })
    .orderBy('payment.date', 'DESC')
    .limit(limit)
    .getMany();

  const paymentActivities = payments.map(p => {
    const tenantName = `${p.lease.tenant.firstname ?? 'Unknown'} ${p.lease.tenant.lastname ?? ''}`.trim();
    return {
      id: p.id,
      type: 'Payment Received',
      title: tenantName,
      message: `Payment of ${p.amount.toLocaleString()} ETB from ${tenantName}`,
      date: p.date.toISOString(),
      status: p.status,
      amount: `${p.amount} ETB`,
      tenantName,
    };
  });

  const maintenanceRequests = await this.maintenanceRepo.find({
    where: { property: { id: In(propertyIds) } },
    relations: ['tenant', 'property', 'unit'], 
    order: { createdAt: 'DESC' },
    take: limit,
  });

  const maintenanceActivities = maintenanceRequests.map(req => {
    const tenantName = `${req.tenant?.firstname ?? 'Unknown'} ${req.tenant?.lastname ?? ''}`.trim();
    const propertyName = req.property?.name ?? 'Unknown Property';

    const unitNumber = req.unit
      ? req.unit.unitNumber || 'Unknown Unit'
      : 'Standalone';

    return {
      id: req.id,
      type: 'Maintenance Request',
      title: tenantName,
      message: `${req.title}, maintenance request from ${tenantName} at ${propertyName} (${unitNumber})`,
      date: req.createdAt.toISOString(),
      priority: req.priority,
      status: req.status === 'completed' ? 'completed' : 'pending',
      tenantName,
      property: propertyName,
      unit: unitNumber,
    };
  });

  const purchasePayments = await this.purchasePaymentRepo.find({
    relations: ['sale', 'sale.tenant', 'sale.property', 'sale.unit', 'sale.property.owner'],
    order: { createdAt: 'DESC' },
    take: limit,
  });

  const purchaseActivities = purchasePayments.map(p => {
    const sale = p.sale;
    const buyerName = `${sale.tenant?.firstname ?? ''} ${sale.tenant?.lastname ?? ''}`.trim() || 'Buyer';
    const propertyName = sale.property?.name || 'Unknown Property';
    const unitNumber = sale.unit
      ? sale.unit.unitNumber || 'Unknown Unit'
      : 'Standalone';

    const salePrice = sale.salePrice?.toLocaleString() || 'Unknown Price';
    const owner = sale.property?.owner;
    const ownerName = owner?.firstname && owner?.lastname
      ? `${owner.firstname} ${owner.lastname}`
      : 'Owner (Not Available)';

    const messageOwner = `Purchase payment owned by ${ownerName} for unit ${unitNumber} at ${propertyName}.`;

    return {
      id: `${p.id}`,
      title: `Purchase Payment`,
      message: `Purchase payment of ${p.amount.toLocaleString()} ETB from ${buyerName} for unit ${unitNumber} at ${propertyName}.`,
      messageOwner,
      type: 'purchase-payment',
      status: p.status,
      date: p.createdAt?.toISOString() || new Date().toISOString(),
      createdAt: p.createdAt?.toISOString() || new Date().toISOString(),
      priority: p.status === 'paid' ? 'normal' : 'high',
      recipient: ownerName,
    };
  });

  const combined = [...paymentActivities, ...maintenanceActivities, ...purchaseActivities].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return combined.slice(0, limit);
}

async getPropertyPerformance(startDate?: Date, endDate?: Date, ownerId?: number) {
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

async getOccupancyOverview(ownerId: number) {
  const properties = await this.propertyRepo.find({
    where: { owner: { id: ownerId } },
  });

  const propertyIds = properties.map(p => p.id);
  if (propertyIds.length === 0) return [];

const occupancyData = await this.leaseRepo
  .createQueryBuilder('lease')
  .select('lease.propertyId', 'propertyId')
  .addSelect('COUNT(lease.id)', 'occupied')
  .addSelect('property.totalUnits', 'total')
  .addSelect('property.name', 'property')
  .innerJoin('lease.property', 'property')
  .where('property.id IN (:...propertyIds)', { propertyIds })
  .groupBy('lease.propertyId')
  .addGroupBy('property.totalUnits')
  .addGroupBy('property.name')
  .getRawMany();


  return occupancyData.map(data => {
    const occupied = parseInt(data.occupied, 10);
    const total = parseInt(data.total, 10);
    const vacant = total - occupied;
    const rate = total > 0 ? (occupied / total) * 100 : 0;

    const trend = "stable";

    return {
      propertyId: data.propertyId,
      property: data.property,
      occupied,
      total,
      vacant,
      rate,
      trend,
    };
  });
}

async updatePassword(email: string, newHashedPassword: string): Promise<void> {
  await this.adminRepository.update({ email }, { password: newHashedPassword });
}

 async deleteNotification(id: string): Promise<void> {
    const result = await this.notificationRepo.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('Notification not found');
    }

  }
}
