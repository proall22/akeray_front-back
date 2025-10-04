import { 
  IsNotEmpty, 
  IsNumber, 
  IsOptional, 
  IsBoolean, 
  IsDate, 
  IsString,
  IsEnum,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { InvoiceStatus } from '../../shared/enums/invoice-status.enum';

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
  @IsEnum(InvoiceStatus)
  status: InvoiceStatus;

  @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  amount: number;
  
    @IsNotEmpty()
  @IsNumber()
  @Type(() => Number)
  vatAmount: number;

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
  @Type(() => Date)
  @IsDate()
  dueDate?: Date;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(12)
  @Type(() => Number)
  month?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  year?: number;
}
