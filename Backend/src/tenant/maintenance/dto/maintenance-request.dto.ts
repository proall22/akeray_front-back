import { IsNumber, IsOptional, IsString, IsEnum, IsArray, ArrayNotEmpty } from 'class-validator';
import { Priority, Category } from '../maintenance.entity';

export class CreateMaintenanceRequestDto {
  @IsNumber()
  tenantId: number;

  @IsNumber()
  propertyId: number;

@IsOptional()
@IsNumber()
unitId?: number;

  @IsOptional()
  @IsNumber()
  landlordId?: number;
  
 @IsOptional()
  @IsNumber()
  assignedToId: number;

  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsEnum(Priority)
  priority: Priority;

  @IsOptional()
  @IsEnum(Category)
  category?: Category;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsArray()
  images?: string[];

  @IsOptional()
  @IsString()
  preferredTime?: string;

  @IsOptional()
  @IsString()
  contactPhone?: string;

  @IsOptional()
  @IsString()
  urgentContact?: string;
}
