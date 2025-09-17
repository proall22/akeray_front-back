import { 
  IsString, 
  IsBoolean, 
  IsOptional, 
  IsNumber, 
  IsArray 
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateSaleDto {
  @IsNumber()
  @Type(() => Number)
  propertyId: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  unitId?: number;

  @IsString()
  fullName: string;

  @IsString()
  phone: string;

  @IsString()
  email: string;

  @IsString()
  occupation: string;

  @IsString()
  monthlyIncome: string;

  @IsString()
  downPayment: string;

  @IsOptional()
  @IsString()
  financingType?: string;

  @IsOptional()
  @IsString()
  bankName?: string;

  @IsOptional()
  @IsString()
  loanAmount?: string;

  @IsOptional()
  @IsString()
  intendedUse?: string;

  @IsOptional()
  @IsString()
  moveInDate?: string;

  @IsString()
  emergencyContactName: string;

  @IsString()
  emergencyContactPhone: string;

  @IsString()
  emergencyContactRelation: string;

  @IsOptional()
  @IsString()
  additionalRequests?: string;

  @IsBoolean()
  @Type(() => Boolean)
  agreeToTerms: boolean;

  @IsNumber()
  @Type(() => Number)
  salePrice: number;

  @IsBoolean()
  @Type(() => Boolean)
  agreeToInspection: boolean;

  @IsOptional()
  @IsString()
  purchaseType?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  digitalSignature?: string;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  confirmDetails?: boolean;

  @IsOptional()
  @IsArray()
  uploadedDocuments?: string[];
}
