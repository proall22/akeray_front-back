import { JwtService } from '@nestjs/jwt';
import { AdminService } from '../admin/admin.services';
import { OwnerService } from '../owner/owner.service';
import { TenantService } from '../tenant/tenant.service';
import { CreateOwnerDto } from '../owner/dto/create-owner.dto';
export declare class AuthService {
    private readonly jwtService;
    private readonly adminService;
    private readonly ownerService;
    private readonly tenantService;
    private readonly logger;
    private readonly resetPasswordSecret;
    private readonly resetPasswordExpiresIn;
    private readonly jwtSecret;
    private readonly jwtRefreshSecret;
    private readonly jwtExpiresIn;
    private readonly jwtRefreshExpiresIn;
    constructor(jwtService: JwtService, adminService: AdminService, ownerService: OwnerService, tenantService: TenantService);
    getTokens(id: number, email: string, role: string): Promise<{
        accessToken: string;
        refreshToken: string;
    }>;
    signupTenant(dto: {
        email: string;
        password: string;
        firstname: string;
        lastname: string;
        idNumber?: string;
        phone?: string;
        occupation?: string;
    }): Promise<{
        role: string;
        accessToken: string;
        refreshToken: string;
        message: string;
    }>;
    loginTenant(email: string, password: string): Promise<{
        role: string;
        accessToken: string;
        refreshToken: string;
        message: string;
    }>;
    signupAdmin(email: string, password: string): Promise<{
        role: string;
        accessToken: string;
        refreshToken: string;
        message: string;
    }>;
    loginAdmin(email: string, password: string): Promise<{
        role: string;
        accessToken: string;
        refreshToken: string;
        message: string;
    }>;
    signupOwner(dto: CreateOwnerDto, ownershipProofFile?: Express.Multer.File): Promise<{
        role: string;
        accessToken: string;
        refreshToken: string;
        message: string;
    }>;
    loginOwner(email: string, password: string): Promise<{
        role: string;
        accessToken: string;
        refreshToken: string;
        message: string;
    }>;
    generateResetToken(email: string, role: string): Promise<string>;
    verifyResetToken(token: string): Promise<{
        email: string;
    }>;
    updateUserPassword(email: string, newPassword: string): Promise<void>;
}
