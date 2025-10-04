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
exports.SalesController = void 0;
const common_1 = require("@nestjs/common");
const sales_service_1 = require("./sales.service");
const platform_express_1 = require("@nestjs/platform-express");
const create_sale_dto_1 = require("./dto/create-sale.dto");
const confirm_sale_dto_1 = require("./dto/confirm-sale.dto");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../shared/decorators/roles.decorator");
const role_enum_1 = require("../shared/enums/role.enum");
let SalesController = class SalesController {
    salesService;
    constructor(salesService) {
        this.salesService = salesService;
    }
    async create(createSaleDto, req) {
        const tenantId = req.user?.id;
        if (!tenantId) {
            throw new common_1.UnauthorizedException('Tenant not authenticated');
        }
        const payload = {
            ...createSaleDto,
            propertyId: Number(createSaleDto.propertyId),
            salePrice: Number(createSaleDto.salePrice),
            ...(createSaleDto.unitId ? { unitId: Number(createSaleDto.unitId) } : {}),
        };
        return this.salesService.createSale(payload, tenantId);
    }
    async confirmSale(id, body, files) {
        const { agreeToTerms, digitalSignature, confirmDetails } = body;
        if (!agreeToTerms || !digitalSignature || !confirmDetails) {
            throw new common_1.BadRequestException('Please complete all required fields and agreements');
        }
        if (!files?.uploadedDocuments || files.uploadedDocuments.length === 0) {
            throw new common_1.BadRequestException('Please upload at least one required document.');
        }
        return this.salesService.confirmSale(id, {
            agreeToTerms,
            digitalSignature,
            confirmDetails,
            uploadedDocuments: files.uploadedDocuments,
        });
    }
    async getConfirmedSalesByTenant(req) {
        const tenantId = req.user?.id;
        if (!tenantId) {
            throw new common_1.UnauthorizedException('Tenant not authenticated');
        }
        return this.salesService.getSalesByTenantAndStatus(tenantId, 'confirmed');
    }
    async getConfirmedSalesByOwner(req) {
        const ownerId = req.user?.id;
        if (!ownerId) {
            throw new common_1.UnauthorizedException('Owner not authenticated');
        }
        return this.salesService.getSalesByOwnerAndStatus(ownerId, 'confirmed');
    }
    async findAll() {
        return this.salesService.getAllSales();
    }
    async findOne(id) {
        return this.salesService.getSaleById(id);
    }
    async update(id, updateData) {
        return this.salesService.updateSale(id, updateData);
    }
    async remove(id) {
        return this.salesService.deleteSale(id);
    }
};
exports.SalesController = SalesController;
__decorate([
    (0, common_1.Post)('/user/sales'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_sale_dto_1.CreateSaleDto, Object]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)('/user/sales/:id/confirm'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileFieldsInterceptor)([
        { name: 'uploadedDocuments', maxCount: 10 },
    ])),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.UploadedFiles)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, confirm_sale_dto_1.ConfirmSaleDto, Object]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "confirmSale", null);
__decorate([
    (0, common_1.Get)('/user/sales/confirmed'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.TENANT),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "getConfirmedSalesByTenant", null);
__decorate([
    (0, common_1.Get)('/owner/sales/confirmed'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "getConfirmedSalesByOwner", null);
__decorate([
    (0, common_1.Get)('/user/sales'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "findOne", null);
__decorate([
    (0, common_1.Patch)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, confirm_sale_dto_1.ConfirmSaleDto]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], SalesController.prototype, "remove", null);
exports.SalesController = SalesController = __decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN, role_enum_1.Role.TENANT),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [sales_service_1.SalesService])
], SalesController);
//# sourceMappingURL=sales.controller.js.map