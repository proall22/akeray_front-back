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
exports.BusinessSetupService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const business_setup_entity_1 = require("./business-setup.entity");
const tenant_entity_1 = require("../tenant/entities/tenant.entity");
const lease_entity_1 = require("../leases/lease.entity");
const sales_entity_1 = require("../sales/sales.entity");
let BusinessSetupService = class BusinessSetupService {
    businessRepo;
    tenantRepository;
    leaseRepository;
    salesRepository;
    constructor(businessRepo, tenantRepository, leaseRepository, salesRepository) {
        this.businessRepo = businessRepo;
        this.tenantRepository = tenantRepository;
        this.leaseRepository = leaseRepository;
        this.salesRepository = salesRepository;
    }
    async createOrUpdate(ownerId, dto) {
        let setup = await this.businessRepo.findOne({ where: { ownerId } });
        if (setup) {
            Object.assign(setup, dto);
        }
        else {
            setup = this.businessRepo.create({ ownerId, ...dto });
        }
        return await this.businessRepo.save(setup);
    }
    async getBusinessSetupWithTenants(ownerId) {
        const setup = await this.businessRepo.findOne({ where: { ownerId } });
        if (!setup) {
            throw new common_1.NotFoundException(`Business setup not found for owner ${ownerId}`);
        }
        const leaseTenants = await this.leaseRepository
            .createQueryBuilder('lease')
            .leftJoinAndSelect('lease.tenant', 'tenant')
            .leftJoin('lease.property', 'property')
            .where('property.ownerId = :ownerId', { ownerId })
            .select(['tenant.id', 'tenant.firstName', 'tenant.lastName', 'tenant.email'])
            .getMany();
        const leaseTenantEntities = leaseTenants.map(l => l.tenant);
        const saleTenants = await this.salesRepository
            .createQueryBuilder('sale')
            .leftJoinAndSelect('sale.tenant', 'tenant')
            .leftJoin('sale.property', 'property')
            .where('property.ownerId = :ownerId', { ownerId })
            .andWhere('sale.status = :status', { status: 'confirmed' })
            .select(['tenant.id', 'tenant.firstName', 'tenant.lastName', 'tenant.email'])
            .getMany();
        const saleTenantEntities = saleTenants.map(s => s.tenant);
        const combinedTenantsMap = new Map();
        leaseTenantEntities.forEach(t => combinedTenantsMap.set(t.id, t));
        saleTenantEntities.forEach(t => combinedTenantsMap.set(t.id, t));
        const combinedTenants = Array.from(combinedTenantsMap.values());
        return {
            businessSetup: setup,
            tenants: combinedTenants,
        };
    }
    async getByOwner(ownerId) {
        const setup = await this.businessRepo.findOne({ where: { ownerId } });
        if (!setup) {
            throw new common_1.NotFoundException(`Business setup not found for owner ${ownerId}`);
        }
        return setup;
    }
};
exports.BusinessSetupService = BusinessSetupService;
exports.BusinessSetupService = BusinessSetupService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(business_setup_entity_1.BusinessSetup)),
    __param(1, (0, typeorm_1.InjectRepository)(tenant_entity_1.Tenant)),
    __param(2, (0, typeorm_1.InjectRepository)(lease_entity_1.Lease)),
    __param(3, (0, typeorm_1.InjectRepository)(sales_entity_1.Sale)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], BusinessSetupService);
//# sourceMappingURL=business-setup.service.js.map