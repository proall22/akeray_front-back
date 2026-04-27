import { Property } from 'src/properties/entities/property.entity';
export declare class Admin {
    id: number;
    firstname: string;
    lastname: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
    city?: string;
    bio?: string;
    department?: string;
    employeeId?: string;
    profileImage?: string;
    refreshToken?: string;
    properties: Property[];
    createdAt: Date;
    updatedAt: Date;
}
