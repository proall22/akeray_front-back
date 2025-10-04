import { Repository } from 'typeorm';
import { Tenant } from './entities/tenant.entity';
import { Payment } from '../payments/payment.entity';
import { MaintenanceRequest } from './maintenance/maintenance.entity';
import { Amenity } from '../amenity/amenity.entity';
import { Notification } from '../notifications/notification.entity';
import { MailService } from '../auth/email/mail.service';
import { SignupDto } from './dto/create-tenant.dto';
import { Landlord } from '../landlord/landlord.entity';
export declare class TenantService {
    private tenantRepo;
    private paymentRepo;
    private maintenanceRepo;
    private amenityRepo;
    private landlordRepo;
    private notificationRepository;
    private mailService;
    constructor(tenantRepo: Repository<Tenant>, paymentRepo: Repository<Payment>, maintenanceRepo: Repository<MaintenanceRequest>, amenityRepo: Repository<Amenity>, landlordRepo: Repository<Landlord>, notificationRepository: Repository<Notification>, mailService: MailService);
    private hashPassword;
    private generateOtp;
    private getOtpExpiry;
    private sendOtpEmail;
    findByEmail(email: string): Promise<Tenant | null>;
    findById(id: number): Promise<Tenant>;
    sanitizeProfileImage(tenant: Tenant): Tenant;
    createTenant(dto: SignupDto): Promise<Tenant>;
    verifyOtp(email: string, otp: string): Promise<{
        message: string;
    }>;
    resendOtp(email: string): Promise<{
        message: string;
    }>;
    findAll(): Promise<Tenant[]>;
    updateTenant(id: number, updateData: Partial<Tenant>): Promise<Tenant>;
    updateRefreshToken(tenantId: number, refreshToken: string): Promise<void>;
    deleteTenant(id: number): Promise<{
        message: string;
    }>;
    getTenantsByPropertyId(propertyId: number): Promise<Tenant[]>;
    getPaymentsByTenantId(tenantId: number): Promise<Payment[]>;
    getMaintenanceByTenantId(tenantId: number): Promise<MaintenanceRequest[]>;
    getAmenitiesByTenantId(tenantId: number): Promise<Amenity[]>;
    getLandlordByTenantId(tenantId: number): Promise<Landlord>;
    getDashboardData(tenantId: number): Promise<{
        profile: Tenant;
        payments: Payment[];
        maintenance: MaintenanceRequest[];
        amenities: Amenity[];
        landlord: Landlord;
    }>;
    getRentalInfo(tenantId: number): Promise<{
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
    markNotificationsAsRead(tenantId: number, notificationIds: number[]): Promise<void>;
    updatePassword(email: string, newHashedPassword: string): Promise<void>;
}
