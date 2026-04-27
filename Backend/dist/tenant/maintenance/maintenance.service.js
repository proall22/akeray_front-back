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
exports.MaintenanceRequestService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const maintenance_entity_1 = require("./maintenance.entity");
const tenant_entity_1 = require("../entities/tenant.entity");
const property_entity_1 = require("../../properties/entities/property.entity");
const landlord_entity_1 = require("../../landlord/landlord.entity");
const user_entity_1 = require("../../iam/users/entities/user.entity");
const owner_entity_1 = require("../../owner/entities/owner.entity");
const unit_entity_1 = require("../../units/entities/unit.entity");
let MaintenanceRequestService = class MaintenanceRequestService {
    maintenanceRequestRepository;
    tenantRepository;
    propertyRepository;
    unitRepository;
    landlordRepository;
    userRepository;
    ownerRepository;
    constructor(maintenanceRequestRepository, tenantRepository, propertyRepository, unitRepository, landlordRepository, userRepository, ownerRepository) {
        this.maintenanceRequestRepository = maintenanceRequestRepository;
        this.tenantRepository = tenantRepository;
        this.propertyRepository = propertyRepository;
        this.unitRepository = unitRepository;
        this.landlordRepository = landlordRepository;
        this.userRepository = userRepository;
        this.ownerRepository = ownerRepository;
    }
    async createMaintenanceRequest(dto) {
        const tenant = await this.tenantRepository.findOneBy({ id: dto.tenantId });
        if (!tenant)
            throw new common_1.NotFoundException(`Tenant with id ${dto.tenantId} not found`);
        const property = await this.propertyRepository.findOne({
            where: { id: dto.propertyId },
            relations: ['owner'],
        });
        if (!property)
            throw new common_1.NotFoundException(`Property with id ${dto.propertyId} not found`);
        if (!property.owner)
            throw new common_1.NotFoundException(`Owner for property ${dto.propertyId} not found`);
        let unit = undefined;
        if (dto.unitId) {
            const foundUnit = await this.unitRepository.findOneBy({ id: dto.unitId });
            if (!foundUnit)
                throw new common_1.NotFoundException(`Unit with id ${dto.unitId} not found`);
            unit = foundUnit;
        }
        const maintenanceRequest = new maintenance_entity_1.MaintenanceRequest();
        maintenanceRequest.title = dto.title;
        maintenanceRequest.description = dto.description;
        maintenanceRequest.priority = dto.priority;
        maintenanceRequest.category = dto.category;
        maintenanceRequest.location = dto.location ?? '';
        maintenanceRequest.images = dto.images ?? [];
        maintenanceRequest.preferredTime = dto.preferredTime ?? '';
        maintenanceRequest.contactPhone = dto.contactPhone ?? '';
        maintenanceRequest.urgentContact = dto.urgentContact ?? '';
        maintenanceRequest.status = 'pending';
        maintenanceRequest.tenant = tenant;
        maintenanceRequest.property = property;
        maintenanceRequest.unit = unit;
        maintenanceRequest.assignedTo = property.owner;
        return this.maintenanceRequestRepository.save(maintenanceRequest);
    }
    async getRequestsByTenant(tenantId) {
        return this.maintenanceRequestRepository.find({
            where: { tenant: { id: tenantId } },
            relations: ["property", "landlord", "assignedTo", "unit"],
            order: { createdAt: "DESC" },
        });
    }
    async findAllForAdmin() {
        const requests = await this.maintenanceRequestRepository.find({
            relations: ['tenant', 'property', 'landlord', 'assignedTo', 'unit'],
            order: { createdAt: 'DESC' },
        });
        return requests;
    }
    async findById(id) {
        const maintenance = await this.maintenanceRequestRepository.findOne({
            where: { id },
            relations: ['tenant', 'property', 'landlord', 'assignedTo', 'unit', 'property.owner'],
        });
        return maintenance;
    }
    async findByTenant(tenant) {
        return this.maintenanceRequestRepository.find({
            where: { tenant: { id: tenant.id } },
            relations: ["property", "landlord", "assignedTo", "unit", "owner"],
            order: { createdAt: "DESC" },
        });
    }
    async findByOwner(ownerId) {
        return this.maintenanceRequestRepository.find({
            where: {
                property: {
                    owner: { id: ownerId },
                },
            },
            relations: ['tenant', 'property', 'landlord', 'assignedTo', 'unit', 'property.owner'],
            order: { createdAt: 'DESC' },
        });
    }
    async updateMaintenanceRequest(id, dto) {
        const maintenanceRequest = await this.maintenanceRequestRepository.findOne({
            where: { id },
            relations: ['tenant', 'property', 'landlord', 'assignedTo', 'unit', 'property.owner'],
        });
        if (!maintenanceRequest) {
            throw new common_1.NotFoundException(`Maintenance request with id ${id} not found`);
        }
        if (dto.title !== undefined)
            maintenanceRequest.title = dto.title;
        if (dto.description !== undefined)
            maintenanceRequest.description = dto.description;
        if (dto.priority !== undefined)
            maintenanceRequest.priority = dto.priority;
        if (dto.category !== undefined)
            maintenanceRequest.category = dto.category;
        if (dto.location !== undefined)
            maintenanceRequest.location = dto.location;
        if (dto.images !== undefined)
            maintenanceRequest.images = dto.images;
        if (dto.preferredTime !== undefined)
            maintenanceRequest.preferredTime = dto.preferredTime;
        if (dto.contactPhone !== undefined)
            maintenanceRequest.contactPhone = dto.contactPhone;
        if (dto.urgentContact !== undefined)
            maintenanceRequest.urgentContact = dto.urgentContact;
        if (dto.status !== undefined)
            maintenanceRequest.status = dto.status;
        if (dto.assignedToId !== undefined) {
            const assignedOwner = await this.ownerRepository.findOneBy({ id: dto.assignedToId });
            if (!assignedOwner) {
                throw new common_1.NotFoundException(`Owner with id ${dto.assignedToId} not found`);
            }
            maintenanceRequest.assignedTo = assignedOwner;
        }
        if (dto.tenantId !== undefined) {
            const tenant = await this.tenantRepository.findOneBy({ id: dto.tenantId });
            if (!tenant) {
                throw new common_1.NotFoundException(`Tenant with id ${dto.tenantId} not found`);
            }
            maintenanceRequest.tenant = tenant;
        }
        if (dto.propertyId !== undefined) {
            const property = await this.propertyRepository.findOne({
                where: { id: dto.propertyId },
                relations: ['owner'],
            });
            if (!property) {
                throw new common_1.NotFoundException(`Property with id ${dto.propertyId} not found`);
            }
            maintenanceRequest.property = property;
        }
        if (dto.unitId !== undefined) {
            if (dto.unitId === null) {
                maintenanceRequest.unit = undefined;
            }
            else {
                const unit = await this.unitRepository.findOneBy({ id: dto.unitId });
                if (!unit) {
                    throw new common_1.NotFoundException(`Unit with id ${dto.unitId} not found`);
                }
                maintenanceRequest.unit = unit;
            }
        }
        if (dto.landlordId !== undefined) {
            if (dto.landlordId === null) {
                maintenanceRequest.landlord = undefined;
            }
            else {
                const landlord = await this.landlordRepository.findOneBy({ id: dto.landlordId });
                if (!landlord) {
                    throw new common_1.NotFoundException(`Landlord with id ${dto.landlordId} not found`);
                }
                maintenanceRequest.landlord = landlord;
            }
        }
        return this.maintenanceRequestRepository.save(maintenanceRequest);
    }
    async getRequestsByTenantPropertyUnit(tenantId, propertyId, unitId) {
        const queryBuilder = this.maintenanceRequestRepository.createQueryBuilder('request')
            .leftJoinAndSelect('request.property', 'property')
            .leftJoinAndSelect('request.unit', 'unit')
            .leftJoinAndSelect('request.tenant', 'tenant')
            .where('tenant.id = :tenantId', { tenantId });
        if (propertyId !== undefined) {
            queryBuilder.andWhere('property.id = :propertyId', { propertyId });
        }
        if (unitId !== undefined) {
            queryBuilder.andWhere('unit.id = :unitId', { unitId });
        }
        return queryBuilder
            .orderBy('request.createdAt', 'DESC')
            .getMany();
    }
    async findByTenantAndPropertyUnit(tenantId, propertyId, unitId) {
        const query = this.maintenanceRequestRepository.createQueryBuilder('request')
            .leftJoinAndSelect('request.property', 'property')
            .leftJoinAndSelect('request.unit', 'unit')
            .where('request.tenantId = :tenantId', { tenantId });
        if (propertyId) {
            query.andWhere('request.propertyId = :propertyId', { propertyId });
        }
        if (unitId) {
            query.andWhere('request.unitId = :unitId', { unitId });
        }
        return query.getMany();
    }
    async delete(id) {
        const result = await this.maintenanceRequestRepository.delete(id);
        if (result.affected === 0) {
            throw new common_1.NotFoundException(`Maintenance with ID ${id} not found`);
        }
    }
};
exports.MaintenanceRequestService = MaintenanceRequestService;
exports.MaintenanceRequestService = MaintenanceRequestService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(maintenance_entity_1.MaintenanceRequest)),
    __param(1, (0, typeorm_1.InjectRepository)(tenant_entity_1.Tenant)),
    __param(2, (0, typeorm_1.InjectRepository)(property_entity_1.Property)),
    __param(3, (0, typeorm_1.InjectRepository)(unit_entity_1.Unit)),
    __param(4, (0, typeorm_1.InjectRepository)(landlord_entity_1.Landlord)),
    __param(5, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(6, (0, typeorm_1.InjectRepository)(owner_entity_1.Owner)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], MaintenanceRequestService);
//# sourceMappingURL=maintenance.service.js.map