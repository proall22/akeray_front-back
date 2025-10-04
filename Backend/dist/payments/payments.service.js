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
var PaymentsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const payment_entity_1 = require("./payment.entity");
const tenant_entity_1 = require("../tenant/entities/tenant.entity");
const lease_entity_1 = require("../leases/lease.entity");
const property_entity_1 = require("../properties/entities/property.entity");
const invoice_entity_1 = require("../invoice/invoice.entity");
const schedule_1 = require("@nestjs/schedule");
const typeorm_3 = require("typeorm");
const payment_status_enum_1 = require("../shared/enums/payment-status.enum");
let PaymentsService = PaymentsService_1 = class PaymentsService {
    paymentRepository;
    propertyRepository;
    tenantRepository;
    leaseRepository;
    invoiceRepository;
    logger = new common_1.Logger(PaymentsService_1.name);
    constructor(paymentRepository, propertyRepository, tenantRepository, leaseRepository, invoiceRepository) {
        this.paymentRepository = paymentRepository;
        this.propertyRepository = propertyRepository;
        this.tenantRepository = tenantRepository;
        this.leaseRepository = leaseRepository;
        this.invoiceRepository = invoiceRepository;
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
            lease = await this.leaseRepository.findOne({
                where: { id: dto.leaseId },
                relations: ['unit', 'property'],
            });
            if (!lease)
                throw new common_1.NotFoundException('Lease not found');
        }
        else {
            lease = tenant.leases.length > 0 ? tenant.leases[0] : null;
        }
        if (!lease) {
            throw new common_1.BadRequestException('No lease found for tenant');
        }
        const toDate = (dateStr) => {
            if (!dateStr)
                return undefined;
            const date = new Date(dateStr);
            return isNaN(date.getTime()) ? undefined : date;
        };
        const existingPayment = await this.paymentRepository.findOne({
            where: {
                tenant: { id: tenantId },
                lease: { id: lease.id },
                status: (0, typeorm_3.In)(['unpaid', 'rejected', 'overdue']),
            },
        });
        if (existingPayment) {
            existingPayment.amount = dto.amount;
            existingPayment.paymentMethod = dto.paymentMethod;
            existingPayment.status = dto.status ?? payment_status_enum_1.PaymentStatus.PENDING;
            existingPayment.referenceNumber = dto.referenceNumber;
            existingPayment.notes = dto.notes;
            existingPayment.dueDate = toDate(dto.dueDate);
            existingPayment.paidDate = dto.status === payment_status_enum_1.PaymentStatus.PAID ? new Date() : toDate(dto.paidDate);
            existingPayment.month = dto.month;
            return this.paymentRepository.save(existingPayment);
        }
        else {
            const paymentData = {
                tenant,
                amount: dto.amount,
                paymentMethod: dto.paymentMethod,
                status: dto.status ?? payment_status_enum_1.PaymentStatus.UNPAID,
                referenceNumber: dto.referenceNumber,
                notes: dto.notes,
                dueDate: toDate(dto.dueDate),
                paidDate: dto.status === payment_status_enum_1.PaymentStatus.PAID ? new Date() : toDate(dto.paidDate),
                month: dto.month,
                date: toDate(dto.date),
                lease,
            };
            if (lease.unit?.monthlyRent) {
                paymentData.monthlyRent = lease.unit.monthlyRent;
            }
            return this.paymentRepository.save(this.paymentRepository.create(paymentData));
        }
    }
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
    async updatePayment(paymentId, dto) {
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
            throw new common_1.NotFoundException('Payment not found');
        }
        if (existingPayment.tenant.id !== dto.tenantId) {
            throw new common_1.BadRequestException('Unauthorized update attempt');
        }
        if (dto.amount !== undefined)
            existingPayment.amount = dto.amount;
        if (dto.paymentMethod)
            existingPayment.paymentMethod = dto.paymentMethod;
        if (dto.referenceNumber)
            existingPayment.referenceNumber = dto.referenceNumber;
        if (dto.notes)
            existingPayment.notes = dto.notes;
        if (dto.dueDate)
            existingPayment.dueDate = new Date(dto.dueDate);
        if (dto.month)
            existingPayment.month = dto.month;
        if (dto.date)
            existingPayment.date = new Date(dto.date);
        existingPayment.status = 'pending';
        existingPayment.date = new Date();
        if (dto.uploadedDocuments) {
            existingPayment.uploadedDocuments = dto.uploadedDocuments;
        }
        return this.paymentRepository.save(existingPayment);
    }
    async verifyPaymentRequest(id, status, rejectionReason) {
        const payment = await this.paymentRepository.findOne({
            where: { id },
            relations: ['lease', 'lease.property', 'lease.unit'],
        });
        if (!payment) {
            throw new common_1.NotFoundException(`Payment with ID ${id} not found`);
        }
        if (!['paid', 'rejected'].includes(status)) {
            throw new common_1.BadRequestException('Invalid status provided');
        }
        payment.status = status;
        if (status === 'rejected') {
            payment.rejectionReason = rejectionReason || 'No reason provided';
        }
        else {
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
            }
            else {
                console.warn(`Invoice not found for tenant ${lease.tenantId}, property ${lease.propertyId}, unit ${lease.unitId}`);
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
    async getUnpaidPaymentsByTenantAndProperty(tenantId, propertyId, unitId) {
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
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_MIDNIGHT),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PaymentsService.prototype, "markOverduePayments", null);
exports.PaymentsService = PaymentsService = PaymentsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(payment_entity_1.Payment)),
    __param(1, (0, typeorm_1.InjectRepository)(property_entity_1.Property)),
    __param(2, (0, typeorm_1.InjectRepository)(tenant_entity_1.Tenant)),
    __param(3, (0, typeorm_1.InjectRepository)(lease_entity_1.Lease)),
    __param(4, (0, typeorm_1.InjectRepository)(invoice_entity_1.Invoice)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], PaymentsService);
//# sourceMappingURL=payments.service.js.map