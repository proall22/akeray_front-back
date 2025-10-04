import { IsNumber, IsString, IsOptional, IsDateString, IsEnum ,IsUUID} from 'class-validator';
import { Type } from 'class-transformer';

export enum PaymentStatus {
  UNPAID = 'unpaid',
  PAID = 'paid',
  REJECTED = 'rejected',
   PENDING = 'pending',
  OVERDUE = 'overdue',
}

export class CreatePaymentDto {
  @IsOptional()
@IsString() 
id?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  tenantId?: number;

@IsOptional()
@IsString()
@IsUUID()
leaseId?: string; 


  @Type(() => Number)
  @IsNumber()
  amount: number;

  @IsString()
  paymentMethod: string;

  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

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

  @IsOptional()
  @IsString()
  rejectionReason?: string;
}
