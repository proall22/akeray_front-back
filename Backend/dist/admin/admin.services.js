"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var AdminService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const admin_entity_1 = require("./entities/admin.entity");
const typeorm_3 = require("typeorm");
const owner_entity_1 = require("../owner/entities/owner.entity");
const bcrypt = require("bcrypt");
const property_entity_1 = require("../properties/entities/property.entity");
const PurchasePayment_entity_1 = require("../purchase/PurchasePayment.entity");
const maintenance_entity_1 = require("../tenant/maintenance/maintenance.entity");
const lease_entity_1 = require("../leases/lease.entity");
const payment_entity_1 = require("../payments/payment.entity");
const notification_entity_1 = require("../notifications/notification.entity");
let AdminService = AdminService_1 = class AdminService {
    adminRepository;
    ownerRepo;
    propertyRepo;
    maintenanceRepo;
    leaseRepo;
    paymentRepo;
    notificationRepo;
    purchasePaymentRepo;
    logger = new common_1.Logger(AdminService_1.name);
    constructor(adminRepository, ownerRepo, propertyRepo, maintenanceRepo, leaseRepo, paymentRepo, notificationRepo, purchasePaymentRepo) {
        this.adminRepository = adminRepository;
        this.ownerRepo = ownerRepo;
        this.propertyRepo = propertyRepo;
        this.maintenanceRepo = maintenanceRepo;
        this.leaseRepo = leaseRepo;
        this.paymentRepo = paymentRepo;
        this.notificationRepo = notificationRepo;
        this.purchasePaymentRepo = purchasePaymentRepo;
    }
    async findByEmail(email) {
        return this.adminRepository.findOne({ where: { email: email.toLowerCase().trim() } });
    }
    async createAdmin(email, password, firstname = 'Admin', lastname = 'User') {
        email = email.trim().toLowerCase();
        const existing = await this.findByEmail(email);
        if (existing) {
            throw new common_1.ConflictException('Email already registered');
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
    async updateRefreshToken(id, refreshToken) {
        const admin = await this.adminRepository.findOne({ where: { id } });
        if (!admin)
            throw new common_1.NotFoundException('Admin not found');
        admin.refreshToken = refreshToken;
        await this.adminRepository.save(admin);
    }
    async updateProfileImage(adminId, imagePath) {
        const admin = await this.adminRepository.findOne({ where: { id: adminId } });
        if (!admin)
            throw new common_1.NotFoundException('Admin not found');
        admin.profileImage = imagePath;
        await this.adminRepository.save(admin);
    }
    async onModuleInit() {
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
        }
        catch (error) {
            this.logger.error(' Failed to seed default admin', error instanceof Error ? error.stack : String(error));
        }
    }
    async getProfile(userId) {
        const admin = await this.adminRepository.findOne({ where: { id: userId } });
        if (!admin)
            throw new common_1.ForbiddenException('Admin not found');
        return admin;
    }
    async updateProfile(adminId, updateData) {
        const admin = await this.adminRepository.findOne({ where: { id: adminId } });
        if (!admin)
            throw new common_1.NotFoundException('Admin not found');
        const allowedFields = [
            'firstname', 'lastname', 'email', 'phone', 'address', 'city', 'bio', 'department', 'employeeId',
        ];
        for (const key of allowedFields) {
            if (updateData[key] !== undefined) {
                admin[key] = updateData[key];
            }
        }
        return this.adminRepository.save(admin);
    }
    async getAllRecentActivities(limit = 10) {
        const properties = await this.propertyRepo.find({ relations: ['owner'] });
        const propertyIds = properties.map(p => p.id);
        if (propertyIds.length === 0)
            return [];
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
            where: { property: { id: (0, typeorm_3.In)(propertyIds) } },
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
        const combined = [...paymentActivities, ...maintenanceActivities, ...purchaseActivities].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        return combined.slice(0, limit);
    }
    async getPropertyPerformance(startDate, endDate, ownerId) {
        const whereClause = ownerId ? { owner: { id: ownerId } } : {};
        const properties = await this.propertyRepo.find({
            where: whereClause,
            relations: ['units'],
        });
        if (properties.length === 0)
            return [];
        const today = new Date();
        const performances = await Promise.all(properties.map(async (property) => {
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
                    startDate: (0, typeorm_3.LessThanOrEqual)(today),
                    endDate: (0, typeorm_3.MoreThanOrEqual)(today),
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
        }));
        return performances;
    }
    async getOccupancyOverview(ownerId) {
        const properties = await this.propertyRepo.find({
            where: { owner: { id: ownerId } },
        });
        const propertyIds = properties.map(p => p.id);
        if (propertyIds.length === 0)
            return [];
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
    async updatePassword(email, newHashedPassword) {
        await this.adminRepository.update({ email }, { password: newHashedPassword });
    }
    async deleteNotification(id) {
        const result = await this.notificationRepo.delete(id);
        if (result.affected === 0) {
            throw new common_1.NotFoundException('Notification not found');
        }
    }
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = AdminService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(admin_entity_1.Admin)),
    __param(1, (0, typeorm_1.InjectRepository)(owner_entity_1.Owner)),
    __param(2, (0, typeorm_1.InjectRepository)(property_entity_1.Property)),
    __param(3, (0, typeorm_1.InjectRepository)(maintenance_entity_1.MaintenanceRequest)),
    __param(4, (0, typeorm_1.InjectRepository)(lease_entity_1.Lease)),
    __param(5, (0, typeorm_1.InjectRepository)(payment_entity_1.Payment)),
    __param(6, (0, typeorm_1.InjectRepository)(notification_entity_1.Notification)),
    __param(7, (0, typeorm_1.InjectRepository)(PurchasePayment_entity_1.PurchasePayment)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], AdminService);
//# sourceMappingURL=admin.services.js.map