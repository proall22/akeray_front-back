import { AuthService } from './auth.service';
import { AdminService } from '../admin/admin.services';
import { OwnerService } from '../owner/owner.service';
import { TenantService } from '../tenant/tenant.service';
import { MailService } from './email/mail.service';
import { CreateOwnerDto } from '../owner/dto/create-owner.dto';
import { Request } from 'express';
export declare class AuthController {
    private readonly authService;
    private readonly adminService;
    private readonly ownerService;
    private readonly tenantService;
    private readonly mailService;
    constructor(authService: AuthService, adminService: AdminService, ownerService: OwnerService, tenantService: TenantService, mailService: MailService);
    getProfile(req: Request): Promise<{
        email: string;
        role: string;
        firstname: any;
        lastname: any;
        id: number;
        profileImage: string | null;
    }>;
    signupAdmin(dto: {
        email: string;
        password: string;
    }): Promise<{
        role: string;
        accessToken: string;
        refreshToken: string;
        message: string;
    }>;
    registerOwner(dto: CreateOwnerDto, file: Express.Multer.File): Promise<{
        message: string;
    }>;
    signupTenant(dto: {
        email: string;
        password: string;
        firstname?: string;
        lastname?: string;
        idNumber?: string;
        phone?: string;
        occupation?: string;
    }): Promise<{
        message: string;
    }>;
    loginAdmin(dto: {
        email: string;
        password: string;
    }): Promise<{
        role: string;
        accessToken: string;
        refreshToken: string;
        message: string;
    }>;
    loginOwner(dto: {
        email: string;
        password: string;
    }): Promise<{
        role: string;
        accessToken: string;
        refreshToken: string;
        message: string;
    }>;
    checkAvailability(req: Request): Promise<{
        available: boolean;
        status?: undefined;
        reason?: undefined;
        profile?: undefined;
    } | {
        available: boolean;
        status: any;
        reason: any;
        profile: {
            firstname: any;
            lastname: any;
            idNumber: any;
            phone: any;
            location: any;
            googleMapLink: any;
            occupation?: undefined;
        };
    } | {
        available: boolean;
        status: any;
        reason: any;
        profile: {
            firstname: any;
            lastname: any;
            idNumber: any;
            phone: any;
            occupation: any;
            location?: undefined;
            googleMapLink?: undefined;
        };
    }>;
    loginTenant(dto: {
        email: string;
        password: string;
    }): Promise<{
        role: string;
        accessToken: string;
        refreshToken: string;
        message: string;
    }>;
}
