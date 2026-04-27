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
const fs_1 = require("fs");
const path_1 = require("path");
const purchase_payment_service_1 = require("./purchase-payment.service");
const create_purchase_payment_dto_1 = require("./dto/create-purchase-payment.dto");
const multer_1 = require("multer");
const path_2 = require("path");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../shared/decorators/roles.decorator");
const role_enum_1 = require("../shared/enums/role.enum");
const platform_express_1 = require("@nestjs/platform-express");
let PurchasePaymentController = class PurchasePaymentController {
    paymentService;
    constructor(paymentService) {
        this.paymentService = paymentService;
    }
    async create(dto, uploadedDocuments) {
        if (uploadedDocuments && uploadedDocuments.length > 0) {
            dto.uploadedDocuments = uploadedDocuments.map((file) => file.filename);
        }
        return this.paymentService.createPayment(dto);
    }
    async getMyRequests(req) {
        const tenantId = req.user?.id;
        if (!tenantId) {
            throw new common_1.UnauthorizedException('Tenant not authenticated');
        }
        return this.paymentService.getPaymentsForTenant(tenantId);
    }
    async getMyRequestById(req, id) {
        const tenantId = req.user?.id;
        if (!tenantId) {
            throw new common_1.UnauthorizedException('Tenant not authenticated');
        }
        const payment = await this.paymentService.getPaymentByIdForTenant(id, tenantId);
        if (!payment) {
            throw new common_1.NotFoundException('Purchase payment not found or access denied');
        }
        return payment;
    }
    async getMyPurchasePayments(req) {
        const ownerId = req.user?.id;
        if (!ownerId) {
            throw new common_1.UnauthorizedException('Owner not authenticated');
        }
        return this.paymentService.getPaymentsForOwner(ownerId);
    }
    async getMyRequestsById(req, id) {
        const user = req.user;
        if (!user) {
            throw new common_1.UnauthorizedException('User not authenticated');
        }
        let payment;
        if (user.role === role_enum_1.Role.ADMIN) {
            payment = await this.paymentService.getPaymentById(id);
        }
        else if (user.role === role_enum_1.Role.OWNER) {
            payment = await this.paymentService.getPaymentByIdForTenant(id, user.id);
        }
        else {
            throw new common_1.ForbiddenException('Access denied');
        }
        if (!payment) {
            throw new common_1.NotFoundException('Purchase payment not found or access denied');
        }
        return payment;
    }
    async downloadUploadedDocument(filename, res) {
        const filePath = (0, path_1.join)(__dirname, '..', '..', 'uploads', 'purchase-documents', filename);
        if (!(0, fs_1.existsSync)(filePath)) {
            throw new common_1.NotFoundException('Document not found');
        }
        res.set({
            'Content-Disposition': `inline; filename="${filename}"`,
        });
        const fileStream = (0, fs_1.createReadStream)(filePath);
        fileStream.pipe(res);
    }
    async getBySale(saleId) {
        return this.paymentService.getPaymentsBySale(saleId);
    }
    async verify(id, body) {
        return this.paymentService.verifyPayment(id, body.status, body.rejectionReason);
    }
    async updatePurchasePayment(id, uploadedDocuments, dto, req) {
        const tenantId = req.user?.id;
        if (!tenantId) {
            throw new common_1.UnauthorizedException('Tenant not authenticated');
        }
        dto.tenantId = tenantId;
        dto.uploadedDocuments = uploadedDocuments.map(file => file.filename);
        return this.paymentService.updatePurchasePayment(id, dto);
    }
    async getAll() {
        return this.paymentService.getAllPayments();
    }
    async deletePurchasePayment(id, req) {
        const user = req.user;
        if (!user) {
            throw new common_1.UnauthorizedException('User not authenticated');
        }
        await this.paymentService.deletePayment(id);
        return { message: 'Purchase payment deleted successfully' };
    }
};
exports.PurchasePaymentController = PurchasePaymentController;
__decorate([
    (0, common_1.Post)('/purchase-payments'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('uploadedDocuments', 5, {
        storage: (0, multer_1.diskStorage)({
            destination: './uploads/purchase-documents',
            filename: (req, file, cb) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                const ext = (0, path_2.extname)(file.originalname);
                cb(null, `doc-${uniqueSuffix}${ext}`);
            },
        }),
        fileFilter: (req, file, cb) => {
            const allowedMimes = [
                'application/pdf',
                'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'image/jpeg',
                'image/png',
            ];
            if (!allowedMimes.includes(file.mimetype)) {
                return cb(new common_1.BadRequestException('Only PDF, DOC, DOCX, JPG, PNG files are allowed'), false);
            }
            cb(null, true);
        },
        limits: { fileSize: 10 * 1024 * 1024 },
    })),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.UploadedFiles)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_purchase_payment_dto_1.CreatePurchasePaymentDto, Array]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('tenant/my-requests'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "getMyRequests", null);
__decorate([
    (0, common_1.Get)('tenant/my-requests/:id'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "getMyRequestById", null);
__decorate([
    (0, common_1.Get)('owner/purchase-payments'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "getMyPurchasePayments", null);
__decorate([
    (0, common_1.Get)('/purchase-payments/:id'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "getMyRequestsById", null);
__decorate([
    (0, common_1.Get)('/purchase-payments/documents/:filename'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN, role_enum_1.Role.TENANT),
    __param(0, (0, common_1.Param)('filename')),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "downloadUploadedDocument", null);
__decorate([
    (0, common_1.Get)(':saleId'),
    __param(0, (0, common_1.Param)('saleId', new common_1.ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "getBySale", null);
__decorate([
    (0, common_1.Patch)('purchase-payments/:id/verify'),
    __param(0, (0, common_1.Param)('id', new common_1.ParseUUIDPipe())),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "verify", null);
__decorate([
    (0, common_1.Patch)('purchase-payments/:id'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('uploadedDocuments', 5, {
        storage: (0, multer_1.diskStorage)({
            destination: './uploads/purchase-documents',
            filename: (req, file, cb) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                const ext = (0, path_2.extname)(file.originalname);
                cb(null, `doc-${uniqueSuffix}${ext}`);
            },
        }),
        fileFilter: (req, file, cb) => {
            const allowedMimes = [
                'application/pdf',
                'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'image/jpeg',
                'image/png',
            ];
            if (!allowedMimes.includes(file.mimetype)) {
                return cb(new common_1.BadRequestException('Only PDF, DOC, DOCX, JPG, PNG files are allowed'), false);
            }
            cb(null, true);
        },
        limits: { fileSize: 10 * 1024 * 1024 },
    })),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.TENANT),
    __param(0, (0, common_1.Param)('id', new common_1.ParseUUIDPipe())),
    __param(1, (0, common_1.UploadedFiles)()),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Array, Object, Object]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "updatePurchasePayment", null);
__decorate([
    (0, common_1.Get)('admin/purchase-payments'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN, role_enum_1.Role.OWNER),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "getAll", null);
__decorate([
    (0, common_1.Delete)('admin/purchase-payments/:id'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN, role_enum_1.Role.OWNER),
    __param(0, (0, common_1.Param)('id', new common_1.ParseUUIDPipe())),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], PurchasePaymentController.prototype, "deletePurchasePayment", null);
exports.PurchasePaymentController = PurchasePaymentController = __decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN, role_enum_1.Role.TENANT),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [purchase_payment_service_1.PurchasePaymentService])
], PurchasePaymentController);
//# sourceMappingURL=purchase-payment.controller.js.map