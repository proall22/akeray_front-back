import { IsString, IsNotEmpty, IsDateString, IsNumber, IsOptional, IsEnum } from 'class-validator';

export type LeaseStatus = 'active' | 'pending' | 'terminated' | 'expired' | 'expiring';

export class UpdateLeaseDto {
  @IsOptional()
  @IsDateString()
  newStartDate?: string;

  @IsOptional()
  @IsDateString()
  newEndDate?: string;

  @IsOptional()
  @IsNumber()
  proposedRent?: number;

  @IsOptional()
  @IsNumber()
  proposedDeposit?: number;

  @IsOptional()
  @IsString()
  renewalReason?: string;

  @IsOptional()
  @IsString()
  specialRequests?: string;

  @IsOptional()
  @IsEnum(['active', 'pending', 'terminated', 'expired', 'expiring'])
  status?: LeaseStatus;
}
