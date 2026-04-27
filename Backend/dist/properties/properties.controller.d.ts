import { Request } from 'express';
import { Tenant } from '../tenant/entities/tenant.entity';
import { TenantService } from '../tenant/tenant.service';
import { OwnerPropertiesService } from './properties.service';
import { Role } from 'src/shared/enums/role.enum';
import { Unit } from '../units/entities/unit.entity';
import { ListingType } from '../shared/enums/listing-type.enum';
export declare class PropertiesController {
    private readonly service;
    private readonly tenantService;
    constructor(service: OwnerPropertiesService, tenantService: TenantService);
    getAvailableProperties(): Promise<import("./entities/property.entity").Property[]>;
    getAvailablePropertiesAdmin(): Promise<import("./entities/property.entity").Property[]>;
    createProperty(files: Express.Multer.File[], body: any, req: Request & {
        user: any;
    }): Promise<{
        message: string;
        property: import("./entities/property.entity").Property;
    }>;
    getPropertiesByOwner(req: Request & {
        user: any;
    }): Promise<import("./entities/property.entity").Property[]>;
    getDashboardData(req: Request & {
        user: any;
    }): Promise<{
        totalProperties: number;
        totalRevenue: number;
        occupancyRate: number;
        activeTenants: number;
    }>;
    getPropertyById(id: number, req: Request & {
        user?: any;
    }): Promise<import("./entities/property.entity").Property>;
    findPropertyById(id: number, req: Request & {
        user?: any;
    }): Promise<import("./entities/property.entity").Property>;
    getPropertyByAdmin(id: number, req: Request & {
        user?: any;
    }): Promise<import("./entities/property.entity").Property>;
    updateProperty(id: number, files: {
        images?: Express.Multer.File[];
    }, body: any, req: Request & {
        user: any;
    }): Promise<{
        message: string;
        property: import("./entities/property.entity").Property;
    }>;
    deleteProperty(id: number, req: Request & {
        user: any;
    }): Promise<{
        message: string;
    }>;
    deletePropertyAdmin(id: number, req: Request & {
        user: any;
    }): Promise<{
        message: string;
    }>;
    getTenantsByProperty(propertyId: number): Promise<Tenant[]>;
    getUnitsByProperty(id: number): Promise<Unit[]>;
    getPropertiesByTenant(req: Request & {
        user: any;
    }): Promise<import("./entities/property.entity").Property[]>;
    getPropertiesWithAvailableUnits(): Promise<{
        availableUnits: number;
        id: number;
        name: string;
        description: string;
        type: string;
        listingType: ListingType;
        address: string;
        yearBuilt?: number;
        minLeaseTerm: number;
        monthlyRent?: number;
        salePrice?: number;
        city: string;
        area: string;
        googleMapLink: string;
        totalUnits: number;
        pricePerUnit: number;
        deposit: number;
        bedrooms: number;
        bathrooms: number;
        squareMeters: number;
        amenities: string[];
        images: string[];
        featured: boolean;
        status: string;
        payForFeatured: boolean;
        featuredDuration: string;
        role: Role;
        createdByAdminId: number;
        ownerId?: number;
        admins: import("../admin/entities/admin.entity").Admin;
        deletedAt?: Date;
        owner: import("../owner/entities/owner.entity").Owner;
        units: Unit[];
        tenants: Tenant[];
        sales: import("../sales/sales.entity").Sale[];
        landlordId?: number;
        landlord?: import("../landlord/landlord.entity").Landlord;
        amenitiesEntities: import("../amenity/amenity.entity").Amenity[];
        leases: import("../leases/lease.entity").Lease[];
        availability: "vacant" | "occupied";
    }[]>;
}
