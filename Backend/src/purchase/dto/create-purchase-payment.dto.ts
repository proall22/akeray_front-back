import {
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsNumber,
  IsString,
  IsUUID,
  IsDateString,IsArray
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePurchasePaymentDto {
  @IsNotEmpty()
  @IsUUID()
  saleId: string;

   @IsNotEmpty()
  @Type(() => Number)
  @IsNumber()
  amount: number;
  
   @IsNumber()
  @IsOptional()
  totalCost?: number;
 
@IsNotEmpty()
@IsEnum(['bank_transfer', 'certified_check', 'cash_deposit', 'mobile_money', 'cash'])
paymentMethod: 'bank_transfer' | 'certified_check' | 'cash_deposit' | 'mobile_money' | 'cash';

  @IsNotEmpty()
  @IsString()
  referenceNumber: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsEnum(['unpaid', 'paid', 'rejected', 'pending'])
  status?: 'unpaid' | 'paid' | 'rejected' | 'pending';

  @IsOptional()
  @IsString()
  rejectionReason?: string;


  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @IsOptional()
  @IsDateString()
  date?: string;

@IsOptional()
@IsArray()
@IsString({ each: true })
uploadedDocuments?: string[];


}
