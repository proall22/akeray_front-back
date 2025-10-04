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
exports.BusinessSetupController = void 0;
const common_1 = require("@nestjs/common");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../shared/decorators/roles.decorator");
const role_enum_1 = require("../shared/enums/role.enum");
const business_setup_service_1 = require("./business-setup.service");
const create_business_setup_dto_1 = require("./dto/create-business-setup.dto");
let BusinessSetupController = class BusinessSetupController {
    businessService;
    constructor(businessService) {
        this.businessService = businessService;
    }
    async createOrUpdate(req, dto) {
        const ownerId = req.user.id;
        return this.businessService.createOrUpdate(ownerId, dto);
    }
    async getSetup(req) {
        const ownerId = req.user.id;
        return this.businessService.getByOwner(ownerId);
    }
    async getSetupForTenant(req) {
        const tenantId = req.user.id;
        const result = await this.businessService.getBusinessSetupWithTenants(tenantId);
        if (!result?.businessSetup) {
            throw new common_1.NotFoundException(`Business setup not found for tenant ${tenantId}`);
        }
        return result.businessSetup;
    }
};
exports.BusinessSetupController = BusinessSetupController;
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    (0, common_1.Post)('owner/business-setup'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_business_setup_dto_1.CreateBusinessSetupDto]),
    __metadata("design:returntype", Promise)
], BusinessSetupController.prototype, "createOrUpdate", null);
__decorate([
    (0, common_1.Get)('owner/business-setup'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BusinessSetupController.prototype, "getSetup", null);
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.TENANT),
    (0, common_1.Get)('tenant/business-setup'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BusinessSetupController.prototype, "getSetupForTenant", null);
exports.BusinessSetupController = BusinessSetupController = __decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [business_setup_service_1.BusinessSetupService])
], BusinessSetupController);
//# sourceMappingURL=business-setup.controller.js.map