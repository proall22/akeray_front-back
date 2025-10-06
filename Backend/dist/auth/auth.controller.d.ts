import { AuthService } from './auth.service';
import { AdminService } from '../admin/admin.services';
import { OwnerService } from '../owner/owner.service';
import { TenantService } from '../tenant/tenant.service';
import { MailService } from './email/mail.service';
import { CreateOwnerDto } from '../owner/dto/create-owner.dto';
import { Request } from 'express';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { AccountStatus } from 'src/iam/users/enums/account-status.enum';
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
        firstname: string;
        lastname: string;
        id: number;
        profileImage: string | null;
        status?: undefined;
        rejectionReason?: undefined;
        phone?: undefined;
        idNumber?: undefined;
        occupation?: undefined;
        city?: undefined;
        emergencyContact?: undefined;
        emergencyPhone?: undefined;
        verified?: undefined;
        createdAt?: undefined;
        updatedAt?: undefined;
        otp?: undefined;
        otpExpiresAt?: undefined;
        refreshToken?: undefined;
        unit?: undefined;
        leaseStart?: undefined;
        leaseEnd?: undefined;
        monthlyRent?: undefined;
        deposit?: undefined;
        propertyId?: undefined;
        address?: undefined;
        bio?: undefined;
        emergencyContactName?: undefined;
        emergencyContactPhone?: undefined;
        emergencyContactRelation?: undefined;
    } | {
        email: string;
        role: string;
        firstname: any;
        lastname: any;
        id: number;
        profileImage: string | null;
        status: any;
        rejectionReason: any;
        phone?: undefined;
        idNumber?: undefined;
        occupation?: undefined;
        city?: undefined;
        emergencyContact?: undefined;
        emergencyPhone?: undefined;
        verified?: undefined;
        createdAt?: undefined;
        updatedAt?: undefined;
        otp?: undefined;
        otpExpiresAt?: undefined;
        refreshToken?: undefined;
        unit?: undefined;
        leaseStart?: undefined;
        leaseEnd?: undefined;
        monthlyRent?: undefined;
        deposit?: undefined;
        propertyId?: undefined;
        address?: undefined;
        bio?: undefined;
        emergencyContactName?: undefined;
        emergencyContactPhone?: undefined;
        emergencyContactRelation?: undefined;
    } | {
        id: number;
        email: string;
        role: string;
        firstname: string;
        lastname: string;
        phone: string;
        idNumber: string;
        occupation: string;
        city: string;
        emergencyContact: string;
        emergencyPhone: string;
        verified: boolean;
        createdAt: Date;
        updatedAt: Date;
        otp: string | null;
        otpExpiresAt: Date | null;
        refreshToken: string | null;
        unit: string | null;
        leaseStart: Date | null;
        leaseEnd: Date | null;
        monthlyRent: number | null;
        deposit: number | null;
        rejectionReason: string | null;
        status: AccountStatus;
        propertyId: number | null;
        address: string;
        profileImage: string | null;
        bio: any;
        emergencyContactName: any;
        emergencyContactPhone: any;
        emergencyContactRelation: any;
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
    forgotPassword(email: string): Promise<{
        message: string;
    }>;
    resetPassword(dto: ResetPasswordDto): Promise<{
        message: string;
    }>;
}
