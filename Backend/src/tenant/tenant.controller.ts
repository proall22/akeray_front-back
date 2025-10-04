import {
  Controller,
  Get,
  Param,
  Patch,
  ParseIntPipe,
  Delete,
  Body,
  UseGuards,
  NotFoundException,
  Post,
  BadRequestException,
  Req,
  Request,UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { TenantService } from './tenant.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { MailService } from 'src/auth/email/mail.service';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Role } from 'src/shared/enums/role.enum';
import { SignupDto } from './dto/create-tenant.dto';
import { Payment } from '../payments/payment.entity';
import { MaintenanceRequest } from './maintenance/maintenance.entity';
import { Amenity } from '../amenity/amenity.entity';
import { Landlord } from '../landlord/landlord.entity';
import { AccountStatus } from 'src/iam/users/enums/account-status.enum';

@Controller()
export class TenantController {
  constructor(
    private readonly tenantService: TenantService,
    private readonly mailService: MailService,
  ) {}

  @Get('admin/tenant')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async getAllTenants() {
    return this.tenantService.findAll();
  }

  @Get('admin/tenant/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async getTenantById(@Param('id', ParseIntPipe) id: number) {
    const tenant = await this.tenantService.findById(id);
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  @Patch('admin/tenant/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async updateTenant(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateData: any,
  ) {
    const updated = await this.tenantService.updateTenant(id, updateData);
    return { message: 'Tenant updated successfully', updated };
  }

  @Patch('admin/tenant/approve/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async approveTenant(@Param('id', ParseIntPipe) id: number) {
    const updated = await this.tenantService.updateTenant(id, {
      status: AccountStatus.APPROVED,
      verified: true,
    } as any);

    try {
      await this.mailService.sendApprovalDecisionEmail(updated.email, 'TENANT', 'approved');
    } catch {}

    return { message: 'Tenant approved successfully', updated };
  }

  @Patch('admin/tenant/reject/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async rejectTenant(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { reason?: string },
  ) {
    const updated = await this.tenantService.updateTenant(id, {
      status: AccountStatus.REJECTED,
      verified: false,
      rejectionReason: body?.reason || null,
    } as any);

    try {
      await this.mailService.sendApprovalDecisionEmail(updated.email, 'TENANT', 'rejected');
    } catch {}

    return { message: 'Tenant rejected successfully', updated };
  }

  @Delete('admin/tenant/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  async deleteTenant(@Param('id', ParseIntPipe) id: number) {
    return this.tenantService.deleteTenant(id);
  }


  @Post('tenant/signup')
  async registerTenant(@Body() dto: SignupDto) {
    await this.tenantService.createTenant(dto);
    return { message: 'OTP sent to your email' };
  }

  @Post('tenant/verify-otp')
  async verifyOtp(@Body() body: { email: string; otp: string }) {
    const verified = await this.tenantService.verifyOtp(body.email, body.otp);
    if (!verified) throw new BadRequestException('Invalid or expired OTP');
    return { message: 'Tenant verified successfully' };
  }

  @Post('tenant/resend-otp')
  async resendOtp(@Body() body?: { email?: string }) {
    if (!body || !body.email) {
      throw new BadRequestException('Email must be required');
    }
    await this.tenantService.resendOtp(body.email);
    return { message: 'OTP resent to your email' };
  }

@UseGuards(JwtAuthGuard)
@Post('upload-profile-image')
@UseInterceptors(
  FileInterceptor('profileImage', {
    storage: diskStorage({
      destination: './uploads/tenant-profile-images',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        cb(null, `profileImage-${uniqueSuffix}${ext}`);
      },
    }),
    fileFilter: (req, file, cb) => {
      if (!file.mimetype.startsWith('image/')) {
        return cb(new BadRequestException('Only image files are allowed'), false);
      }
      cb(null, true);
    },
    limits: { fileSize: 5 * 1024 * 1024 },
  }),
)
async uploadProfileImage(
  @UploadedFile() file: Express.Multer.File,
  @Req() req,
) {
  if (!file) {
    throw new BadRequestException('No file uploaded');
  }

  const tenantId = req.user.id;
  const imagePath = `/uploads/tenant-profile-images/${file.filename}`;

  const updatedTenant = await this.tenantService.updateTenant(tenantId, {
    profileImage: imagePath,
  });

  return { profileImageUrl: imagePath };
}

@UseGuards(JwtAuthGuard)
@Get('tenant/me')
async getProfile(@Req() req) {
  const tenantId = req.user.id;
  const profile = await this.tenantService.findById(tenantId);

  if (!profile) throw new NotFoundException('Tenant profile not found');

  return {
    id: profile.id,
    firstname: profile.firstname,
    lastname: profile.lastname,
    email: profile.email,
    phone: profile.phone,
    idNumber: profile.idNumber,
    occupation: profile.occupation,
    city: profile.city,
    emergencyContactName: profile.emergencyContactName,
    emergencyContactPhone: profile.emergencyContactPhone,
    emergencyContactRelation: profile.emergencyContactRelation,
    bio: profile.bio,
    role: profile.role,
    profileImage: profile.profileImage
      ? `http://localhost:5000${profile.profileImage}`
      : null,
    verified: profile.verified,
    leaseStart: profile.leaseStart,
    leaseEnd: profile.leaseEnd,
    unit: profile.unit,
    status: profile.status,
    rejectionReason: profile.rejectionReason,
    monthlyRent: profile.monthlyRent,
    deposit: profile.deposit,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}


  @UseGuards(JwtAuthGuard)
  @Get('tenant/payments')
  async getTenantPayments(@Req() req): Promise<Payment[]> {
    const tenantId = req.user.id;
    return this.tenantService.getPaymentsByTenantId(tenantId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('tenant/maintenance')
  async getMaintenanceRequests(@Req() req): Promise<MaintenanceRequest[]> {
    const tenantId = req.user.id;
    return this.tenantService.getMaintenanceByTenantId(tenantId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('tenant/amenities')
  async getAmenities(@Req() req): Promise<Amenity[]> {
    const tenantId = req.user.id;
    return this.tenantService.getAmenitiesByTenantId(tenantId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('tenant/landlord')
  async getLandlordInfo(@Req() req): Promise<Landlord> {
    const tenantId = req.user.id;
    const landlord = await this.tenantService.getLandlordByTenantId(tenantId);
    if (!landlord) throw new NotFoundException('Landlord info not found');
    return landlord;
  }

@UseGuards(JwtAuthGuard, RolesGuard)
@Get('tenant/rental-info')
async getRentalInfo(@Request() req) {
  const tenantId = req.user?.id;

  if (!tenantId) {
    throw new BadRequestException('Invalid tenant ID from token');
  }

  return this.tenantService.getRentalInfo(tenantId);
}

@UseGuards(JwtAuthGuard)
@Patch('tenant/me')
async updateProfile(@Req() req, @Body() updateData: any) {
  const tenantId = req.user.id;
  return this.tenantService.updateTenant(tenantId, updateData);
}

@UseGuards(JwtAuthGuard)
@Patch('tenant/notifications/mark-read')
async markNotificationsAsRead(
  @Req() req,
  @Body() body: { notificationIds: string[] },
) {
  const tenantId = req.user.id;
  
  if (!body.notificationIds || !Array.isArray(body.notificationIds)) {
    throw new BadRequestException('notificationIds must be an array');
  }

  const notificationIds = body.notificationIds
    .map(id => Number(id))
    .filter(id => !isNaN(id));

  if (notificationIds.length === 0) {
    throw new BadRequestException('No valid notification IDs provided');
  }

  await this.tenantService.markNotificationsAsRead(tenantId, notificationIds);

  return { message: 'Notifications marked as read' };
}


}
