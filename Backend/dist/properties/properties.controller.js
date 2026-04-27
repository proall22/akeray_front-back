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
exports.PropertiesController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const platform_express_2 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const path_1 = require("path");
const tenant_service_1 = require("../tenant/tenant.service");
const properties_service_1 = require("./properties.service");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../shared/decorators/roles.decorator");
const role_enum_1 = require("../shared/enums/role.enum");
const listing_type_enum_1 = require("../shared/enums/listing-type.enum");
const toBool = (val) => (typeof val === 'boolean' ? val : val === 'true');
let PropertiesController = class PropertiesController {
    service;
    tenantService;
    constructor(service, tenantService) {
        this.service = service;
        this.tenantService = tenantService;
    }
    async getAvailableProperties() {
        return this.service.getAvailablePropertiesForTenants();
    }
    async getAvailablePropertiesAdmin() {
        return this.service.getAvailablePropertiesForTenants();
    }
    async createProperty(files, body, req) {
        const userId = req.user.id;
        const userRole = req.user.role;
        try {
            const rawListingType = body.listingType;
            if (!Object.values(listing_type_enum_1.ListingType).includes(rawListingType)) {
                throw new common_1.HttpException('Invalid listingType value', common_1.HttpStatus.BAD_REQUEST);
            }
            const propertyImages = files
                .filter((f) => f.fieldname === 'images')
                .map((f) => `/uploads/properties/${f.filename}`);
            let units = [];
            if (body.units) {
                const parsedUnits = typeof body.units === 'string' ? JSON.parse(body.units) : body.units;
                units = parsedUnits.map((unit, index) => {
                    const unitImages = files
                        .filter((f) => f.fieldname === `units[${index}][images]`)
                        .map((f) => `/uploads/properties/${f.filename}`);
                    return {
                        ...unit,
                        images: unitImages,
                        bedrooms: Number(unit.bedrooms),
                        bathrooms: Number(unit.bathrooms),
                        monthlyRent: Number(unit.monthlyRent),
                        salePrice: unit.salePrice !== undefined ? Number(unit.salePrice) : undefined,
                        minLeaseTerm: unit.minLeaseTerm !== undefined ? Number(unit.minLeaseTerm) : undefined,
                        securityDeposit: unit.securityDeposit !== undefined ? Number(unit.securityDeposit) : 60000,
                        unitNumber: String(unit.unitNumber),
                        unitType: String(unit.unitType),
                        status: String(unit.status),
                        listingType: String(unit.listingType),
                        description: unit.description ? String(unit.description) : undefined,
                        size: unit.size ? Number(unit.size) : undefined,
                        availableFrom: unit.availableFrom ? String(unit.availableFrom) : undefined,
                    };
                });
            }
            const dto = {
                name: String(body.name),
                description: String(body.description),
                type: String(body.type),
                address: String(body.address),
                city: String(body.city),
                area: String(body.area),
                totalUnits: body.totalUnits ? parseInt(body.totalUnits, 10) : 0,
                pricePerUnit: body.pricePerUnit ? parseFloat(body.pricePerUnit) : 0,
                bedrooms: body.bedrooms ? parseInt(body.bedrooms, 10) : 1,
                bathrooms: body.bathrooms ? parseInt(body.bathrooms, 10) : 1,
                squareMeters: body.squareMeters ? Number(body.squareMeters) : undefined,
                googleMapLink: body.googleMapLink ? String(body.googleMapLink) : undefined,
                yearBuilt: body.yearBuilt ? parseInt(body.yearBuilt, 10) : undefined,
                featured: toBool(body.featured),
                status: String(body.status),
                payForFeatured: toBool(body.payForFeatured),
                featuredDuration: String(body.featuredDuration),
                amenities: Array.isArray(body.amenities)
                    ? body.amenities
                    : body.amenities
                        ? [body.amenities]
                        : [],
                images: propertyImages,
                listingType: rawListingType,
                minLeaseTerm: body.minLeaseTerm ? parseInt(body.minLeaseTerm, 10) : 6,
                units,
                monthlyRent: body.monthlyRent ? Number(body.monthlyRent) : undefined,
                salePrice: body.salePrice ? Number(body.salePrice) : undefined,
                securityDeposit: body.securityDeposit ? Number(body.securityDeposit) : 60000,
            };
            const ownerOrAdminId = userRole === role_enum_1.Role.ADMIN ? userId : userId;
            const property = await this.service.createProperty(ownerOrAdminId, dto, userRole);
            return { message: 'Property created successfully', property };
        }
        catch (error) {
            console.error('CreateProperty Error:', error);
            throw new common_1.HttpException(error.message || 'Invalid data format', common_1.HttpStatus.BAD_REQUEST);
        }
    }
    async getPropertiesByOwner(req) {
        const ownerId = req.user?.id;
        if (!ownerId) {
            throw new common_1.UnauthorizedException('Owner ID not found in token');
        }
        return this.service.getPropertiesByOwner(ownerId);
    }
    async getDashboardData(req) {
        const ownerId = req.user.id;
        return {
            totalProperties: await this.service.countPropertiesByOwner(ownerId),
            totalRevenue: await this.service.calculateTotalRevenue(ownerId),
            occupancyRate: await this.service.calculateOccupancyRate(ownerId),
            activeTenants: await this.service.countPaidActiveTenants(ownerId),
        };
    }
    async getPropertyById(id, req) {
        if (!req.user) {
            throw new common_1.HttpException('Unauthorized access: user not found in request', common_1.HttpStatus.UNAUTHORIZED);
        }
        const userId = req.user.id;
        const userRole = req.user.role;
        const property = await this.service.getPropertyById(id, userId, userRole);
        if (!property) {
            throw new common_1.HttpException('Property not found', common_1.HttpStatus.NOT_FOUND);
        }
        return property;
    }
    async findPropertyById(id, req) {
        if (!req.user) {
            throw new common_1.HttpException('Unauthorized access: user not found in request', common_1.HttpStatus.UNAUTHORIZED);
        }
        const property = await this.service.getPropertyById(id, req.user.id, req.user.role);
        if (!property) {
            throw new common_1.HttpException('Property not found', common_1.HttpStatus.NOT_FOUND);
        }
        return property;
    }
    async getPropertyByAdmin(id, req) {
        if (!req.user) {
            throw new common_1.HttpException('Unauthorized access: user not found in request', common_1.HttpStatus.UNAUTHORIZED);
        }
        const property = await this.service.getPropertyById(id, req.user.id, req.user.role);
        if (!property) {
            throw new common_1.HttpException('Property not found', common_1.HttpStatus.NOT_FOUND);
        }
        return property;
    }
    async updateProperty(id, files, body, req) {
        const userId = req.user.id;
        const userRole = req.user.role;
        const existingImages = body.existingImages
            ? JSON.parse(body.existingImages)
            : [];
        const imagesToRemove = body.imagesToRemove
            ? JSON.parse(body.imagesToRemove)
            : [];
        const filteredExistingImages = existingImages.filter((img) => !imagesToRemove.includes(img));
        const newImages = files.images?.map((file) => `/uploads/properties/${file.filename}`) || [];
        const allImages = [...filteredExistingImages, ...newImages];
        let amenities = [];
        if (typeof body.amenities === 'string') {
            try {
                amenities = JSON.parse(body.amenities);
            }
            catch {
                amenities = [body.amenities];
            }
        }
        else if (Array.isArray(body.amenities)) {
            amenities = body.amenities;
        }
        const dto = {
            ...body,
            totalUnits: parseInt(body.totalUnits, 10),
            pricePerUnit: parseFloat(body.pricePerUnit),
            bedrooms: parseInt(body.bedrooms, 10),
            bathrooms: parseInt(body.bathrooms, 10),
            squareMeters: body.squareMeters ? Number(body.squareMeters) : undefined,
            yearBuilt: body.yearBuilt ? parseInt(body.yearBuilt, 10) : undefined,
            featured: toBool(body.featured),
            payForFeatured: toBool(body.payForFeatured),
            amenities,
            images: allImages,
        };
        const updatedProperty = await this.service.updateProperty(id, userId, userRole, dto);
        return {
            message: 'Property updated successfully',
            property: updatedProperty,
        };
    }
    async deleteProperty(id, req) {
        await this.service.deleteProperty(id, req.user.id, req.user.role);
        return { message: 'Property deleted successfully' };
    }
    async deletePropertyAdmin(id, req) {
        await this.service.deleteProperty(id, req.user.id, req.user.role);
        return { message: 'Property deleted successfully' };
    }
    async getTenantsByProperty(propertyId) {
        return this.service.getTenantsByPropertyId(propertyId);
    }
    async getUnitsByProperty(id) {
        return this.service.getUnitsByPropertyId(id);
    }
    async getPropertiesByTenant(req) {
        const tenantId = req.user?.id;
        if (!tenantId) {
            throw new common_1.NotFoundException('Tenant ID not found in token');
        }
        return this.service.getPropertiesByTenant(tenantId);
    }
    async getPropertiesWithAvailableUnits() {
        return this.service.getPropertiesWithAvailableUnits();
    }
};
exports.PropertiesController = PropertiesController;
__decorate([
    (0, common_1.Get)('properties'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "getAvailableProperties", null);
__decorate([
    (0, common_1.Get)('admin/properties'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "getAvailablePropertiesAdmin", null);
__decorate([
    (0, common_1.Post)('properties'),
    (0, common_1.UseInterceptors)((0, platform_express_2.AnyFilesInterceptor)({
        storage: (0, multer_1.diskStorage)({
            destination: './uploads/properties',
            filename: (req, file, cb) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                cb(null, `${file.fieldname}-${uniqueSuffix}${(0, path_1.extname)(file.originalname)}`);
            },
        }),
    })),
    __param(0, (0, common_1.UploadedFiles)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Array, Object, Object]),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "createProperty", null);
__decorate([
    (0, common_1.Get)('owner/properties'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "getPropertiesByOwner", null);
__decorate([
    (0, common_1.Get)('owner/properties/stats'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "getDashboardData", null);
__decorate([
    (0, common_1.Get)('owner/properties/:id'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "getPropertyById", null);
__decorate([
    (0, common_1.Get)('tenant/properties/:id'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN, role_enum_1.Role.TENANT),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "findPropertyById", null);
__decorate([
    (0, common_1.Get)('admin/properties/:id'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "getPropertyByAdmin", null);
__decorate([
    (0, common_1.Put)('/properties/:id'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileFieldsInterceptor)([{ name: 'images', maxCount: 10 }], {
        storage: (0, multer_1.diskStorage)({
            destination: './uploads/properties',
            filename: (req, file, cb) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                cb(null, `${file.fieldname}-${uniqueSuffix}${(0, path_1.extname)(file.originalname)}`);
            },
        }),
    })),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.UploadedFiles)()),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "updateProperty", null);
__decorate([
    (0, common_1.Delete)('owner/properties/:id'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "deleteProperty", null);
__decorate([
    (0, common_1.Delete)('admin/properties/:id'),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.ADMIN),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "deletePropertyAdmin", null);
__decorate([
    (0, common_1.Get)('owner/properties/:id/tenants'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "getTenantsByProperty", null);
__decorate([
    (0, common_1.Get)('owner/properties/:id/units'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "getUnitsByProperty", null);
__decorate([
    (0, common_1.Get)('tenant/my-properties'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "getPropertiesByTenant", null);
__decorate([
    (0, common_1.Get)('available-units'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PropertiesController.prototype, "getPropertiesWithAvailableUnits", null);
exports.PropertiesController = PropertiesController = __decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(role_enum_1.Role.OWNER, role_enum_1.Role.ADMIN, role_enum_1.Role.TENANT),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [properties_service_1.OwnerPropertiesService,
        tenant_service_1.TenantService])
], PropertiesController);
//# sourceMappingURL=properties.controller.js.map