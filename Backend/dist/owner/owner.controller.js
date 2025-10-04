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
exports.OwnerController = void 0;
const common_1 = require("@nestjs/common");
const owner_service_1 = require("./owner.service");
const roles_decorator_1 = require("../shared/decorators/roles.decorator");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const role_enum_1 = require("../shared/enums/role.enum");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const path_1 = require("path");
const create_owner_dto_1 = require("./dto/create-owner.dto");
const UpdateOwnerDto_dto_1 = require("./dto/UpdateOwnerDto.dto");
const account_status_enum_1 = require("../iam/users/enums/account-status.enum");
const create_property_dto_1 = require("../properties/dto/create-property.dto");
const mail_service_1 = require("../auth/email/mail.service");
const fs_1 = require("fs");
let OwnerController = class OwnerController {
    ownerService;
    mailService;
    constructor(ownerService, mailService) {
        this.ownerService = ownerService;
        this.mailService = mailService;
    }
    service;
    async registerOwner(dto, file) {
        if (!dto.agreementsAccepted) {
            throw new common_1.BadRequestException('Agreements must be accepted');
        }
        const ownershipProofUrl = file ? file.filename : undefined;
        const created = await this.ownerService.createOwner({
            ...dto,
            ownershipProofUrl,
            verified: false,
        });
        return {
            message: 'Owner registered successfully',
            owner: created,
        };
    }
    async getPendingOwners() {
        return this.ownerService.findPendingOwners();
    }
    async getAllOwners() {
        return this.ownerService.findAll();
    }
    async verifyOwner(id) {
        const owner = await this.ownerService.findById(id);
        if (!owner)
            throw new common_1.NotFoundException('Owner not found');
        if (owner.status === account_status_enum_1.AccountStatus.APPROVED) {
            return { message: 'Owner already verified' };
        }
        owner.status = account_status_enum_1.AccountStatus.APPROVED;
        owner.verified = true;
        const updated = await this.ownerService.saveOwner(owner);
        try {
            await this.mailService.sendApprovalDecisionEmail(updated.email, 'OWNER', 'approved');
        }
        catch { }
        return {
            message: 'Owner verified successfully',
            ownerId: updated.id,
            status: updated.status,
        };
    }
    async createProperty(dto, req) {
        const userId = req.user.id;
        const userRole = req.user.role;
        const property = await this.service.createProperty(userId, dto, userRole);
        return { message: 'Property created successfully', property };
    }
    async rejectOwner(id) {
        const owner = await this.ownerService.findById(id);
        if (!owner)
            throw new common_1.NotFoundException('Owner not found');
        owner.status = account_status_enum_1.AccountStatus.REJECTED;
        owner.verified = false;
        const updated = await this.ownerService.saveOwner(owner);
        try {
            await this.mailService.sendApprovalDecisionEmail(updated.email, 'OWNER', 'rejected');
        }
        catch { }
        return { message: 'Owner rejected successfully', ownerId: updated.id, status: updated.status };
    }
    async deleteOwner(id) {
        const result = await this.ownerService.deleteOwner(id);
        if (!result.affected)
            throw new common_1.NotFoundException('Owner not found');
        return { message: 'Owner deleted successfully' };
    }
    async getOwnershipProof(filename, res) {
        const filePath = (0, path_1.join)(process.cwd(), 'uploads', 'ownership-proofs', filename);
        if (!(0, fs_1.existsSync)(filePath)) {
            throw new common_1.NotFoundException('File not found');
        }
        const ext = (0, path_1.extname)(filename).toLowerCase();
        const mime = ext === '.pdf' ? 'application/pdf' : ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'application/octet-stream';
        res.setHeader('Content-Type', mime);
        res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
        (0, fs_1.createReadStream)(filePath).pipe(res);
    }
    async getMaintenanceNotifications(req) {
        const ownerId = req.user?.id;
        if (!ownerId) {
            throw new common_1.UnauthorizedException('Owner ID not found in token');
        }
        return this.ownerService.getMaintenanceNotifications(ownerId);
    }
    getPropertyActivities(req) {
        const ownerId = req.user?.id;
        if (!ownerId) {
            throw new common_1.UnauthorizedException('Owner ID not found in token');
        }
        return this.ownerService.getRecentActivities(ownerId);
    }
    async getPropertyPerformance(req) {
        const ownerId = req.user?.id;
        if (!ownerId) {
            throw new common_1.UnauthorizedException('Owner ID not found in token');
        }
        return this.ownerService.getPropertyPerformance(ownerId);
    }
    async updateOwnerProfile(req, updateData) {
        const ownerId = req.user?.id;
        if (!ownerId)
            throw new common_1.UnauthorizedException('Owner ID not found in token');
        const owner = await this.ownerService.findById(ownerId);
        if (!owner)
            throw new common_1.NotFoundException('Owner not found');
        const updated = await this.ownerService.updateOwner(ownerId, updateData);
        return { message: 'Profile updated successfully', updated };
    }
    async uploadProfileImage(file, req) {
        if (!file)
            throw new common_1.BadRequestException('No file uploaded');
        const ownerId = req.user.id;
        const imagePath = `/uploads/owner-profile-images/${file.filename}`;
        const updatedOwner = await this.ownerService.updateOwner(ownerId, {
            profileImage: imagePath,
        });
        return {
            message: 'Profile image uploaded successfully',
            profileImageUrl: `http://localhost:5000${imagePath}`,
            owner: updatedOwner,
        };
    }
    async getOwnerProfile(req) {
        const ownerId = req.user?.id;
        if (!ownerId)
            throw new common_1.UnauthorizedException('Owner ID not found in token');
        const owner = await this.ownerService.findById(ownerId);
        if (!owner)
            throw new common_1.NotFoundException('Owner not found');
        return {
            ...owner,
            profileImage: owner.profileImage
                ? `http://localhost:5000${owner.profileImage}`
                : null,
        };
    }
    async getOwnerById(id) {
        return this.ownerService.findById(id);
    }
};
exports.OwnerController = OwnerController;
__decorate([
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_owner_dto_1.CreateOwnerDto, Object]),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "registerOwner", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    (0, common_1.Get)('admin/owners/pending'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "getPendingOwners", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    (0, common_1.Get)('admin/owners'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "getAllOwners", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    (0, common_1.Patch)('admin/owners/verify/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "verifyOwner", null);
__decorate([
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_property_dto_1.CreatePropertyDto, Object]),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "createProperty", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    (0, common_1.Patch)('admin/owners/reject/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "rejectOwner", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    (0, common_1.Delete)('admin/owners/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "deleteOwner", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    (0, common_1.Get)('admin/owners/proof/:filename'),
    __param(0, (0, common_1.Param)('filename')),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "getOwnershipProof", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER),
    (0, common_1.Get)('/owner/notifications/maintenance'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "getMaintenanceNotifications", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    (0, common_1.Get)('/owner/activities'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OwnerController.prototype, "getPropertyActivities", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    (0, common_1.Get)('/owner/property-performance'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "getPropertyPerformance", null);
__decorate([
    (0, common_1.Patch)('owners/profile'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UpdateOwnerDto_dto_1.UpdateOwnerDto]),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "updateOwnerProfile", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Post)('owners/upload-profile-image'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('profileImage', {
        storage: (0, multer_1.diskStorage)({
            destination: './uploads/owner-profile-images',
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
], OwnerController.prototype, "uploadProfileImage", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN, role_enum_1.Role.OWNER, role_enum_1.Role.TENANT),
    (0, common_1.Get)('owners/profile'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "getOwnerProfile", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN, role_enum_1.Role.OWNER, role_enum_1.Role.TENANT),
    (0, common_1.Get)('owners/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], OwnerController.prototype, "getOwnerById", null);
exports.OwnerController = OwnerController = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [owner_service_1.OwnerService,
        mail_service_1.MailService])
], OwnerController);
//# sourceMappingURL=owner.controller.js.map