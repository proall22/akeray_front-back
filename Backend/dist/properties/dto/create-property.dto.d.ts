import { ListingType } from '../../shared/enums/listing-type.enum';
import { CreateUnitDto } from '../../units/dto/create-unit.dto';
export declare class CreatePropertyDto {
    name: string;
    description: string;
    type: string;
    address: string;
    city: string;
    area: string;
    googleMapLink?: string;
    totalUnits: number;
    pricePerUnit: number;
    bedrooms: number;
    bathrooms: number;
    listingType?: ListingType;
    squareMeters?: number;
    amenities: string[];
    images: string[];
    featured: boolean;
    status: string;
    payForFeatured: boolean;
    featuredDuration: string;
    yearBuilt?: number;
    minLeaseTerm: number;
    units?: CreateUnitDto[];
    monthlyRent?: number;
    salePrice?: number;
    securityDeposit?: number;
}
