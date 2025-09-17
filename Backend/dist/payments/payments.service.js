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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const payment_entity_1 = require("./payment.entity");
const tenant_entity_1 = require("../tenant/entities/tenant.entity");
const lease_entity_1 = require("../leases/lease.entity");
const property_entity_1 = require("../properties/entities/property.entity");
let PaymentsService = class PaymentsService {
    paymentRepository;
    propertyRepository;
    tenantRepository;
    leaseRepository;
    constructor(paymentRepository, propertyRepository, tenantRepository, leaseRepository) {
        this.paymentRepository = paymentRepository;
        this.propertyRepository = propertyRepository;
        this.tenantRepository = tenantRepository;
        this.leaseRepository = leaseRepository;
    }
    async createPayment(dto) {
        const tenantId = dto.tenantId;
        if (typeof tenantId !== 'number') {
            throw new common_1.BadRequestException('Invalid tenant ID');
        }
        const tenant = await this.tenantRepository.findOne({
            where: { id: tenantId },
            relations: ['leases'],
        });
        if (!tenant)
            throw new common_1.NotFoundException('Tenant not found');
        let lease = null;
        if (dto.leaseId) {
            lease = await this.leaseRepository.findOne({ where: { id: dto.leaseId }, relations: ['unit', 'property'] });
            if (!lease)
                throw new common_1.NotFoundException('Lease not found');
        }
        else {
            lease = tenant.leases.length > 0 ? tenant.leases[0] : null;
        }
        const toDate = (dateStr) => {
            if (!dateStr)
                return undefined;
            const date = new Date(dateStr);
            return isNaN(date.getTime()) ? undefined : date;
        };
        const paymentData = {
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
                paymentData.monthlyRent = lease.unit.monthlyRent;
            }
        }
        const payment = await this.paymentRepository.save(this.paymentRepository.create(paymentData));
        if (dto.status === 'paid') {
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
    async deletePayment(id) {
        const payment = await this.paymentRepository.findOne({ where: { id } });
        if (!payment)
            throw new common_1.NotFoundException('Payment not found');
        await this.paymentRepository.remove(payment);
    }
    async getPaymentById(id) {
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
        if (!payment)
            throw new common_1.NotFoundException('Payment not found');
        return payment;
    }
    async getPaymentsByTenant(tenantId) {
        const id = Number(tenantId);
        if (isNaN(id))
            throw new common_1.BadRequestException('Invalid tenant ID');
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
    async getPaymentsByOwner(ownerId) {
        const id = Number(ownerId);
        if (isNaN(id))
            throw new common_1.BadRequestException('Invalid owner ID');
        return this.paymentRepository
            .createQueryBuilder('payment')
            .leftJoinAndSelect('payment.lease', 'lease')
            .leftJoinAndSelect('lease.tenant', 'tenant')
            .leftJoinAndSelect('lease.property', 'property')
            .addSelect(['property.id'])
            .leftJoinAndSelect('lease.unit', 'unit')
            .addSelect(['unit.id'])
            .addSelect(['tenant.id', 'tenant.firstname', 'tenant.lastname', 'tenant.profileImage'])
            .where('property.ownerId = :id', { id })
            .orderBy('payment.date', 'DESC')
            .getMany();
    }
    async countTenantsByOwner(ownerId) {
        return this.tenantRepository
            .createQueryBuilder("tenant")
            .innerJoin("tenant.leases", "lease")
            .innerJoin("lease.property", "property")
            .where("property.ownerId = :ownerId", { ownerId })
            .getCount();
    }
    async getPaymentsByLease(leaseId) {
        if (!leaseId)
            throw new common_1.BadRequestException('Invalid lease ID');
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
    async getPaymentsByLeaseId(leaseId) {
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
    async getAllPayments() {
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
    async getPaymentSummaryByOwner(ownerId) {
        if (isNaN(ownerId))
            throw new common_1.BadRequestException('Invalid owner ID');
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
};
exports.PaymentsService = PaymentsService;
exports.PaymentsService = PaymentsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(payment_entity_1.Payment)),
    __param(1, (0, typeorm_1.InjectRepository)(property_entity_1.Property)),
    __param(2, (0, typeorm_1.InjectRepository)(tenant_entity_1.Tenant)),
    __param(3, (0, typeorm_1.InjectRepository)(lease_entity_1.Lease)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], PaymentsService);
//# sourceMappingURL=payments.service.js.map