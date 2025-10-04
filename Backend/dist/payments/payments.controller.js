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
exports.PaymentsController = void 0;
const common_1 = require("@nestjs/common");
const payments_service_1 = require("./payments.service");
const create_payment_dto_1 = require("./dto/create-payment.dto");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../shared/decorators/roles.decorator");
const role_enum_1 = require("../shared/enums/role.enum");
const platform_express_1 = require("@nestjs/platform-express");
let PaymentsController = class PaymentsController {
    paymentsService;
    constructor(paymentsService) {
        this.paymentsService = paymentsService;
    }
    async createPayment(propertyId, unitId, createPaymentDto, req) {
        const tenantId = req.user?.id;
        if (!tenantId) {
            throw new common_1.BadRequestException('Invalid tenant ID from token');
        }
        createPaymentDto.tenantId = tenantId;
        createPaymentDto.propertyId = propertyId;
        createPaymentDto.unitId = unitId;
        return this.paymentsService.createPayment(createPaymentDto);
    }
    async createStandalonePayment(propertyId, uploadedDocuments, createPaymentDto, req) {
        const tenantId = req.user?.id;
        if (!tenantId) {
            throw new common_1.BadRequestException('Invalid tenant ID from token');
        }
        createPaymentDto.tenantId = tenantId;
        createPaymentDto.propertyId = propertyId;
        createPaymentDto.uploadedDocuments = uploadedDocuments;
        return this.paymentsService.createPayment(createPaymentDto);
    }
    async updatePayment(paymentId, uploadedDocuments, updatePaymentDto, req) {
        const tenantId = req.user?.id;
        if (!tenantId) {
            throw new common_1.BadRequestException('Invalid tenant ID from token');
        }
        updatePaymentDto.tenantId = tenantId;
        updatePaymentDto.uploadedDocuments = uploadedDocuments;
        return this.paymentsService.updatePayment(paymentId, updatePaymentDto);
    }
    async getAllPayments() {
        return this.paymentsService.getAllPayments();
    }
    async getPaymentById(paymentId) {
        return this.paymentsService.getPaymentById(paymentId);
    }
    async getOwnerPaymentById(paymentId) {
        return this.paymentsService.getPaymentById(paymentId);
    }
    async getAdminPaymentById(paymentId) {
        return this.paymentsService.getPaymentById(paymentId);
    }
    async getTenantPaymentById(paymentId) {
        return this.paymentsService.getPaymentById(paymentId);
    }
    async getPaymentsByTenant(req) {
        const tenantId = req.user?.id;
        console.log('Fetching payments for tenant:', tenantId);
        if (!tenantId) {
            throw new common_1.NotFoundException('Tenant ID not found in token');
        }
        return this.paymentsService.getPaymentsByTenant(tenantId);
    }
    async verifyPaymentRequest(id, body) {
        return this.paymentsService.verifyPaymentRequest(id, body.status, body.rejectionReason);
    }
    async getPaymentsByOwner(req) {
        const ownerId = req.user?.id;
        if (!ownerId) {
            throw new common_1.UnauthorizedException('Owner ID not found in token');
        }
        return this.paymentsService.getPaymentsByOwner(ownerId);
    }
    async getPaymentsByLeaseId(leaseId) {
        return this.paymentsService.getPaymentsByLeaseId(leaseId);
    }
    async getPaymentsByLease(leaseId) {
        return this.paymentsService.getPaymentsByLeaseId(leaseId);
    }
    async deletePayment(paymentId) {
        return this.paymentsService.deletePayment(paymentId);
    }
    async getTenantCount(req) {
        const ownerId = req.user?.id;
        if (!ownerId) {
            throw new common_1.UnauthorizedException('Owner ID not found in token');
        }
        const count = await this.paymentsService.countTenantsByOwner(ownerId);
        return { count };
    }
    async getPaymentSummary(req) {
        const ownerId = req.user?.id;
        if (!ownerId) {
            throw new common_1.UnauthorizedException('Owner ID not found in token');
        }
        return this.paymentsService.getPaymentSummaryByOwner(ownerId);
    }
    async getPaymentsByLeaseForTenant(leaseId, req) {
        const tenantId = req.user?.id;
        if (!tenantId) {
            throw new common_1.UnauthorizedException('Tenant ID not found in token');
        }
        return this.paymentsService.getPaymentsByLeaseId(leaseId);
    }
};
exports.PaymentsController = PaymentsController;
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Post)('properties/:propertyId/units/:unitId/payment'),
    __param(0, (0, common_1.Param)('propertyId', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Param)('unitId', common_1.ParseIntPipe)),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number, create_payment_dto_1.CreatePaymentDto, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "createPayment", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Post)('properties/:propertyId/payment'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('uploadedDocuments', 5)),
    __param(0, (0, common_1.Param)('propertyId', common_1.ParseIntPipe)),
    __param(1, (0, common_1.UploadedFiles)()),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Array, create_payment_dto_1.CreatePaymentDto, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "createStandalonePayment", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Patch)('payments/:paymentId'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('uploadedDocuments', 5)),
    __param(0, (0, common_1.Param)('paymentId')),
    __param(1, (0, common_1.UploadedFiles)()),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Array, create_payment_dto_1.CreatePaymentDto, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "updatePayment", null);
__decorate([
    (0, common_1.Get)('admin/payments'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getAllPayments", null);
__decorate([
    (0, common_1.Get)(':paymentId'),
    __param(0, (0, common_1.Param)('paymentId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getPaymentById", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    (0, common_1.Get)('/owner/payments/:paymentId'),
    __param(0, (0, common_1.Param)('paymentId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getOwnerPaymentById", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    (0, common_1.Get)('/admin/payments/:paymentId'),
    __param(0, (0, common_1.Param)('paymentId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getAdminPaymentById", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN, role_enum_1.Role.TENANT),
    (0, common_1.Get)('/tenant/payments/:paymentId'),
    __param(0, (0, common_1.Param)('paymentId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getTenantPaymentById", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Get)('tenant/payments'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getPaymentsByTenant", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN, role_enum_1.Role.OWNER),
    (0, common_1.Patch)('payments/:id/verify'),
    __param(0, (0, common_1.Param)('id', new common_1.ParseUUIDPipe())),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "verifyPaymentRequest", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    (0, common_1.Get)('owner/payments'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getPaymentsByOwner", null);
__decorate([
    (0, common_1.Get)('/admin/payments/lease/:leaseId'),
    __param(0, (0, common_1.Param)('leaseId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getPaymentsByLeaseId", null);
__decorate([
    (0, common_1.Get)('/owner/payments/lease/:leaseId'),
    __param(0, (0, common_1.Param)('leaseId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getPaymentsByLease", null);
__decorate([
    (0, common_1.Delete)(':paymentId'),
    __param(0, (0, common_1.Param)('paymentId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "deletePayment", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    (0, common_1.Get)('/owner/tenants/count'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getTenantCount", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    (0, common_1.Get)('owner/payment-summary'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getPaymentSummary", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.TENANT),
    (0, common_1.Get)('tenant/payments/lease/:leaseId'),
    __param(0, (0, common_1.Param)('leaseId')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getPaymentsByLeaseForTenant", null);
exports.PaymentsController = PaymentsController = __decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [payments_service_1.PaymentsService])
], PaymentsController);
//# sourceMappingURL=payments.controller.js.map