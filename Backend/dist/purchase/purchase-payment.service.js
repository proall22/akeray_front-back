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
var PurchasePaymentService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PurchasePaymentService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const PurchasePayment_entity_1 = require("./PurchasePayment.entity");
const sales_entity_1 = require("../sales/sales.entity");
const property_entity_1 = require("../properties/entities/property.entity");
const unit_entity_1 = require("../units/entities/unit.entity");
const invoice_entity_1 = require("../invoice/invoice.entity");
const schedule_1 = require("@nestjs/schedule");
const typeorm_3 = require("typeorm");
const common_2 = require("@nestjs/common");
let PurchasePaymentService = PurchasePaymentService_1 = class PurchasePaymentService {
    paymentRepository;
    saleRepository;
    propertyRepository;
    unitRepository;
    invoiceRepository;
    logger = new common_2.Logger(PurchasePaymentService_1.name);
    constructor(paymentRepository, saleRepository, propertyRepository, unitRepository, invoiceRepository) {
        this.paymentRepository = paymentRepository;
        this.saleRepository = saleRepository;
        this.propertyRepository = propertyRepository;
        this.unitRepository = unitRepository;
        this.invoiceRepository = invoiceRepository;
    }
    async createPayment(dto) {
        const sale = await this.saleRepository.findOne({
            where: { id: dto.saleId },
        });
        if (!sale) {
            throw new common_1.NotFoundException('Sale not found');
        }
        if (typeof sale.salePrice !== 'number' || isNaN(sale.salePrice)) {
            throw new common_1.BadRequestException('Sale price missing or invalid');
        }
        const totalCost = Number(sale.salePrice) +
            Number(sale.registrationFee ?? 0) +
            Number(sale.legalFee ?? 0) +
            Number(sale.titleTransferFee ?? 0);
        if (isNaN(totalCost) || totalCost <= 0) {
            throw new common_1.BadRequestException('Total cost calculation failed or is invalid');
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
            uploadedDocuments: dto.uploadedDocuments || null,
        });
        return this.paymentRepository.save(payment);
    }
    async getPaymentsBySale(saleId) {
        return this.paymentRepository.find({
            where: { sale: { id: saleId } },
            relations: ['sale', 'sale.property', 'sale.unit'],
            order: { createdAt: 'DESC' },
        });
    }
    async getPaymentByIdForTenant(id, tenantId) {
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
    async getPaymentsForOwner(ownerId) {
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
    async getPaymentById(id) {
        const payment = await this.paymentRepository.findOne({
            where: { id },
            relations: ['sale', 'sale.unit', 'sale.property'],
        });
        if (!payment) {
            throw new common_1.NotFoundException('Purchase payment not found');
        }
        return payment;
    }
    async verifyPayment(id, decision, rejectionReason) {
        const payment = await this.paymentRepository.findOne({
            where: { id },
            relations: ['sale', 'sale.property', 'sale.unit', 'sale.property.units'],
        });
        if (!payment)
            throw new common_1.NotFoundException('Payment not found');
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
            }
            else {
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
    async autoMarkOverduePayments() {
        const today = new Date();
        const tenDaysAgo = new Date();
        tenDaysAgo.setDate(today.getDate() - 10);
        const overduePayments = await this.paymentRepository.find({
            where: {
                status: (0, typeorm_3.Not)('paid'),
                createdAt: (0, typeorm_3.LessThan)(tenDaysAgo),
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
    async updatePurchasePayment(id, dto) {
        const payment = await this.paymentRepository.findOne({
            where: { id },
            relations: ['sale', 'sale.property', 'sale.unit'],
        });
        if (!payment) {
            throw new common_1.NotFoundException('Purchase payment not found');
        }
        if (dto.tenantId && payment.sale.tenantId !== dto.tenantId) {
            throw new common_1.NotFoundException('Unauthorized update attempt');
        }
        if (dto.uploadedDocuments) {
            payment.uploadedDocuments = dto.uploadedDocuments;
        }
        payment.status = 'pending';
        if (dto.amount !== undefined)
            payment.amount = Number(dto.amount);
        if (isNaN(payment.amount))
            throw new common_1.BadRequestException('Amount must be a valid number');
        if (dto.paymentMethod)
            payment.paymentMethod = dto.paymentMethod;
        if (dto.referenceNumber)
            payment.referenceNumber = dto.referenceNumber;
        if (dto.notes)
            payment.notes = dto.notes;
        if (dto.date)
            payment.date = new Date(dto.date);
        if (dto.uploadedDocuments) {
            payment.uploadedDocuments = dto.uploadedDocuments;
        }
        return this.paymentRepository.save(payment);
    }
    async getPaymentsForTenant(tenantId) {
        return this.paymentRepository.find({
            where: { sale: { tenantId } },
            relations: ['sale', 'sale.property', 'sale.unit', 'sale.property.owner'],
            order: { createdAt: 'DESC' },
        });
    }
    async getAllPayments() {
        return this.paymentRepository.find({
            relations: ['sale', 'sale.tenant', 'sale.property', 'sale.unit'],
            order: { createdAt: 'DESC' },
        });
    }
    async deletePayment(id) {
        const result = await this.paymentRepository.delete(id);
        if (result.affected === 0) {
            throw new common_1.NotFoundException(`Purchase payment with ID ${id} not found`);
        }
    }
};
exports.PurchasePaymentService = PurchasePaymentService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_MIDNIGHT),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PurchasePaymentService.prototype, "autoMarkOverduePayments", null);
exports.PurchasePaymentService = PurchasePaymentService = PurchasePaymentService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(PurchasePayment_entity_1.PurchasePayment)),
    __param(1, (0, typeorm_1.InjectRepository)(sales_entity_1.Sale)),
    __param(2, (0, typeorm_1.InjectRepository)(property_entity_1.Property)),
    __param(3, (0, typeorm_1.InjectRepository)(unit_entity_1.Unit)),
    __param(4, (0, typeorm_1.InjectRepository)(invoice_entity_1.Invoice)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], PurchasePaymentService);
//# sourceMappingURL=purchase-payment.service.js.map