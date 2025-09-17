import { IsNotEmpty, IsEnum, IsOptional, IsNumber, IsString } from 'class-validator';

export class CreatePurchasePaymentDto {
  @IsNotEmpty()
  saleId: string;

  @IsNotEmpty()
  @IsNumber()
  amount: number;

  @IsNotEmpty()
  @IsEnum(['bank_transfer', 'certified_check', 'cash_deposit'])
  paymentMethod: 'bank_transfer' | 'certified_check' | 'cash_deposit';

  @IsNotEmpty()
  @IsString()
  referenceNumber: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsEnum(['pending', 'approved', 'rejected'])
  status?: 'pending' | 'approved' | 'rejected'; 
}
