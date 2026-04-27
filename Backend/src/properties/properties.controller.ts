import {
  Controller,
  Post,
  Get,
  Delete,
  Put,
  Param,
  Body,
  UseGuards,
  Req,
  HttpStatus,
  HttpException,
  UseInterceptors,
  UploadedFiles,
  ParseIntPipe,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { Request } from 'express';

import { Tenant } from '../tenant/entities/tenant.entity';
import { TenantService } from '../tenant/tenant.service';
import { OwnerPropertiesService } from './properties.service';

import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { Role } from 'src/shared/enums/role.enum';
import { Unit } from '../units/entities/unit.entity';
import { ListingType } from '../shared/enums/listing-type.enum';
import { CreateUnitDto } from '../units/dto/create-unit.dto';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

const toBool = (val: any) => (typeof val === 'boolean' ? val : val === 'true');

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.ADMIN, Role.TENANT)
@Controller()
export class PropertiesController {
  constructor(
    private readonly service: OwnerPropertiesService,
    private readonly tenantService: TenantService,
  ) {}

  @Get('properties')
  async getAvailableProperties() {
    return this.service.getAvailablePropertiesForTenants();
  }

  @Get('admin/properties')
  async getAvailablePropertiesAdmin() {
    return this.service.getAvailablePropertiesForTenants();
  }

@Post('properties')
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: './uploads/properties',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `${file.fieldname}-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async createProperty(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: any,
    @Req() req: Request & { user: any },
  ) {
    const userId = req.user.id;
    const userRole = req.user.role as Role;

    try {
      const rawListingType = body.listingType;
      if (!Object.values(ListingType).includes(rawListingType)) {
        throw new HttpException('Invalid listingType value', HttpStatus.BAD_REQUEST);
      }
      const propertyImages = files
        .filter((f) => f.fieldname === 'images')
        .map((f) => `/uploads/properties/${f.filename}`);
      let units: CreateUnitDto[] = [];

      if (body.units) {
        const parsedUnits = typeof body.units === 'string' ? JSON.parse(body.units) : body.units;
        units = (parsedUnits as any[]).map((unit, index) => {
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
            securityDeposit:
              unit.securityDeposit !== undefined ? Number(unit.securityDeposit) : 60000,
            unitNumber: String(unit.unitNumber),
            unitType: String(unit.unitType),
            status: String(unit.status),
            listingType: String(unit.listingType),
            description: unit.description ? String(unit.description) : undefined,
            size: unit.size ? Number(unit.size) : undefined,
            availableFrom: unit.availableFrom ? String(unit.availableFrom) : undefined,
          } as CreateUnitDto;
        });
      }

      const dto: CreatePropertyDto = {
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
        listingType: rawListingType as ListingType,
        minLeaseTerm: body.minLeaseTerm ? parseInt(body.minLeaseTerm, 10) : 6,
        units,
        monthlyRent: body.monthlyRent ? Number(body.monthlyRent) : undefined,
        salePrice: body.salePrice ? Number(body.salePrice) : undefined,
        securityDeposit: body.securityDeposit ? Number(body.securityDeposit) : 60000,
      };

      const ownerOrAdminId = userRole === Role.ADMIN ? userId : userId; 
      const property = await this.service.createProperty(ownerOrAdminId, dto, userRole);

      return { message: 'Property created successfully', property };
    } catch (error) {
      console.error('CreateProperty Error:', error);
      throw new HttpException(error.message || 'Invalid data format', HttpStatus.BAD_REQUEST);
    }
  }

  @Get('owner/properties')
  @Roles(Role.OWNER, Role.ADMIN)
  async getPropertiesByOwner(@Req() req: Request & { user: any }) {
    const ownerId = req.user?.id;
    if (!ownerId) {
      throw new UnauthorizedException('Owner ID not found in token');
    }
    return this.service.getPropertiesByOwner(ownerId);
  }

  @Get('owner/properties/stats')
  @Roles(Role.OWNER, Role.ADMIN)
  async getDashboardData(@Req() req: Request & { user: any }) {
    const ownerId = req.user.id;

    return {
      totalProperties: await this.service.countPropertiesByOwner(ownerId),
      totalRevenue: await this.service.calculateTotalRevenue(ownerId),
      occupancyRate: await this.service.calculateOccupancyRate(ownerId),
      activeTenants: await this.service.countPaidActiveTenants(ownerId),
    };
  }

  @Get('owner/properties/:id')
  @Roles(Role.OWNER, Role.ADMIN)
  async getPropertyById(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request & { user?: any },
  ) {
    if (!req.user) {
      throw new HttpException(
        'Unauthorized access: user not found in request',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const userId = req.user.id;
    const userRole = req.user.role;

    const property = await this.service.getPropertyById(id, userId, userRole);
    if (!property) {
      throw new HttpException('Property not found', HttpStatus.NOT_FOUND);
    }

    return property;
  }

  @Get('tenant/properties/:id')
  @Roles(Role.OWNER, Role.ADMIN, Role.TENANT)
  async findPropertyById(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request & { user?: any },
  ) {
    if (!req.user) {
      throw new HttpException(
        'Unauthorized access: user not found in request',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const property = await this.service.getPropertyById(
      id,
      req.user.id,
      req.user.role,
    );
    if (!property) {
      throw new HttpException('Property not found', HttpStatus.NOT_FOUND);
    }

    return property;
  }

  @Get('admin/properties/:id')
  @Roles(Role.ADMIN)
  async getPropertyByAdmin(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request & { user?: any },
  ) {
    if (!req.user) {
      throw new HttpException(
        'Unauthorized access: user not found in request',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const property = await this.service.getPropertyById(
      id,
      req.user.id,
      req.user.role,
    );
    if (!property) {
      throw new HttpException('Property not found', HttpStatus.NOT_FOUND);
    }

    return property;
  }

  @Put('/properties/:id')
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'images', maxCount: 10 }], {
      storage: diskStorage({
        destination: './uploads/properties',
        filename: (req, file, cb) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(
            null,
            `${file.fieldname}-${uniqueSuffix}${extname(file.originalname)}`,
          );
        },
      }),
    }),
  )
  @Roles(Role.OWNER, Role.ADMIN)
  async updateProperty(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFiles() files: { images?: Express.Multer.File[] },
    @Body() body: any,
    @Req() req: Request & { user: any },
  ) {
    const userId = req.user.id;
    const userRole = req.user.role as Role;

    const existingImages: string[] = body.existingImages
      ? JSON.parse(body.existingImages)
      : [];

    const imagesToRemove: string[] = body.imagesToRemove
      ? JSON.parse(body.imagesToRemove)
      : [];

    const filteredExistingImages = existingImages.filter(
      (img) => !imagesToRemove.includes(img),
    );

    const newImages =
      files.images?.map(
        (file) => `/uploads/properties/${file.filename}`,
      ) || [];

    const allImages = [...filteredExistingImages, ...newImages];

    let amenities: string[] = [];
    if (typeof body.amenities === 'string') {
      try {
        amenities = JSON.parse(body.amenities);
      } catch {
        amenities = [body.amenities];
      }
    } else if (Array.isArray(body.amenities)) {
      amenities = body.amenities;
    }

    const dto: UpdatePropertyDto = {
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

    const updatedProperty = await this.service.updateProperty(
      id,
      userId,
      userRole,
      dto,
    );

    return {
      message: 'Property updated successfully',
      property: updatedProperty,
    };
  }

  @Delete('owner/properties/:id')
  @Roles(Role.OWNER, Role.ADMIN)
  async deleteProperty(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request & { user: any },
  ) {
    await this.service.deleteProperty(id, req.user.id, req.user.role);
    return { message: 'Property deleted successfully' };
  }

  @Delete('admin/properties/:id')
  @Roles(Role.ADMIN)
  async deletePropertyAdmin(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request & { user: any },
  ) {
    await this.service.deleteProperty(id, req.user.id, req.user.role);
    return { message: 'Property deleted successfully' };
  }

  @Get('owner/properties/:id/tenants')
  async getTenantsByProperty(
    @Param('id', ParseIntPipe) propertyId: number,
  ): Promise<Tenant[]> {
    return this.service.getTenantsByPropertyId(propertyId);
  }

  @Get('owner/properties/:id/units')
  async getUnitsByProperty(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<Unit[]> {
    return this.service.getUnitsByPropertyId(id);
  }

@Get('tenant/my-properties')
async getPropertiesByTenant(@Req() req: Request & { user: any }) {
  const tenantId = req.user?.id;
  if (!tenantId) {
    throw new NotFoundException('Tenant ID not found in token');
  }
  return this.service.getPropertiesByTenant(tenantId);
}



  @Get('available-units')
  async getPropertiesWithAvailableUnits() {
    return this.service.getPropertiesWithAvailableUnits();
  }
}
   



