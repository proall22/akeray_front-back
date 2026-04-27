import {
  IsString,
  IsInt,
  IsBoolean,
  IsOptional,
  IsArray,
  IsNumber,
  IsEnum,
  ValidateNested,IsPositive
} from 'class-validator';
import { Type } from 'class-transformer';
import { ListingType } from '../../shared/enums/listing-type.enum';
import { CreateUnitDto } from '../../units/dto/create-unit.dto';

export class CreatePropertyDto {
  @IsString()
  name: string;

  @IsString()
  description: string;

  @IsString()
  type: string;

  @IsString()
  address: string;

  @IsString()
  city: string;

  @IsString()
  area: string;

  @IsOptional()
  @IsString()
  googleMapLink?: string;

  @IsInt()
  @Type(() => Number)
  totalUnits: number;

  @IsNumber()
  @Type(() => Number)
  pricePerUnit: number;

  @IsInt()
  @Type(() => Number)
  bedrooms: number;

  @IsInt()
  @Type(() => Number)
  bathrooms: number;

  listingType?: ListingType; 

@IsOptional()
  @IsInt()
  @IsPositive()
  ownerId?: number;
  
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  squareMeters?: number;

  @IsArray()
  @IsString({ each: true })
  amenities: string[];

  @IsOptional()
  images: string[];

  @IsBoolean()
  @Type(() => Boolean)
  featured: boolean;

  @IsString()
  status: string;

  @IsBoolean()
  @Type(() => Boolean)
  payForFeatured: boolean;

  @IsString()
  featuredDuration: string;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  yearBuilt?: number;

    @IsInt()
  @Type(() => Number)
  minLeaseTerm: number;

  @ValidateNested({ each: true })
  @Type(() => CreateUnitDto)
  @IsOptional()
  @IsArray()
  units?: CreateUnitDto[];

   @IsOptional()
  @IsNumber()
  @Type(() => Number)
  monthlyRent?: number; 

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  salePrice?: number; 

   @IsOptional()
    @IsNumber()
    @IsPositive()
    securityDeposit?: number = 60000;
}
