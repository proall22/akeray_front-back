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
let SalesService = class SalesService {
    salesRepository;
    propertyRepository;
    unitRepository;
    tenantRepository;
    constructor(salesRepository, propertyRepository, unitRepository, tenantRepository) {
        this.salesRepository = salesRepository;
        this.propertyRepository = propertyRepository;
        this.unitRepository = unitRepository;
        this.tenantRepository = tenantRepository;
    }
    async createSale(createSaleDto, tenantId) {
        const sale = this.salesRepository.create({
            ...createSaleDto,
            propertyId: Number(createSaleDto.propertyId),
            ...(createSaleDto.unitId ? { unitId: Number(createSaleDto.unitId) } : {}),
            tenantId,
        });
        return this.salesRepository.save(sale);
    }
    async getAllSales() {
        return this.salesRepository.find();
    }
    async getSaleById(id) {
        const sale = await this.salesRepository.findOne({ where: { id } });
        if (!sale) {
            throw new common_1.NotFoundException(`Sale with ID ${id} not found`);
        }
        return sale;
    }
    async updateSale(id, updateData) {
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
    async deleteSale(id) {
        const result = await this.salesRepository.delete(id);
        if (result.affected === 0) {
            throw new common_1.NotFoundException(`Sale with ID ${id} not found`);
        }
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
        typeorm_2.Repository])
], SalesService);
//# sourceMappingURL=sales.service.js.map