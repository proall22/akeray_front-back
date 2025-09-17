import { IsString, IsBoolean, IsOptional, IsEmail } from 'class-validator';

export class CreateBusinessSetupDto {
  @IsString()
  businessName: string;

  @IsString()
  tinNumber: string;

  @IsOptional()
  @IsString()
  businessLicense?: string;

  @IsString()
  businessAddress: string;

  @IsString()
  businessCity: string;

  @IsString()
  businessPhone: string;

  @IsEmail()
  businessEmail: string;

  @IsString()
  bankName: string;

  @IsString()
  bankAccount: string;

  @IsBoolean()
  vatRegistered: boolean;

  @IsOptional()
  @IsString()
  vatNumber?: string;

  @IsOptional()
  @IsString()
  invoiceTerms?: string;

  @IsOptional()
  @IsString()
  lateFeeDays?: string;

  @IsOptional()
  @IsString()
  lateFeeAmount?: string;

  @IsOptional()
  @IsString()
  invoiceFooter?: string;
}
