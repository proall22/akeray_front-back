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
exports.OwnerPropertiesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const property_entity_1 = require("./entities/property.entity");
const role_enum_1 = require("../shared/enums/role.enum");
const account_status_enum_1 = require("../iam/users/enums/account-status.enum");
const owner_entity_1 = require("../owner/entities/owner.entity");
const admin_entity_1 = require("../admin/entities/admin.entity");
const lease_entity_1 = require("../leases/lease.entity");
const tenant_entity_1 = require("../tenant/entities/tenant.entity");
const payment_entity_1 = require("../payments/payment.entity");
const unit_entity_1 = require("../units/entities/unit.entity");
let OwnerPropertiesService = class OwnerPropertiesService {
    propertyRepository;
    ownerRepository;
    adminRepository;
    tenantRepository;
    leaseRepository;
    paymentRepository;
    unitRepository;
    constructor(propertyRepository, ownerRepository, adminRepository, tenantRepository, leaseRepository, paymentRepository, unitRepository) {
        this.propertyRepository = propertyRepository;
        this.ownerRepository = ownerRepository;
        this.adminRepository = adminRepository;
        this.tenantRepository = tenantRepository;
        this.leaseRepository = leaseRepository;
        this.paymentRepository = paymentRepository;
        this.unitRepository = unitRepository;
    }
    async createProperty(userId, dto, userRole) {
        const user = userRole === role_enum_1.Role.OWNER
            ? await this.ownerRepository.findOne({ where: { id: userId } })
            : await this.adminRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException(`${userRole} not found`);
        }
        if (userRole === role_enum_1.Role.OWNER) {
            const owner = user;
            if (owner.status !== account_status_enum_1.AccountStatus.APPROVED || !owner.verified) {
                throw new common_1.ForbiddenException('Your account must be approved and verified by admin before adding properties');
            }
        }
        const units = dto.units?.map(unitDto => this.unitRepository.create({
            unitNumber: unitDto.unitNumber,
            listingType: unitDto.listingType,
            unitType: unitDto.unitType,
            size: unitDto.size,
            bedrooms: unitDto.bedrooms,
            bathrooms: unitDto.bathrooms,
            monthlyRent: unitDto.monthlyRent,
            salePrice: unitDto.salePrice,
            deposit: unitDto.securityDeposit ?? 60000,
            status: unitDto.status,
            description: unitDto.description,
            images: unitDto.images,
            availableFrom: unitDto.availableFrom,
        })) || [];
        const propertyData = {
            name: dto.name,
            description: dto.description,
            type: dto.type,
            address: dto.address,
            city: dto.city,
            area: dto.area,
            googleMapLink: dto.googleMapLink,
            totalUnits: dto.totalUnits,
            pricePerUnit: dto.pricePerUnit,
            yearBuilt: dto.yearBuilt,
            bedrooms: dto.bedrooms,
            bathrooms: dto.bathrooms,
            squareMeters: dto.squareMeters,
            amenities: dto.amenities,
            minLeaseTerm: dto.minLeaseTerm,
            images: dto.images,
            featured: dto.featured,
            status: dto.status || 'active',
            payForFeatured: dto.payForFeatured,
            featuredDuration: dto.featuredDuration,
            role: userRole,
            units,
            listingType: dto.listingType,
            monthlyRent: dto.monthlyRent,
            salePrice: dto.salePrice,
        };
        if (userRole === role_enum_1.Role.OWNER) {
            propertyData.owner = user;
        }
        else if (userRole === role_enum_1.Role.ADMIN) {
            propertyData.owner = undefined;
        }
        const property = this.propertyRepository.create(propertyData);
        return this.propertyRepository.save(property);
    }
    async updateProperty(propertyId, userId, userRole, dto) {
        const property = await this.propertyRepository.findOne({
            where: { id: propertyId },
            relations: ['owner'],
        });
        if (!property) {
            throw new common_1.NotFoundException('Property not found');
        }
        if (userRole === role_enum_1.Role.OWNER && property.owner?.id !== userId) {
            throw new common_1.ForbiddenException('You do not own this property, Access Denied');
        }
        if (dto.images && dto.images.length > 0) {
            property.images = dto.images;
        }
        delete dto.images;
        Object.assign(property, dto);
        return this.propertyRepository.save(property);
    }
    async deleteProperty(propertyId, userId, userRole) {
        const property = await this.propertyRepository.findOne({
            where: { id: propertyId },
            relations: ['owner'],
        });
        if (!property) {
            throw new common_1.NotFoundException('Property not found');
        }
        if (userRole === role_enum_1.Role.OWNER && property.owner?.id !== userId) {
            throw new common_1.ForbiddenException('You do not own this property');
        }
        const leases = await this.leaseRepository.find({
            where: { property: { id: propertyId } },
        });
        const leaseIds = leases.map(lease => lease.id);
        if (leaseIds.length > 0) {
            await this.paymentRepository.delete({ lease: (0, typeorm_2.In)(leaseIds) });
        }
        await this.leaseRepository.delete({ property: { id: propertyId } });
        await this.propertyRepository.remove(property);
    }
    async getAllProperties() {
        return this.propertyRepository.find({
            relations: ['owner', 'units'],
        });
    }
    async getPropertyById(id, userId, userRole) {
        const property = await this.propertyRepository.findOne({
            where: { id },
            relations: ['owner', 'units'],
        });
        if (!property) {
            console.log(`Property with ID ${id} not found`);
            throw new common_1.NotFoundException('Property not found');
        }
        console.log(`Property owner ID: ${property.owner?.id}, Request user ID: ${userId}, userRole: ${userRole}`);
        if (userRole === role_enum_1.Role.OWNER && property.owner?.id !== userId) {
            console.log('Access denied: user does not own the property');
            throw new common_1.ForbiddenException('You do not have permission to access this property');
        }
        return property;
    }
    async findPropertyById(id, userId, userRole) {
        const property = await this.propertyRepository.findOne({
            where: { id },
            relations: ['tenant', 'owner', 'units'],
        });
        if (!property) {
            console.log(`Property with ID ${id} not found`);
            throw new common_1.NotFoundException('Property not found');
        }
        console.log(`Property owner ID: ${property.owner?.id}, Request user ID: ${userId}, userRole: ${userRole}`);
        if (userRole === role_enum_1.Role.OWNER && property.owner?.id !== userId) {
            console.log('Access denied: user does not own the property');
            throw new common_1.ForbiddenException('You do not have permission to access this property');
        }
        return property;
    }
    async countPropertiesByOwner(ownerId) {
        return this.propertyRepository.count({ where: { ownerId } });
    }
    async getPropertiesByOwner(ownerId) {
        return this.propertyRepository.find({
            where: { owner: { id: ownerId } },
            relations: ['units'],
        });
    }
    async getTenantsByPropertyId(propertyId) {
        const leases = await this.leaseRepository.find({
            where: { propertyId },
            relations: ['tenant'],
        });
        const tenantsMap = new Map();
        for (const lease of leases) {
            if (lease.tenant && !tenantsMap.has(lease.tenant.id)) {
                tenantsMap.set(lease.tenant.id, lease.tenant);
            }
        }
        return Array.from(tenantsMap.values());
    }
    async getUnitsByPropertyId(propertyId) {
        return this.unitRepository.find({
            where: { property: { id: propertyId } },
            relations: ['property'],
        });
    }
    async calculateTotalRevenue(ownerId) {
        const totalRevenue = 850000;
        return totalRevenue;
    }
    async calculateOccupancyRate(ownerId) {
        const occupancyRate = 92;
        return occupancyRate;
    }
    async getPropertiesByTenant(tenantId) {
        const tenant = await this.tenantRepository.findOne({
            where: { id: tenantId },
            relations: ['property', 'leases', 'leases.unit', 'leases.unit.property'],
        });
        if (!tenant) {
            throw new common_1.NotFoundException('Tenant not found');
        }
        const propertiesSet = new Map();
        if (tenant.property) {
            propertiesSet.set(tenant.property.id, tenant.property);
        }
        if (tenant.leases?.length) {
            for (const lease of tenant.leases) {
                const leaseProperty = lease.unit?.property;
                if (leaseProperty) {
                    propertiesSet.set(leaseProperty.id, leaseProperty);
                }
            }
        }
        const properties = Array.from(propertiesSet.values());
        if (properties.length === 0) {
            throw new common_1.NotFoundException('No properties found for this tenant');
        }
        const propertyIds = properties.map(p => p.id);
        const propertiesWithOwners = await this.propertyRepository.find({
            where: {
                id: (0, typeorm_2.In)(propertyIds),
            },
            relations: ['owner'],
        });
        return propertiesWithOwners;
    }
    async countPaidActiveTenants(ownerId) {
        const qb = this.tenantRepository.createQueryBuilder('tenant')
            .innerJoin('tenant.property', 'property', 'property.ownerId = :ownerId', { ownerId })
            .innerJoin('tenant.payments', 'payment', 'payment.status = :paidStatus', { paidStatus: 'paid' })
            .where('tenant.status = :approvedStatus', { approvedStatus: account_status_enum_1.AccountStatus.APPROVED })
            .select('COUNT(DISTINCT tenant.id)', 'count');
        const result = await qb.getRawOne();
        return parseInt(result.count, 10);
    }
    async getAvailablePropertiesForTenants() {
        return this.propertyRepository
            .createQueryBuilder('property')
            .leftJoinAndSelect('property.units', 'unit')
            .leftJoinAndSelect('property.owner', 'owner')
            .where('property.status = :status', { status: 'active' })
            .andWhere('(property.totalUnits = 0 OR unit.id IS NOT NULL AND unit.availability = :vacant)', { vacant: 'vacant' })
            .getMany();
    }
    async getPropertiesWithAvailableUnits() {
        const properties = await this.propertyRepository.find({ relations: ['units'] });
        return properties.map(property => {
            const availableUnits = property.units.filter(unit => unit.status === 'vacant').length;
            return {
                ...property,
                availableUnits,
            };
        });
    }
};
exports.OwnerPropertiesService = OwnerPropertiesService;
exports.OwnerPropertiesService = OwnerPropertiesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(property_entity_1.Property)),
    __param(1, (0, typeorm_1.InjectRepository)(owner_entity_1.Owner)),
    __param(2, (0, typeorm_1.InjectRepository)(admin_entity_1.Admin)),
    __param(3, (0, typeorm_1.InjectRepository)(tenant_entity_1.Tenant)),
    __param(4, (0, typeorm_1.InjectRepository)(lease_entity_1.Lease)),
    __param(5, (0, typeorm_1.InjectRepository)(payment_entity_1.Payment)),
    __param(6, (0, typeorm_1.InjectRepository)(unit_entity_1.Unit)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], OwnerPropertiesService);
//# sourceMappingURL=properties.service.js.map