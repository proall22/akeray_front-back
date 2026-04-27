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
exports.InvoiceController = void 0;
const common_1 = require("@nestjs/common");
const invoice_service_1 = require("./invoice.service");
const create_invoice_dto_1 = require("./dto/create-invoice.dto");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../shared/decorators/roles.decorator");
const role_enum_1 = require("../shared/enums/role.enum");
let InvoiceController = class InvoiceController {
    invoiceService;
    constructor(invoiceService) {
        this.invoiceService = invoiceService;
    }
    async getTenants(req) {
        const ownerId = req.user.id;
        return this.invoiceService.getTenantsByOwner(ownerId);
    }
    async createInvoice(req, dto) {
        const ownerId = req.user.id;
        return this.invoiceService.createInvoice(ownerId, dto);
    }
    async getAllInvoicesForAdmin() {
        return this.invoiceService.getAllInvoices();
    }
    async getAdminInvoiceById(invoiceId) {
        const invoice = await this.invoiceService.getInvoiceById(invoiceId);
        if (!invoice) {
            throw new common_1.NotFoundException(`Invoice with ID ${invoiceId} not found`);
        }
        return invoice;
    }
    async getOwnerInvoiceById(req, invoiceId) {
        const ownerId = req.user.id;
        const invoice = await this.invoiceService.getInvoiceById(invoiceId);
        if (!invoice) {
            throw new common_1.NotFoundException(`Invoice ${invoiceId} not found`);
        }
        if (invoice.ownerId !== ownerId) {
            throw new common_1.UnauthorizedException('You cannot access this invoice');
        }
        return invoice;
    }
    async getOwnerInvoices(req) {
        const ownerId = req.user.id;
        return this.invoiceService.getInvoicesByOwner(ownerId);
    }
    async getTenantInvoices(req) {
        const tenantId = req.user.id;
        return this.invoiceService.getInvoicesByTenant(tenantId);
    }
    async getTenantInvoiceById(req, invoiceId) {
        const tenantId = req.user.id;
        const invoice = await this.invoiceService.getInvoiceById(invoiceId);
        if (!invoice) {
            throw new common_1.NotFoundException(`Invoice ${invoiceId} not found`);
        }
        if (invoice.tenantId !== tenantId) {
            throw new common_1.UnauthorizedException('You cannot access this invoice');
        }
        return invoice;
    }
    async deleteInvoice(id) {
        await this.invoiceService.deleteInvoice(id);
        return { message: 'Invoice deleted successfully' };
    }
};
exports.InvoiceController = InvoiceController;
__decorate([
    (0, common_1.Get)('tenants'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "getTenants", null);
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    (0, common_1.Post)('invoices'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_invoice_dto_1.CreateInvoiceDto]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "createInvoice", null);
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    (0, common_1.Get)('admin/invoices'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "getAllInvoicesForAdmin", null);
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    (0, common_1.Get)('admin/invoices/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "getAdminInvoiceById", null);
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    (0, common_1.Get)('owner/invoices/:id'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "getOwnerInvoiceById", null);
__decorate([
    (0, common_1.Get)('owner/invoices'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "getOwnerInvoices", null);
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.TENANT),
    (0, common_1.Get)('tenant/invoices'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "getTenantInvoices", null);
__decorate([
    (0, roles_decorator_1.Roles)(role_enum_1.Role.TENANT),
    (0, common_1.Get)('tenant/invoices/:id'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "getTenantInvoiceById", null);
__decorate([
    (0, common_1.Delete)('admin/invoices/:id'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], InvoiceController.prototype, "deleteInvoice", null);
exports.InvoiceController = InvoiceController = __decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [invoice_service_1.InvoiceService])
], InvoiceController);
//# sourceMappingURL=invoice.controller.js.map