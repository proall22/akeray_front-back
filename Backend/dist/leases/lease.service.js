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
exports.LeaseService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const lease_entity_1 = require("./lease.entity");
const tenant_entity_1 = require("../tenant/entities/tenant.entity");
const property_entity_1 = require("../properties/entities/property.entity");
const unit_entity_1 = require("../units/entities/unit.entity");
let LeaseService = class LeaseService {
    leaseRepository;
    tenantRepository;
    propertyRepository;
    unitRepository;
    constructor(leaseRepository, tenantRepository, propertyRepository, unitRepository) {
        this.leaseRepository = leaseRepository;
        this.tenantRepository = tenantRepository;
        this.propertyRepository = propertyRepository;
        this.unitRepository = unitRepository;
    }
    async createLease(leaseData, user) {
        const tenantId = user.id;
        const property = await this.propertyRepository.findOne({
            where: { id: leaseData.propertyId },
            relations: ['units'],
        });
        if (!property) {
            throw new common_1.BadRequestException('Property not found.');
        }
        if (property.units.length > 0 && !leaseData.unitId) {
            throw new common_1.BadRequestException('unitId is required for multi-unit properties');
        }
        let lease = await this.leaseRepository.findOne({
            where: {
                propertyId: leaseData.propertyId,
                unitId: leaseData.unitId ?? undefined,
                tenantId: tenantId,
            },
        });
        if (!lease) {
            if (!leaseData.startDate || !leaseData.endDate) {
                throw new common_1.BadRequestException('Start and end dates are required.');
            }
            lease = this.leaseRepository.create({
                tenantId,
                propertyId: leaseData.propertyId,
                unitId: leaseData.unitId ?? undefined,
                digitalSignature: leaseData.digitalSignature,
                startDate: new Date(leaseData.startDate),
                endDate: new Date(leaseData.endDate),
                rentAmount: leaseData.rentAmount,
                status: leaseData.status || 'pending',
            });
        }
        else {
            if (leaseData.digitalSignature !== undefined) {
                lease.digitalSignature = leaseData.digitalSignature;
            }
            if (leaseData.status !== undefined) {
                lease.status = leaseData.status;
            }
            if (leaseData.startDate) {
                lease.startDate = new Date(leaseData.startDate);
            }
            if (leaseData.endDate) {
                lease.endDate = new Date(leaseData.endDate);
            }
            if (leaseData.rentAmount !== undefined) {
                lease.rentAmount = leaseData.rentAmount;
            }
        }
        try {
            return await this.leaseRepository.save(lease);
        }
        catch (error) {
            if (error.code === '23503' && error.detail?.includes('tenantId')) {
                throw new common_1.BadRequestException('The selected tenant does not exist. Please select a valid tenant.');
            }
            throw error;
        }
    }
    async findByProperty(propertyId) {
        const lease = await this.leaseRepository.findOne({
            where: { propertyId },
            relations: ['tenant', 'property', 'unit'],
        });
        if (!lease) {
            throw new common_1.NotFoundException(`Lease not found for property ${propertyId}`);
        }
        return lease;
    }
    async findAllLeases() {
        return this.leaseRepository.find({ relations: ['tenant', 'property', 'unit'] });
    }
    async updateLease(id, updateData) {
        const lease = await this.leaseRepository.findOneBy({ id });
        if (!lease) {
            throw new common_1.NotFoundException(`Lease with id ${id} not found`);
        }
        const { id: _, ...fieldsToUpdate } = updateData;
        Object.assign(lease, fieldsToUpdate);
        return this.leaseRepository.save(lease);
    }
    async findByPropertyAndUnit(propertyId, unitId) {
        return this.leaseRepository.findOne({
            where: {
                propertyId,
                unitId,
            },
            relations: ['tenant', 'property', 'unit'],
        });
    }
    async getTenantsWithPropertyAndUnit() {
        const leases = await this.leaseRepository.find({
            relations: ['tenant', 'property', 'unit'],
        });
        return leases.map(lease => ({
            tenantId: lease.tenant.id,
            tenantFirstName: lease.tenant.firstname,
            tenantLastName: lease.tenant.lastname,
            propertyId: lease.property.id,
            unitId: lease.unit.id,
        }));
    }
    async findLeaseById(id) {
        const lease = await this.leaseRepository.findOne({
            where: { id },
            relations: ['tenant', 'property', 'unit'],
        });
        if (!lease)
            throw new common_1.NotFoundException(`Lease with ID ${id} not found`);
        return lease;
    }
    async deleteLease(id) {
        const result = await this.leaseRepository.delete(id);
        if (result.affected === 0)
            throw new common_1.NotFoundException(`Lease with ID ${id} not found`);
    }
    async findLeaseByPropertyAndUnit(propertyId, unitId) {
        const lease = await this.leaseRepository.findOne({
            where: { propertyId, unitId },
            relations: ['property', 'unit', 'tenant'],
        });
        if (!lease)
            throw new common_1.NotFoundException(`Lease not found for property ${propertyId} and unit ${unitId}`);
        return lease;
    }
    async findLeasesByOwner(ownerId) {
        return this.leaseRepository.find({
            where: { property: { owner: { id: ownerId } } },
            relations: ['tenant', 'property', 'unit'],
        });
    }
    async findLeasesByTenant(tenantId) {
        return this.leaseRepository.find({
            where: { tenantId },
            relations: ['tenant', 'property', 'unit'],
        });
    }
    async renewLease(leaseId, dto) {
        const lease = await this.leaseRepository.findOne({ where: { id: leaseId } });
        if (!lease) {
            throw new common_1.NotFoundException('Lease not found');
        }
        if (dto.newStartDate)
            lease.startDate = new Date(dto.newStartDate);
        if (dto.newEndDate)
            lease.endDate = new Date(dto.newEndDate);
        if (dto.proposedRent)
            lease.rentAmount = dto.proposedRent;
        if (dto.proposedDeposit)
            lease.deposit = dto.proposedDeposit;
        if (dto.status)
            lease.status = dto.status;
        if (dto.renewalReason)
            lease.renewalReason = dto.renewalReason;
        if (dto.specialRequests)
            lease.specialRequests = dto.specialRequests;
        return this.leaseRepository.save(lease);
    }
};
exports.LeaseService = LeaseService;
exports.LeaseService = LeaseService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(lease_entity_1.Lease)),
    __param(1, (0, typeorm_1.InjectRepository)(tenant_entity_1.Tenant)),
    __param(2, (0, typeorm_1.InjectRepository)(property_entity_1.Property)),
    __param(3, (0, typeorm_1.InjectRepository)(unit_entity_1.Unit)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], LeaseService);
//# sourceMappingURL=lease.service.js.map