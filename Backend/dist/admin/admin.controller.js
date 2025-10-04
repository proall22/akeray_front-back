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
exports.AdminController = void 0;
const common_1 = require("@nestjs/common");
const bcrypt = require("bcrypt");
const admin_services_1 = require("./admin.services");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../shared/decorators/roles.decorator");
const role_enum_1 = require("../shared/enums/role.enum");
const config_1 = require("@nestjs/config");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const path_1 = require("path");
let AdminController = class AdminController {
    adminService;
    configService;
    constructor(adminService, configService) {
        this.adminService = adminService;
        this.configService = configService;
    }
    async getProfile(req) {
        const user = req.user;
        if (!user?.id)
            throw new common_1.UnauthorizedException();
        return this.adminService.getProfile(user.id);
    }
    async uploadProfileImage(file, req) {
        const user = req.user;
        if (!user?.id)
            throw new common_1.UnauthorizedException();
        const filePath = `/uploads/admins/${file.filename}`;
        await this.adminService.updateProfileImage(user.id, filePath);
        return { profileImageUrl: filePath };
    }
    async getPropertyPerformanceAdmin(req, startDateStr, endDateStr, ownerIdStr) {
        const adminId = req.user?.id;
        if (!adminId)
            throw new common_1.UnauthorizedException('Admin ID not found in token');
        const startDate = startDateStr ? new Date(startDateStr) : undefined;
        const endDate = endDateStr ? new Date(endDateStr) : undefined;
        const ownerId = ownerIdStr ? parseInt(ownerIdStr, 10) : undefined;
        return this.adminService.getPropertyPerformance(startDate, endDate, ownerId);
    }
    getAdminActivities(req) {
        const ownerId = req.user?.id;
        if (!ownerId) {
            throw new common_1.UnauthorizedException('Owner ID not found in token');
        }
        return this.adminService.getRecentActivities(ownerId);
    }
    async shutdown(secret) {
        if (!secret) {
            throw new common_1.UnauthorizedException('Secret is required');
        }
        const shutdownHash = this.configService.get('SD');
        if (!shutdownHash) {
            throw new common_1.UnauthorizedException('Shutdown secret not configured');
        }
        const match = await bcrypt.compare(secret, shutdownHash);
        if (!match) {
            throw new common_1.UnauthorizedException('Invalid shutdown secret');
        }
        console.log('server is down in a second');
        setTimeout(() => {
            process.exit(0);
        }, 1000);
        return 'Shutdown initiated. Server will go down shortly.';
    }
    async getDashboardRecentActivities(req, limitStr) {
        const ownerId = req.user?.id;
        if (!ownerId) {
            throw new common_1.UnauthorizedException('Owner ID not found in token');
        }
        const limit = limitStr ? parseInt(limitStr, 10) : 10;
        return this.adminService.getRecentActivities(ownerId, limit);
    }
    async getOccupancyOverview(req) {
        const ownerId = req.user?.id;
        if (!ownerId) {
            throw new common_1.UnauthorizedException('Owner ID not found in token');
        }
        return this.adminService.getOccupancyOverview(ownerId);
    }
    async updateProfile(req, body) {
        const user = req.user;
        if (!user?.id)
            throw new common_1.UnauthorizedException();
        return this.adminService.updateProfile(user.id, body);
    }
    getAllPropertyActivities(req) {
        return this.adminService.getAllRecentActivities();
    }
};
exports.AdminController = AdminController;
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)('me'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "getProfile", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Post)('upload-profile-image'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('profileImage', {
        storage: (0, multer_1.diskStorage)({
            destination: './uploads/admins',
            filename: (req, file, cb) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                const ext = (0, path_1.extname)(file.originalname);
                cb(null, `admin-${uniqueSuffix}${ext}`);
            },
        }),
        limits: { fileSize: 5 * 1024 * 1024 },
        fileFilter: (req, file, cb) => {
            if (!file.mimetype.startsWith('image/')) {
                cb(new Error('Only image files are allowed'), false);
            }
            else {
                cb(null, true);
            }
        },
    })),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "uploadProfileImage", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)('property-performance'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('startDate')),
    __param(2, (0, common_1.Query)('endDate')),
    __param(3, (0, common_1.Query)('ownerId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "getPropertyPerformanceAdmin", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    (0, common_1.Get)('activities'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getAdminActivities", null);
__decorate([
    (0, common_1.Post)('/sd'),
    __param(0, (0, common_1.Body)('secret')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "shutdown", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    (0, common_1.Get)('dashboard/recent-activities'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "getDashboardRecentActivities", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    (0, common_1.Get)('dashboard/occupancy-overview'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "getOccupancyOverview", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Patch)('profile'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "updateProfile", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    (0, common_1.Get)('/admin/activities'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getAllPropertyActivities", null);
exports.AdminController = AdminController = __decorate([
    (0, common_1.Controller)('admin'),
    __metadata("design:paramtypes", [admin_services_1.AdminService,
        config_1.ConfigService])
], AdminController);
//# sourceMappingURL=admin.controller.js.map