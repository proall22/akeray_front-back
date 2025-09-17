import { PartialType } from '@nestjs/mapped-types';
import { CreatePropertyDto } from './create-property.dto';
import {
  IsArray,
  IsOptional,
  IsString,
} from 'class-validator';

export class UpdatePropertyDto extends PartialType(CreatePropertyDto) {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  existingImages?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  imagesToRemove?: string[]; 

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[]; 
}
