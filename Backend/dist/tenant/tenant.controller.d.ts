import { TenantService } from './tenant.service';
import { MailService } from 'src/auth/email/mail.service';
import { SignupDto } from './dto/create-tenant.dto';
import { Payment } from '../payments/payment.entity';
import { MaintenanceRequest } from './maintenance/maintenance.entity';
import { Amenity } from '../amenity/amenity.entity';
import { Landlord } from '../landlord/landlord.entity';
import { AccountStatus } from 'src/iam/users/enums/account-status.enum';
export declare class TenantController {
    private readonly tenantService;
    private readonly mailService;
    constructor(tenantService: TenantService, mailService: MailService);
    getAllTenants(): Promise<import("./entities/tenant.entity").Tenant[]>;
    getTenantById(id: number): Promise<import("./entities/tenant.entity").Tenant>;
    updateTenant(id: number, updateData: any): Promise<{
        message: string;
        updated: import("./entities/tenant.entity").Tenant;
    }>;
    approveTenant(id: number): Promise<{
        message: string;
        updated: import("./entities/tenant.entity").Tenant;
    }>;
    rejectTenant(id: number, body: {
        reason?: string;
    }): Promise<{
        message: string;
        updated: import("./entities/tenant.entity").Tenant;
    }>;
    deleteTenant(id: number): Promise<{
        message: string;
    }>;
    registerTenant(dto: SignupDto): Promise<{
        message: string;
    }>;
    verifyOtp(body: {
        email: string;
        otp: string;
    }): Promise<{
        message: string;
    }>;
    resendOtp(body?: {
        email?: string;
    }): Promise<{
        message: string;
    }>;
    uploadProfileImage(file: Express.Multer.File, req: any): Promise<{
        profileImageUrl: string;
    }>;
    getProfile(req: any): Promise<{
        id: number;
        firstname: string | null;
        lastname: string | null;
        email: string;
        phone: string | null;
        idNumber: string | null;
        occupation: string | null;
        city: string | null;
        emergencyContactName: string | null;
        emergencyContactPhone: string | null;
        emergencyContactRelation: string | null;
        bio: string | null;
        role: string | null;
        profileImage: string | null;
        verified: boolean;
        leaseStart: Date | null;
        leaseEnd: Date | null;
        unit: string | null;
        status: AccountStatus;
        rejectionReason: string | null;
        monthlyRent: number | null;
        deposit: number | null;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getTenantPayments(req: any): Promise<Payment[]>;
    getMaintenanceRequests(req: any): Promise<MaintenanceRequest[]>;
    getAmenities(req: any): Promise<Amenity[]>;
    getLandlordInfo(req: any): Promise<Landlord>;
    getRentalInfo(req: any): Promise<{
        propertyId?: undefined;
        unitId?: undefined;
        property?: undefined;
        unit?: undefined;
        leaseStart?: undefined;
        leaseEnd?: undefined;
        monthlyRent?: undefined;
        deposit?: undefined;
        status?: undefined;
        digitalSignature?: undefined;
    } | {
        propertyId: number | null;
        unitId: number | null;
        property: {
            name: string | null;
            amenities: string[];
        };
        unit: string | null;
        leaseStart: string | null;
        leaseEnd: string | null;
        monthlyRent: number | null;
        deposit: number | null;
        status: import("../leases/lease.entity").LeaseStatus;
        digitalSignature: string | null;
    }>;
    updateProfile(req: any, updateData: any): Promise<import("./entities/tenant.entity").Tenant>;
    markNotificationsAsRead(req: any, body: {
        notificationIds: string[];
    }): Promise<{
        message: string;
    }>;
}
