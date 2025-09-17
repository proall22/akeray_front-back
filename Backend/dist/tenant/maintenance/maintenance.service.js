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
const unit_entity_1 = require("../../units/entities/unit.entity");
let MaintenanceRequestService = class MaintenanceRequestService {
    maintenanceRequestRepository;
    tenantRepository;
    propertyRepository;
    unitRepository;
    landlordRepository;
    userRepository;
    constructor(maintenanceRequestRepository, tenantRepository, propertyRepository, unitRepository, landlordRepository, userRepository) {
        this.maintenanceRequestRepository = maintenanceRequestRepository;
        this.tenantRepository = tenantRepository;
        this.propertyRepository = propertyRepository;
        this.unitRepository = unitRepository;
        this.landlordRepository = landlordRepository;
        this.userRepository = userRepository;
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
    async findByTenant(tenant) {
        return this.maintenanceRequestRepository.find({
            where: { tenant: { id: tenant.id } },
            relations: ["property", "landlord", "assignedTo", "unit", "owner"],
            order: { createdAt: "DESC" },
        });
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
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], MaintenanceRequestService);
//# sourceMappingURL=maintenance.service.js.map