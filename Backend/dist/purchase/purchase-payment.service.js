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
exports.PurchasePaymentService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const PurchasePayment_entity_1 = require("./PurchasePayment.entity");
const sales_entity_1 = require("../sales/sales.entity");
const property_entity_1 = require("../properties/entities/property.entity");
const unit_entity_1 = require("../units/entities/unit.entity");
let PurchasePaymentService = class PurchasePaymentService {
    paymentRepository;
    saleRepository;
    propertyRepository;
    unitRepository;
    constructor(paymentRepository, saleRepository, propertyRepository, unitRepository) {
        this.paymentRepository = paymentRepository;
        this.saleRepository = saleRepository;
        this.propertyRepository = propertyRepository;
        this.unitRepository = unitRepository;
    }
    async createPayment(dto) {
        const sale = await this.saleRepository.findOne({
            where: { id: dto.saleId },
            relations: ['property', 'unit'],
        });
        if (!sale)
            throw new common_1.NotFoundException('Sale not found');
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
    async getPaymentsBySale(saleId) {
        return this.paymentRepository.find({
            where: { sale: { id: saleId } },
            relations: ['sale', 'sale.property', 'sale.unit'],
            order: { createdAt: 'DESC' },
        });
    }
    async verifyPayment(id, decision) {
        const payment = await this.paymentRepository.findOne({
            where: { id },
            relations: ['sale', 'sale.property', 'sale.unit'],
        });
        if (!payment)
            throw new common_1.NotFoundException('Payment not found');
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
        }
        else {
            sale.status = 'rejected';
            await this.saleRepository.save(sale);
        }
        return payment;
    }
    async getPaymentsForTenant(tenantId) {
        return this.paymentRepository.find({
            where: { sale: { tenantId } },
            relations: ['sale', 'sale.property', 'sale.unit'],
            order: { createdAt: 'DESC' },
        });
    }
    async getAllPayments() {
        return this.paymentRepository.find({
            relations: ['sale', 'sale.tenant', 'sale.property', 'sale.unit'],
            order: { createdAt: 'DESC' },
        });
    }
};
exports.PurchasePaymentService = PurchasePaymentService;
exports.PurchasePaymentService = PurchasePaymentService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(PurchasePayment_entity_1.PurchasePayment)),
    __param(1, (0, typeorm_1.InjectRepository)(sales_entity_1.Sale)),
    __param(2, (0, typeorm_1.InjectRepository)(property_entity_1.Property)),
    __param(3, (0, typeorm_1.InjectRepository)(unit_entity_1.Unit)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], PurchasePaymentService);
//# sourceMappingURL=purchase-payment.service.js.map