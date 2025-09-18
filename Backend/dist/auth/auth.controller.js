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
exports.AuthController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const auth_service_1 = require("./auth.service");
const admin_services_1 = require("../admin/admin.services");
const owner_service_1 = require("../owner/owner.service");
const tenant_service_1 = require("../tenant/tenant.service");
const mail_service_1 = require("./email/mail.service");
const create_owner_dto_1 = require("../owner/dto/create-owner.dto");
const multer_1 = require("multer");
const path_1 = require("path");
const jwt_auth_guard_1 = require("./guards/jwt-auth.guard");
const account_status_enum_1 = require("../iam/users/enums/account-status.enum");
let AuthController = class AuthController {
    authService;
    adminService;
    ownerService;
    tenantService;
    mailService;
    constructor(authService, adminService, ownerService, tenantService, mailService) {
        this.authService = authService;
        this.adminService = adminService;
        this.ownerService = ownerService;
        this.tenantService = tenantService;
        this.mailService = mailService;
    }
    async getProfile(req) {
        const user = req.user;
        if (!user || !user.email || !user.role) {
            throw new common_1.ForbiddenException('Invalid token or missing user information');
        }
        const getFullUrl = (imagePath) => {
            if (!imagePath)
                return null;
            return imagePath.startsWith('http') ? imagePath : `http://localhost:5000${imagePath}`;
        };
        switch (user.role) {
            case 'admin': {
                const admin = await this.adminService.findByEmail(user.email);
                if (!admin)
                    throw new common_1.ForbiddenException('Admin not found');
                return {
                    email: admin.email,
                    role: 'admin',
                    firstname: admin.firstname || '',
                    lastname: admin.lastname || '',
                    id: admin.id,
                    profileImage: getFullUrl(admin.profileImage),
                };
            }
            case 'owner': {
                const owner = await this.ownerService.findByEmail(user.email);
                if (!owner)
                    throw new common_1.ForbiddenException('Owner not found');
                return {
                    email: owner.email,
                    role: 'owner',
                    firstname: owner.firstname || '',
                    lastname: owner.lastname || '',
                    id: owner.id,
                    profileImage: getFullUrl(owner.profileImage),
                };
            }
            case 'tenant': {
                const tenant = await this.tenantService.findByEmail(user.email);
                if (!tenant)
                    throw new common_1.ForbiddenException('Tenant not found');
                return {
                    email: tenant.email,
                    role: 'tenant',
                    firstname: tenant.firstname || '',
                    lastname: tenant.lastname || '',
                    id: tenant.id,
                    profileImage: getFullUrl(tenant.profileImage),
                };
            }
            default:
                throw new common_1.ForbiddenException('Unknown user role');
        }
    }
    async signupAdmin(dto) {
        const email = dto.email.trim().toLowerCase();
        const existing = await this.adminService.findByEmail(email);
        if (existing)
            throw new common_1.ForbiddenException('Email already registered');
        const user = await this.adminService.createAdmin(email, dto.password);
        const tokens = await this.authService.getTokens(user.id, user.email, 'admin');
        await this.adminService.updateRefreshToken(user.id, tokens.refreshToken);
        return { message: 'Admin created successfully', ...tokens, role: 'admin' };
    }
    async registerOwner(dto, file) {
        if (!dto.agreementsAccepted) {
            throw new common_1.BadRequestException('Agreements must be accepted');
        }
        const email = dto.email.trim().toLowerCase();
        const existing = await this.ownerService.findByEmail(email);
        let reapply = false;
        let prevReason = existing ? existing.rejectionReason || null : null;
        if (existing) {
            if (existing.status && existing.status.toString().toLowerCase() === account_status_enum_1.AccountStatus.REJECTED) {
                const updateData = {
                    firstname: dto.firstname,
                    lastname: dto.lastname,
                    idNumber: dto.idNumber,
                    phone: dto.phone,
                    location: dto.location,
                    googleMapLink: dto.googleMapLink,
                    agreementsAccepted: dto.agreementsAccepted,
                    status: account_status_enum_1.AccountStatus.PENDING,
                    verified: false,
                };
                if (file) {
                    updateData.ownershipProofUrl = file.filename;
                }
                await this.ownerService.updateOwner(existing.id, updateData);
                reapply = true;
            }
            else {
                throw new common_1.ForbiddenException('Email already registered');
            }
        }
        else {
            const ownershipProofUrl = file ? file.filename : undefined;
            await this.ownerService.createOwner({
                ...dto,
                email,
                ownershipProofUrl,
                verified: false,
            });
        }
        try {
            if (reapply) {
                await this.mailService.sendReapplyPendingEmail(email, 'OWNER', prevReason || undefined);
            }
            else {
                await this.mailService.sendApprovalPendingEmail(email, 'OWNER');
            }
        }
        catch (e) {
        }
        return {
            message: 'Owner registered. Please check your email and wait for admin approval.',
        };
    }
    async signupTenant(dto) {
        const email = dto.email.trim().toLowerCase();
        const existing = await this.tenantService.findByEmail(email);
        let reapply = false;
        let prevReason = existing ? existing.rejectionReason || null : null;
        if (existing) {
            if (existing.status && existing.status.toString().toLowerCase() === account_status_enum_1.AccountStatus.REJECTED) {
                await this.tenantService.updateTenant(existing.id, {
                    firstname: dto.firstname || '',
                    lastname: dto.lastname || '',
                    idNumber: dto.idNumber || '',
                    phone: dto.phone || '',
                    occupation: dto.occupation || '',
                    status: account_status_enum_1.AccountStatus.PENDING,
                    verified: false,
                });
                reapply = true;
            }
            else {
                throw new common_1.ForbiddenException('Email already registered');
            }
        }
        else {
            await this.tenantService.createTenant({
                email,
                password: dto.password,
                firstname: dto.firstname || '',
                lastname: dto.lastname || '',
                idNumber: dto.idNumber || '',
                phone: dto.phone || '',
                occupation: dto.occupation || '',
                role: 'tenant',
                verified: false,
            });
        }
        try {
            if (reapply) {
                await this.mailService.sendReapplyPendingEmail(email, 'TENANT', prevReason || undefined);
            }
            else {
                await this.mailService.sendApprovalPendingEmail(email, 'TENANT');
            }
        }
        catch (e) {
        }
        return { message: 'Tenant registered. Please check your email and wait for admin approval.' };
    }
    async loginAdmin(dto) {
        const email = dto.email.trim().toLowerCase();
        return this.authService.loginAdmin(email, dto.password);
    }
    async loginOwner(dto) {
        const email = dto.email.trim().toLowerCase();
        return this.authService.loginOwner(email, dto.password);
    }
    async checkAvailability(req) {
        const role = String(req.query.role || '').toLowerCase();
        const email = String(req.query.email || '').trim().toLowerCase();
        if (!email)
            throw new common_1.BadRequestException('Email is required');
        if (role !== 'owner' && role !== 'tenant') {
            throw new common_1.BadRequestException('Invalid role');
        }
        if (role === 'owner') {
            const owner = await this.ownerService.findByEmail(email);
            if (!owner)
                return { available: true };
            return {
                available: false,
                status: owner.status || null,
                reason: owner.rejectionReason || null,
                profile: {
                    firstname: owner.firstname || '',
                    lastname: owner.lastname || '',
                    idNumber: owner.idNumber || '',
                    phone: owner.phone || '',
                    location: owner.location || '',
                    googleMapLink: owner.googleMapLink || '',
                },
            };
        }
        else {
            const tenant = await this.tenantService.findByEmail(email);
            if (!tenant)
                return { available: true };
            return {
                available: false,
                status: tenant.status || null,
                reason: tenant.rejectionReason || null,
                profile: {
                    firstname: tenant.firstname || '',
                    lastname: tenant.lastname || '',
                    idNumber: tenant.idNumber || '',
                    phone: tenant.phone || '',
                    occupation: tenant.occupation || '',
                },
            };
        }
    }
    async loginTenant(dto) {
        const email = dto.email.trim().toLowerCase();
        return this.authService.loginTenant(email, dto.password);
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)('me'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "getProfile", null);
__decorate([
    (0, common_1.Post)('admin/signup'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "signupAdmin", null);
__decorate([
    (0, common_1.Post)('owner/signup'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('ownershipProof', {
        storage: (0, multer_1.diskStorage)({
            destination: './uploads/ownership-proofs',
            filename: (req, file, cb) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                const ext = (0, path_1.extname)(file.originalname);
                cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
            },
        }),
        limits: { fileSize: 10 * 1024 * 1024 },
        fileFilter: (req, file, cb) => {
            const allowed = ['image/jpeg', 'image/png', 'application/pdf'];
            if (!allowed.includes(file.mimetype)) {
                return cb(new common_1.BadRequestException('Only PDF, JPG, or PNG files are allowed'), false);
            }
            cb(null, true);
        },
    })),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_owner_dto_1.CreateOwnerDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "registerOwner", null);
__decorate([
    (0, common_1.Post)('tenant/signup'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "signupTenant", null);
__decorate([
    (0, common_1.Post)('admin/login'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "loginAdmin", null);
__decorate([
    (0, common_1.Post)('owner/login'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "loginOwner", null);
__decorate([
    (0, common_1.Get)('check-availability'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "checkAvailability", null);
__decorate([
    (0, common_1.Post)('tenant/login'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "loginTenant", null);
exports.AuthController = AuthController = __decorate([
    (0, common_1.Controller)('auth'),
    __metadata("design:paramtypes", [auth_service_1.AuthService,
        admin_services_1.AdminService,
        owner_service_1.OwnerService,
        tenant_service_1.TenantService,
        mail_service_1.MailService])
], AuthController);
//# sourceMappingURL=auth.controller.js.map