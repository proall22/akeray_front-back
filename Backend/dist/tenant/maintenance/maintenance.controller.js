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
const tenant_service_1 = require("../tenant.service");
const jwt_auth_guard_1 = require("../../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../../auth/guards/roles.guard");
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
    async getMaintenanceRequests(tenantId) {
        const tenant = await this.tenantService.findById(tenantId);
        if (!tenant) {
            throw new common_1.NotFoundException(`Tenant with id ${tenantId} not found`);
        }
        return this.maintenanceService.findByTenant(tenant);
    }
    async getAllMaintenanceRequests() {
        return this.maintenanceService.findAllForAdmin();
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
    __param(0, (0, common_1.Param)('tenantId', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "getMaintenanceRequests", null);
__decorate([
    (0, common_1.Get)('admin/maintenance'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MaintenanceRequestController.prototype, "getAllMaintenanceRequests", null);
exports.MaintenanceRequestController = MaintenanceRequestController = __decorate([
    (0, common_1.Controller)(''),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [maintenance_service_1.MaintenanceRequestService,
        tenant_service_1.TenantService])
], MaintenanceRequestController);
//# sourceMappingURL=maintenance.controller.js.map