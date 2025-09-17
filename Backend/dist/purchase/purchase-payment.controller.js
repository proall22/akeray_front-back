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
exports.PurchasePaymentController = void 0;
const common_1 = require("@nestjs/common");
const purchase_payment_service_1 = require("./purchase-payment.service");
const create_purchase_payment_dto_1 = require("./dto/create-purchase-payment.dto");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../shared/decorators/roles.decorator");
const role_enum_1 = require("../shared/enums/role.enum");
let PurchasePaymentController = class PurchasePaymentController {
    paymentService;
    constructor(paymentService) {
        this.paymentService = paymentService;
    }
    async create(dto) {
        return this.paymentService.createPayment(dto);
    }
    async getMyRequests(req) {
        const tenantId = req.user?.id;
        if (!tenantId) {
            throw new common_1.UnauthorizedException('Tenant not authenticated');
        }
        return this.paymentService.getPaymentsForTenant(tenantId);
    }
    async getBySale(saleId) {
        return this.paymentService.getPaymentsBySale(saleId);
    }
    async verify(id, status) {
        return this.paymentService.verifyPayment(id, status);
    }
    async getAll() {
        return this.paymentService.getAllPayments();
    }
};
exports.PurchasePaymentController = PurchasePaymentController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_purchase_payment_dto_1.CreatePurchasePaymentDto]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('my-requests'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "getMyRequests", null);
__decorate([
    (0, common_1.Get)(':saleId'),
    __param(0, (0, common_1.Param)('saleId', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "getBySale", null);
__decorate([
    (0, common_1.Patch)(':id/verify'),
    __param(0, (0, common_1.Param)('id', new common_1.ParseUUIDPipe())),
    __param(1, (0, common_1.Body)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "verify", null);
__decorate([
    (0, common_1.Get)(),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN, role_enum_1.Role.OWNER),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "getAll", null);
exports.PurchasePaymentController = PurchasePaymentController = __decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN, role_enum_1.Role.TENANT),
    (0, common_1.Controller)('user/purchase-payments'),
    __metadata("design:paramtypes", [purchase_payment_service_1.PurchasePaymentService])
], PurchasePaymentController);
//# sourceMappingURL=purchase-payment.controller.js.map