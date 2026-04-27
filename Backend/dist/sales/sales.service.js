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
exports.SalesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const sales_entity_1 = require("./sales.entity");
const property_entity_1 = require("../properties/entities/property.entity");
const unit_entity_1 = require("../units/entities/unit.entity");
const tenant_entity_1 = require("../tenant/entities/tenant.entity");
const purchase_payment_service_1 = require("../purchase/purchase-payment.service");
const invoice_service_1 = require("../invoice/invoice.service");
const invoice_status_enum_1 = require("../shared/enums/invoice-status.enum");
let SalesService = class SalesService {
    salesRepository;
    propertyRepository;
    unitRepository;
    tenantRepository;
    purchasePaymentService;
    invoiceService;
    constructor(salesRepository, propertyRepository, unitRepository, tenantRepository, purchasePaymentService, invoiceService) {
        this.salesRepository = salesRepository;
        this.propertyRepository = propertyRepository;
        this.unitRepository = unitRepository;
        this.tenantRepository = tenantRepository;
        this.purchasePaymentService = purchasePaymentService;
        this.invoiceService = invoiceService;
    }
    async createSale(createSaleDto, tenantId) {
        const sale = this.salesRepository.create({
            ...createSaleDto,
            propertyId: Number(createSaleDto.propertyId),
            ...(createSaleDto.unitId ? { unitId: Number(createSaleDto.unitId) } : {}),
            tenantId,
            status: 'unpaid',
        });
        return this.salesRepository.save(sale);
    }
    async getAllSales() {
        return this.salesRepository.find();
    }
    async saveSale(sale) {
        return this.salesRepository.save(sale);
    }
    async getSaleById(id, relations = []) {
        const sale = await this.salesRepository.findOne({
            where: { id },
            relations,
        });
        if (!sale) {
            throw new common_1.NotFoundException(`Sale with ID ${id} not found`);
        }
        return sale;
    }
    async findOne(where) {
        return this.salesRepository.findOne({ where });
    }
    async confirmSale(id, payload) {
        const sale = await this.getSaleById(id);
        if (sale.status === 'confirmed') {
            throw new common_1.BadRequestException('This sale has already been confirmed.');
        }
        if (sale.status !== 'unpaid' && sale.status !== 'pending') {
            throw new common_1.BadRequestException('This sale has already been occupied by another customer.');
        }
        const totalCost = (sale.salePrice ?? 0) +
            (sale.agreement?.registrationFee ?? 0) +
            (sale.agreement?.legalFee ?? 0) +
            (sale.agreement?.titleTransferFee ?? 0);
        const updateData = {
            agreeToTerms: payload.agreeToTerms,
            digitalSignature: payload.digitalSignature,
            confirmDetails: payload.confirmDetails,
            uploadedDocuments: payload.uploadedDocuments.map((file) => file.filename),
            totalCost,
            status: 'confirmed',
        };
        return this.updateSale(id, updateData);
    }
    async updateSale(id, updateData) {
        const sale = await this.getSaleById(id);
        const previousStatus = sale.status;
        Object.assign(sale, updateData);
        const updatedSale = await this.salesRepository.save(sale);
        if (updateData.status === 'confirmed' &&
            (previousStatus === 'unpaid' || previousStatus === 'pending')) {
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
                status: invoice_status_enum_1.InvoiceStatus.SENT,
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
    async findConfirmedConflict(currentSaleId, unitId, propertyId) {
        const whereClause = {
            status: 'confirmed',
            id: (0, typeorm_2.Not)(currentSaleId),
        };
        if (unitId != null) {
            whereClause.unitId = unitId;
        }
        else if (propertyId != null) {
            whereClause.propertyId = propertyId;
        }
        else {
            return null;
        }
        return this.salesRepository.findOne({ where: whereClause });
    }
    async deleteSale(id) {
        const result = await this.salesRepository.delete(id);
        if (result.affected === 0) {
            throw new common_1.NotFoundException(`Sale with ID ${id} not found`);
        }
    }
    async getSalesByTenantAndStatus(tenantId, status) {
        return this.salesRepository.find({
            where: {
                tenant: { id: tenantId },
                status,
            },
            relations: ['property', 'unit'],
        });
    }
    async getSalesByOwnerAndStatus(ownerId, status) {
        return this.salesRepository.find({
            where: {
                property: { owner: { id: ownerId } },
                status,
            },
            relations: ['property', 'unit'],
        });
    }
    async getSalesByTenant(tenantId) {
        return this.salesRepository.find({
            where: { tenantId },
            relations: ['property', 'unit', 'tenant'],
        });
    }
};
exports.SalesService = SalesService;
exports.SalesService = SalesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(sales_entity_1.Sale)),
    __param(1, (0, typeorm_1.InjectRepository)(property_entity_1.Property)),
    __param(2, (0, typeorm_1.InjectRepository)(unit_entity_1.Unit)),
    __param(3, (0, typeorm_1.InjectRepository)(tenant_entity_1.Tenant)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        purchase_payment_service_1.PurchasePaymentService,
        invoice_service_1.InvoiceService])
], SalesService);
//# sourceMappingURL=sales.service.js.map