import {
  Controller,
  Post,
  Body,
  Get,
  ForbiddenException,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Req,
  UseGuards, NotFoundException, InternalServerErrorException
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthService } from './auth.service';
import { AdminService } from '../admin/admin.services';
import { OwnerService } from '../owner/owner.service';
import { TenantService } from '../tenant/tenant.service';
import { MailService } from './email/mail.service';
import { CreateOwnerDto } from '../owner/dto/create-owner.dto';
import { Express, Request } from 'express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { UserPayload } from './interfaces/user-payload.interface';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AccountStatus } from 'src/iam/users/enums/account-status.enum';
import { Admin } from 'typeorm';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly adminService: AdminService,
    private readonly ownerService: OwnerService,
    private readonly tenantService: TenantService,
    private readonly mailService: MailService,
  ) { }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getProfile(@Req() req: Request) {
    const user = req.user as UserPayload;

    if (!user || !user.email || !user.role) {
      throw new ForbiddenException('Invalid token or missing user information');
    }

    const getFullUrl = (imagePath?: string | null) => {
      if (!imagePath) return null;
      if (imagePath.startsWith('http://localhost:5000/uploads/')) return imagePath;
      if (imagePath.startsWith('http://localhost:5000')) {
        // Handle corrupted URLs with multiple prepended base URLs
        const match = imagePath.match(/(\/uploads\/.*)$/);
        if (match) return `http://localhost:5000${match[1]}`;
        return imagePath;
      }
      if (imagePath.startsWith('http')) return imagePath;
      return `http://localhost:5000${imagePath}`;
    };

    switch (user.role) {
      case 'admin': {
        const admin = await this.adminService.findByEmail(user.email);
        if (!admin) throw new ForbiddenException('Admin not found');

        return {
          email: admin.email,
          role: 'admin',
          firstname: admin.firstname || '',
          lastname: admin.lastname || '',
          id: admin.id,
          profileImage: getFullUrl((admin as any).profileImage),
        };
      }

      case 'owner': {
        const owner = await this.ownerService.findByEmail(user.email);
        if (!owner) throw new ForbiddenException('Owner not found');

        return {
          email: owner.email,
          role: 'owner',
          firstname: (owner as any).firstname || '',
          lastname: (owner as any).lastname || '',
          id: owner.id,
          profileImage: getFullUrl((owner as any).profileImage),
          status: (owner as any).status || null,
          rejectionReason: (owner as any).rejectionReason || null,
        };
      }

      case 'tenant': {
        const tenant = await this.tenantService.findByEmail(user.email);
        if (!tenant) throw new ForbiddenException('Tenant not found');

        return {
          id: tenant.id,
          email: tenant.email,
          role: tenant.role || 'tenant',

          firstname: tenant.firstname || '',
          lastname: tenant.lastname || '',
          phone: tenant.phone || '',
          idNumber: tenant.idNumber || '',
          occupation: tenant.occupation || '',
          city: tenant.city || '',
          emergencyContact: tenant.emergencyContact || '',
          emergencyPhone: tenant.emergencyPhone || '',

          verified: tenant.verified,
          createdAt: tenant.createdAt,
          updatedAt: tenant.updatedAt,
          otp: tenant.otp,
          otpExpiresAt: tenant.otpExpiresAt,
          refreshToken: tenant.refreshToken,

          unit: tenant.unit,
          leaseStart: tenant.leaseStart,
          leaseEnd: tenant.leaseEnd,
          monthlyRent: tenant.monthlyRent,
          deposit: tenant.deposit,
          rejectionReason: tenant.rejectionReason,
          status: tenant.status,
          propertyId: tenant.propertyId ?? null,

          address: tenant.property?.address || '',

          profileImage: getFullUrl(tenant.profileImage),
          bio: (tenant as any).bio || '',

          emergencyContactName: (tenant as any).emergencyContactName || '',
          emergencyContactPhone: (tenant as any).emergencyContactPhone || '',
          emergencyContactRelation: (tenant as any).emergencyContactRelation || '',
        };

      }
    }
  }
  @Post('admin/signup')
  async signupAdmin(@Body() dto: { email: string; password: string }) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.adminService.findByEmail(email);
    if (existing) throw new ForbiddenException('Email already registered');

    const user = await this.adminService.createAdmin(email, dto.password);
    const tokens = await this.authService.getTokens(user.id, user.email, 'admin');
    await this.adminService.updateRefreshToken(user.id, tokens.refreshToken);

    return { message: 'Admin created successfully', ...tokens, role: 'admin' };
  }

  @Post('owner/signup')
  @UseInterceptors(
    FileInterceptor('ownershipProof', {
      storage: diskStorage({
        destination: './uploads/ownership-proofs',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
        },
      }),
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (req, file, cb) => {
        const allowed = ['image/jpeg', 'image/png', 'application/pdf'];
        if (!allowed.includes(file.mimetype)) {
          return cb(new BadRequestException('Only PDF, JPG, or PNG files are allowed') as any, false);
        }
        cb(null, true);
      },
    }),
  )
  async registerOwner(
    @Body() dto: CreateOwnerDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!dto.agreementsAccepted) {
      throw new BadRequestException('Agreements must be accepted');
    }

    const email = dto.email.trim().toLowerCase();
    const existing = await this.ownerService.findByEmail(email);
    let reapply = false;
    let prevReason: string | null = existing ? (existing as any).rejectionReason || null : null;

    if (existing) {
      if ((existing as any).status && (existing as any).status.toString().toLowerCase() === AccountStatus.REJECTED) {
        const updateData: any = {
          firstname: dto.firstname,
          lastname: dto.lastname,
          idNumber: dto.idNumber,
          phone: dto.phone,
          location: dto.location,
          googleMapLink: dto.googleMapLink,
          agreementsAccepted: dto.agreementsAccepted,
          status: AccountStatus.PENDING,
          verified: false,
        };
        if (file) {
          updateData.ownershipProofUrl = file.filename;
        }
        await this.ownerService.updateOwner(existing.id, updateData);
        reapply = true;
      } else {
        throw new ForbiddenException('Email already registered');
      }
    } else {
      const ownershipProofUrl = file ? file.filename : undefined;
      await this.ownerService.createOwner({
        ...dto,
        email,
        ownershipProofUrl,
        verified: false,
      });
    }

    try {
      if (reapply) {
        await this.mailService.sendReapplyPendingEmail(email, 'OWNER', prevReason || undefined);
      } else {
        await this.mailService.sendApprovalPendingEmail(email, 'OWNER');
      }
    } catch (e) {

    }

    return {
      message: 'Owner registered. Please check your email and wait for admin approval.',
    };
  }

  @Post('tenant/signup')
  async signupTenant(@Body() dto: {
    email: string;
    password: string;
    firstname?: string;
    lastname?: string;
    idNumber?: string;
    phone?: string;
    occupation?: string;
  }) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.tenantService.findByEmail(email);
    let reapply = false;
    let prevReason: string | null = existing ? (existing as any).rejectionReason || null : null;

    if (existing) {
      if ((existing as any).status && (existing as any).status.toString().toLowerCase() === AccountStatus.REJECTED) {
        await this.tenantService.updateTenant(existing.id, {
          firstname: dto.firstname || '',
          lastname: dto.lastname || '',
          idNumber: dto.idNumber || '',
          phone: dto.phone || '',
          occupation: dto.occupation || '',
          status: AccountStatus.PENDING,
          verified: false,
        });
        reapply = true;
      } else {
        throw new ForbiddenException('Email already registered');
      }
    } else {
      await this.tenantService.createTenant({
        email,
        password: dto.password,
        firstname: dto.firstname || '',
        lastname: dto.lastname || '',
        idNumber: dto.idNumber || '',
        phone: dto.phone || '',
        occupation: dto.occupation || '',
        role: 'tenant',
        verified: false,
      });
    }

    try {
      if (reapply) {
        await this.mailService.sendReapplyPendingEmail(email, 'TENANT', prevReason || undefined);
      } else {
        await this.mailService.sendApprovalPendingEmail(email, 'TENANT');
      }
    } catch (e) {

    }

    return { message: 'Tenant registered. Please check your email and wait for admin approval.' };
  }

  @Post('admin/login')
  async loginAdmin(@Body() dto: { email: string; password: string }) {
    const email = dto.email.trim().toLowerCase();
    return this.authService.loginAdmin(email, dto.password);
  }


  @Post('owner/login')
  async loginOwner(@Body() dto: { email: string; password: string }) {
    const email = dto.email.trim().toLowerCase();
    return this.authService.loginOwner(email, dto.password);
  }


  @Get('check-availability')
  async checkAvailability(@Req() req: Request) {
    const role = String((req.query as any).role || '').toLowerCase();
    const email = String((req.query as any).email || '').trim().toLowerCase();

    if (!email) throw new BadRequestException('Email is required');
    if (role !== 'owner' && role !== 'tenant') {
      throw new BadRequestException('Invalid role');
    }

    if (role === 'owner') {
      const owner = await this.ownerService.findByEmail(email);
      if (!owner) return { available: true };
      return {
        available: false,
        status: (owner as any).status || null,
        reason: (owner as any).rejectionReason || null,
        profile: {
          firstname: (owner as any).firstname || '',
          lastname: (owner as any).lastname || '',
          idNumber: (owner as any).idNumber || '',
          phone: (owner as any).phone || '',
          location: (owner as any).location || '',
          googleMapLink: (owner as any).googleMapLink || '',
        },
      };
    } else {
      const tenant = await this.tenantService.findByEmail(email);
      if (!tenant) return { available: true };
      return {
        available: false,
        status: (tenant as any).status || null,
        reason: (tenant as any).rejectionReason || null,
        profile: {
          firstname: (tenant as any).firstname || '',
          lastname: (tenant as any).lastname || '',
          idNumber: (tenant as any).idNumber || '',
          phone: (tenant as any).phone || '',
          occupation: (tenant as any).occupation || '',
        },
      };
    }
  }


  @Post('tenant/login')
  async loginTenant(@Body() dto: { email: string; password: string }) {
    const email = dto.email.trim().toLowerCase();
    return this.authService.loginTenant(email, dto.password);
  }

  // auth.controller.ts

  @Post('forgot-password')
  async forgotPassword(@Body('email') email: string) {
    if (!email || !email.includes('@')) {
      throw new BadRequestException('Invalid email');
    }

    const normalizedEmail = email.trim().toLowerCase();

    const admin = await this.adminService.findByEmail(normalizedEmail);
    const owner = await this.ownerService.findByEmail(normalizedEmail);
    const tenant = await this.tenantService.findByEmail(normalizedEmail);

    const user = admin || owner || tenant;

    if (!user) {
      throw new NotFoundException('Email does not exist');
    }

    const role = admin ? 'admin' : owner ? 'owner' : 'tenant';
    await this.mailService.forgotPasswordEmail(normalizedEmail, role);

    return { message: 'Password reset link sent' };
  }


  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const { email } = await this.authService.verifyResetToken(dto.token);
    await this.authService.updateUserPassword(email, dto.newPassword);

    return { message: 'Password reset successfully' };
  }

}

