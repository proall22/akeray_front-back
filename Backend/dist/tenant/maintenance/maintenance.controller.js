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
exports.MaintenanceRequestController = void 0;
const common_1 = require("@nestjs/common");
const maintenance_service_1 = require("./maintenance.service");
const maintenance_request_dto_1 = require("./dto/maintenance-request.dto");
const update_request_dto_1 = require("./dto/update-request.dto");
const tenant_service_1 = require("../tenant.service");
const roles_decorator_1 = require("../../shared/decorators/roles.decorator");
const jwt_auth_guard_1 = require("../../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../../auth/guards/roles.guard");
const role_enum_1 = require("../../shared/enums/role.enum");
let MaintenanceRequestController = class MaintenanceRequestController {
    maintenanceService;
    tenantService;
    constructor(maintenanceService, tenantService) {
        this.maintenanceService = maintenanceService;
        this.tenantService = tenantService;
    }
    async createMaintenance(dto) {
        return this.maintenanceService.createMaintenanceRequest(dto);
    }
    async getMaintenanceRequestsByTenant(req) {
        const tenantId = req.user?.id;
        if (!tenantId)
            throw new common_1.NotFoundException('Tenant ID not found in token');
        return this.maintenanceService.getRequestsByTenant(tenantId);
    }
    async getMaintenanceRequests(req, propertyId, unitId) {
        const tenantId = req.user?.id;
        if (!tenantId)
            throw new common_1.NotFoundException('Tenant ID not found');
        return this.maintenanceService.findByTenantAndPropertyUnit(tenantId, propertyId, unitId);
    }
    async getAllMaintenanceRequests() {
        return this.maintenanceService.findAllForAdmin();
    }
    async getMaintenanceForOwner(req) {
        const ownerId = req.user?.id;
        if (!ownerId)
            throw new common_1.NotFoundException('Owner ID not found in token');
        return this.maintenanceService.findByOwner(ownerId);
    }
    async getMaintenanceByTenantAndId(id, req) {
        const tenantId = req.user?.id;
        if (!tenantId)
            throw new common_1.NotFoundException('Tenant ID not found in token');
        const maintenance = await this.maintenanceService.findById(id);
        if (!maintenance) {
            throw new common_1.NotFoundException(`Maintenance request with id ${id} not found`);
        }
        if (maintenance.tenantId !== tenantId) {
            throw new common_1.NotFoundException(`Maintenance request does not belong to tenant`);
        }
        return maintenance;
    }
    async getMaintenanceByOwnerAndId(id, req) {
        const ownerId = req.user?.id;
        if (!ownerId)
            throw new common_1.NotFoundException('Owner ID not found in token');
        const maintenance = await this.maintenanceService.findById(id);
        if (!maintenance) {
            throw new common_1.NotFoundException(`Maintenance request with id ${id} not found`);
        }
        if (maintenance.property?.owner?.id !== ownerId) {
            throw new common_1.NotFoundException(`Maintenance request does not belong to owner`);
        }
        return maintenance;
    }
    async getMaintenanceByAdminAndId(id) {
        const maintenance = await this.maintenanceService.findById(id);
        if (!maintenance) {
            throw new common_1.NotFoundException(`Maintenance request with id ${id} not found`);
        }
        return maintenance;
    }
    async updateMaintenanceRequest(id, dto, req) {
        const userId = req.user?.id;
        const userRole = req.user?.role;
        const maintenance = await this.maintenanceService.findById(id);
        if (!maintenance) {
            throw new common_1.NotFoundException(`Maintenance request with id ${id} not found`);
        }
        if (userRole === role_enum_1.Role.TENANT && maintenance.tenantId !== userId) {
            throw new common_1.NotFoundException('You are not authorized to update this request');
        }
        if (userRole === role_enum_1.Role.OWNER && maintenance.property?.owner?.id !== userId) {
            throw new common_1.NotFoundException('You are not authorized to update this request');
        }
        return this.maintenanceService.updateMaintenanceRequest(id, dto);
    }
    async MaintenanceRequest(id, dto, req) {
        const userId = req.user?.id;
        const userRole = req.user?.role;
        const maintenance = await this.maintenanceService.findById(id);
        if (!maintenance) {
            throw new common_1.NotFoundException(`Maintenance request with id ${id} not found`);
        }
        if (userRole === role_enum_1.Role.TENANT && maintenance.tenantId !== userId) {
            throw new common_1.NotFoundException('You are not authorized to update this request');
        }
        if (userRole === role_enum_1.Role.OWNER && maintenance.property?.owner?.id !== userId) {
            throw new common_1.NotFoundException('You are not authorized to update this request');
        }
        return this.maintenanceService.updateMaintenanceRequest(id, dto);
    }
    async deleteMaintenance(id) {
        const maintenance = await this.maintenanceService.findById(id);
        if (!maintenance) {
            throw new common_1.NotFoundException(`Maintenance request with ID ${id} not found`);
        }
        await this.maintenanceService.delete(id);
        return { message: 'Maintenance request deleted successfully' };
    }
};
exports.MaintenanceRequestController = MaintenanceRequestController;
__decorate([
    (0, common_1.Post)('maintenance'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [maintenance_request_dto_1.CreateMaintenanceRequestDto]),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "createMaintenance", null);
__decorate([
    (0, common_1.Get)('my-maintenance'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "getMaintenanceRequestsByTenant", null);
__decorate([
    (0, common_1.Get)('tenant/maintenance'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('propertyId')),
    __param(2, (0, common_1.Query)('unitId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "getMaintenanceRequests", null);
__decorate([
    (0, common_1.Get)('admin/maintenance'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "getAllMaintenanceRequests", null);
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER),
    (0, common_1.Get)('owner/maintenance'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "getMaintenanceForOwner", null);
__decorate([
    (0, common_1.Get)('tenant/maintenance/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "getMaintenanceByTenantAndId", null);
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER),
    (0, common_1.Get)('owner/maintenance/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "getMaintenanceByOwnerAndId", null);
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    (0, common_1.Get)('admin/maintenance/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "getMaintenanceByAdminAndId", null);
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN, role_enum_1.Role.TENANT),
    (0, common_1.Put)('admin/maintenance/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, update_request_dto_1.UpdateMaintenanceRequestDto, Object]),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "updateMaintenanceRequest", null);
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN, role_enum_1.Role.TENANT, role_enum_1.Role.OWNER),
    (0, common_1.Put)('tenant/maintenance/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, update_request_dto_1.UpdateMaintenanceRequestDto, Object]),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "MaintenanceRequest", null);
__decorate([
    (0, common_1.Delete)('admin/maintenance/:id'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "deleteMaintenance", null);
exports.MaintenanceRequestController = MaintenanceRequestController = __decorate([
    (0, common_1.Controller)(''),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [maintenance_service_1.MaintenanceRequestService,
        tenant_service_1.TenantService])
], MaintenanceRequestController);
//# sourceMappingURL=maintenance.controller.js.map