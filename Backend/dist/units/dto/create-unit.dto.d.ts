export declare class CreateUnitDto {
    unitNumber: string;
    unitType: string;
    size?: number;
    bedrooms: number;
    bathrooms: number;
    monthlyRent: number;
    salePrice?: number;
    securityDeposit?: number;
    status: string;
    description?: string;
    images?: string[];
    listingType: string;
    availableFrom?: string;
}
export declare class UpdateUnitDto extends CreateUnitDto {
}
