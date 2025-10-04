import { IsNumber, IsOptional, IsString, IsEnum, IsArray } from 'class-validator';
import { Priority, Category } from '../maintenance.entity';

export class UpdateMaintenanceRequestDto {
  @IsOptional()
  @IsNumber()
  tenantId?: number;

  @IsOptional()
  @IsNumber()
  propertyId?: number;

  @IsOptional()
  @IsNumber()
  unitId?: number | null;

  @IsOptional()
  @IsNumber()
  landlordId?: number | null;

  @IsOptional()
  @IsNumber()
  assignedToId?: number;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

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

  @IsOptional()
  @IsString()
  status?: 'completed' | 'in progress' | 'pending';
}
