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
exports.TenantController = void 0;
const common_1 = require("@nestjs/common");
const tenant_service_1 = require("./tenant.service");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const path_1 = require("path");
const mail_service_1 = require("../auth/email/mail.service");
const roles_decorator_1 = require("../shared/decorators/roles.decorator");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const role_enum_1 = require("../shared/enums/role.enum");
const create_tenant_dto_1 = require("./dto/create-tenant.dto");
const account_status_enum_1 = require("../iam/users/enums/account-status.enum");
let TenantController = class TenantController {
    tenantService;
    mailService;
    constructor(tenantService, mailService) {
        this.tenantService = tenantService;
        this.mailService = mailService;
    }
    async getAllTenants() {
        return this.tenantService.findAll();
    }
    async getTenantById(id) {
        const tenant = await this.tenantService.findById(id);
        if (!tenant)
            throw new common_1.NotFoundException('Tenant not found');
        return tenant;
    }
    async updateTenant(id, updateData) {
        const updated = await this.tenantService.updateTenant(id, updateData);
        return { message: 'Tenant updated successfully', updated };
    }
    async approveTenant(id) {
        const updated = await this.tenantService.updateTenant(id, {
            status: account_status_enum_1.AccountStatus.APPROVED,
            verified: true,
        });
        try {
            await this.mailService.sendApprovalDecisionEmail(updated.email, 'TENANT', 'approved');
        }
        catch { }
        return { message: 'Tenant approved successfully', updated };
    }
    async rejectTenant(id, body) {
        const updated = await this.tenantService.updateTenant(id, {
            status: account_status_enum_1.AccountStatus.REJECTED,
            verified: false,
            rejectionReason: body?.reason || null,
        });
        try {
            await this.mailService.sendApprovalDecisionEmail(updated.email, 'TENANT', 'rejected');
        }
        catch { }
        return { message: 'Tenant rejected successfully', updated };
    }
    async deleteTenant(id) {
        return this.tenantService.deleteTenant(id);
    }
    async registerTenant(dto) {
        await this.tenantService.createTenant(dto);
        return { message: 'OTP sent to your email' };
    }
    async verifyOtp(body) {
        const verified = await this.tenantService.verifyOtp(body.email, body.otp);
        if (!verified)
            throw new common_1.BadRequestException('Invalid or expired OTP');
        return { message: 'Tenant verified successfully' };
    }
    async resendOtp(body) {
        if (!body || !body.email) {
            throw new common_1.BadRequestException('Email must be required');
        }
        await this.tenantService.resendOtp(body.email);
        return { message: 'OTP resent to your email' };
    }
    async uploadProfileImage(file, req) {
        if (!file) {
            throw new common_1.BadRequestException('No file uploaded');
        }
        const tenantId = req.user.id;
        const imagePath = `/uploads/tenant-profile-images/${file.filename}`;
        const updatedTenant = await this.tenantService.updateTenant(tenantId, {
            profileImage: imagePath,
        });
        return { profileImageUrl: imagePath };
    }
    async getProfile(req) {
        const tenantId = req.user.id;
        const profile = await this.tenantService.findById(tenantId);
        if (!profile)
            throw new common_1.NotFoundException('Tenant profile not found');
        return {
            id: profile.id,
            firstname: profile.firstname,
            lastname: profile.lastname,
            email: profile.email,
            phone: profile.phone,
            idNumber: profile.idNumber,
            occupation: profile.occupation,
            city: profile.city,
            emergencyContactName: profile.emergencyContactName,
            emergencyContactPhone: profile.emergencyContactPhone,
            emergencyContactRelation: profile.emergencyContactRelation,
            bio: profile.bio,
            role: profile.role,
            profileImage: profile.profileImage
                ? `http://localhost:5000${profile.profileImage}`
                : null,
            verified: profile.verified,
            leaseStart: profile.leaseStart,
            leaseEnd: profile.leaseEnd,
            unit: profile.unit,
            status: profile.status,
            rejectionReason: profile.rejectionReason,
            monthlyRent: profile.monthlyRent,
            deposit: profile.deposit,
            createdAt: profile.createdAt,
            updatedAt: profile.updatedAt,
        };
    }
    async getTenantPayments(req) {
        const tenantId = req.user.id;
        return this.tenantService.getPaymentsByTenantId(tenantId);
    }
    async getMaintenanceRequests(req) {
        const tenantId = req.user.id;
        return this.tenantService.getMaintenanceByTenantId(tenantId);
    }
    async getAmenities(req) {
        const tenantId = req.user.id;
        return this.tenantService.getAmenitiesByTenantId(tenantId);
    }
    async getLandlordInfo(req) {
        const tenantId = req.user.id;
        const landlord = await this.tenantService.getLandlordByTenantId(tenantId);
        if (!landlord)
            throw new common_1.NotFoundException('Landlord info not found');
        return landlord;
    }
    async getRentalInfo(req) {
        const tenantId = req.user?.id;
        if (!tenantId) {
            throw new common_1.BadRequestException('Invalid tenant ID from token');
        }
        return this.tenantService.getRentalInfo(tenantId);
    }
    async updateProfile(req, updateData) {
        const tenantId = req.user.id;
        return this.tenantService.updateTenant(tenantId, updateData);
    }
    async markNotificationsAsRead(req, body) {
        const tenantId = req.user.id;
        if (!body.notificationIds || !Array.isArray(body.notificationIds)) {
            throw new common_1.BadRequestException('notificationIds must be an array');
        }
        const notificationIds = body.notificationIds
            .map(id => Number(id))
            .filter(id => !isNaN(id));
        if (notificationIds.length === 0) {
            throw new common_1.BadRequestException('No valid notification IDs provided');
        }
        await this.tenantService.markNotificationsAsRead(tenantId, notificationIds);
        return { message: 'Notifications marked as read' };
    }
};
exports.TenantController = TenantController;
__decorate([
    (0, common_1.Get)('admin/tenant'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "getAllTenants", null);
__decorate([
    (0, common_1.Get)('admin/tenant/:id'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "getTenantById", null);
__decorate([
    (0, common_1.Patch)('admin/tenant/:id'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "updateTenant", null);
__decorate([
    (0, common_1.Patch)('admin/tenant/approve/:id'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "approveTenant", null);
__decorate([
    (0, common_1.Patch)('admin/tenant/reject/:id'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "rejectTenant", null);
__decorate([
    (0, common_1.Delete)('admin/tenant/:id'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "deleteTenant", null);
__decorate([
    (0, common_1.Post)('tenant/signup'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_tenant_dto_1.SignupDto]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "registerTenant", null);
__decorate([
    (0, common_1.Post)('tenant/verify-otp'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "verifyOtp", null);
__decorate([
    (0, common_1.Post)('tenant/resend-otp'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "resendOtp", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Post)('upload-profile-image'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('profileImage', {
        storage: (0, multer_1.diskStorage)({
            destination: './uploads/tenant-profile-images',
            filename: (req, file, cb) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                const ext = (0, path_1.extname)(file.originalname);
                cb(null, `profileImage-${uniqueSuffix}${ext}`);
            },
        }),
        fileFilter: (req, file, cb) => {
            if (!file.mimetype.startsWith('image/')) {
                return cb(new common_1.BadRequestException('Only image files are allowed'), false);
            }
            cb(null, true);
        },
        limits: { fileSize: 5 * 1024 * 1024 },
    })),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "uploadProfileImage", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)('tenant/me'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "getProfile", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)('tenant/payments'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "getTenantPayments", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)('tenant/maintenance'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "getMaintenanceRequests", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)('tenant/amenities'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "getAmenities", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)('tenant/landlord'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "getLandlordInfo", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Get)('tenant/rental-info'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "getRentalInfo", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Patch)('tenant/me'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "updateProfile", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Patch)('tenant/notifications/mark-read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], TenantController.prototype, "markNotificationsAsRead", null);
exports.TenantController = TenantController = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [tenant_service_1.TenantService,
        mail_service_1.MailService])
], TenantController);
//# sourceMappingURL=tenant.controller.js.map