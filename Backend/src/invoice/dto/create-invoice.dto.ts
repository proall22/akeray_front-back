import { IsNotEmpty, IsNumber, IsOptional, IsBoolean, IsDateString, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateInvoiceDto {
  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  tenantId: number;

  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  propertyId: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  unitId?: number;

  @IsNotEmpty()
  @IsString()
  invoiceType: string;
 
 @IsNotEmpty()
  @IsString()
  status: string;

  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  amount: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  vatIncluded?: boolean;

  @IsOptional()
  @IsBoolean()
  sendImmediately?: boolean;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

}
