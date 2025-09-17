import { IsNumber, IsString, IsOptional, IsDateString, IsIn } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePaymentDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  tenantId: number;

  @IsOptional()
  @IsString()
  leaseId?: string;

  @Type(() => Number) 
  @IsNumber()
  amount: number;

  @IsString()
  paymentMethod: string;

  @IsIn(['paid', 'unpaid'])
  status: 'paid' | 'unpaid';

  @IsOptional()
  @IsString()
  referenceNumber?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsDateString()
  paidDate?: string;

  @IsOptional()
  @IsString()
  month?: string;

  @IsDateString()
  date: string;

  @Type(() => Number)
  @IsNumber()
  propertyId: number;

  @IsOptional()
  @Type(() => Number) 
  @IsNumber()
  unitId?: number;
}
