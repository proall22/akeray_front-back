import { CreatePropertyDto } from './create-property.dto';
declare const UpdatePropertyDto_base: import("@nestjs/mapped-types").MappedType<Partial<CreatePropertyDto>>;
export declare class UpdatePropertyDto extends UpdatePropertyDto_base {
    existingImages?: string[];
    imagesToRemove?: string[];
    amenities?: string[];
}
export {};
