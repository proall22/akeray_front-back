import { Property } from 'src/properties/entities/property.entity';
import { Lease } from 'src/leases/lease.entity';
import { Owner } from '../../owner/entities/owner.entity';
import { Sale } from '../../sales/sales.entity';
export declare class Unit {
    id: number;
    unitNumber: string;
    listingType: string;
    unitType: string;
    size: number;
    bedrooms: number;
    bathrooms: number;
    monthlyRent: number;
    salePrice: number;
    deposit: number;
    status: string;
    description: string;
    images: string[];
    property: Property;
    leases: Lease[];
    sales: Sale[];
    availableFrom: string;
    owner: Owner;
    ownerId: number;
    deletedAt?: Date;
    availability: string;
}
