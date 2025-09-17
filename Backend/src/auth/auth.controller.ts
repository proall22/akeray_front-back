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
  UseGuards,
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
  ) {}

  // Protected route - requires valid JWT
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getProfile(@Req() req: Request) {
    const user = req.user as UserPayload;

    if (!user || !user.email || !user.role) {
      throw new ForbiddenException('Invalid token or missing user information');
    }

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
        };
      }
      case 'tenant': {
        const tenant = await this.tenantService.findByEmail(user.email);
        if (!tenant) throw new ForbiddenException('Tenant not found');
        return {
          email: tenant.email,
          role: 'tenant',
          firstname: (tenant as any).firstname || '',
          lastname: (tenant as any).lastname || '',
          id: tenant.id,
        };
      }
      default:
        throw new ForbiddenException('Unknown user role');
    }
  }

  // Admin signup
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

  // Owner signup with file upload interceptor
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
      // Allow re-apply if previously rejected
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

    // Send approval-pending email
    try {
      if (reapply) {
        await this.mailService.sendReapplyPendingEmail(email, 'OWNER', prevReason || undefined);
      } else {
        await this.mailService.sendApprovalPendingEmail(email, 'OWNER');
      }
    } catch (e) {
      // Do not fail signup on email issues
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
    // Allow re-apply if previously rejected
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

  // Send approval-pending email
  try {
    if (reapply) {
      await this.mailService.sendReapplyPendingEmail(email, 'TENANT', prevReason || undefined);
    } else {
      await this.mailService.sendApprovalPendingEmail(email, 'TENANT');
    }
  } catch (e) {
    // Do not fail signup on email issues
  }

  return { message: 'Tenant registered. Please check your email and wait for admin approval.' };
}


  // Admin login
  @Post('admin/login')
  async loginAdmin(@Body() dto: { email: string; password: string }) {
    const email = dto.email.trim().toLowerCase();
    return this.authService.loginAdmin(email, dto.password);
  }

  // Owner login
 @Post('owner/login')
async loginOwner(@Body() dto: { email: string; password: string }) {
  const email = dto.email.trim().toLowerCase();
  return this.authService.loginOwner(email, dto.password);
}

  // Check email availability for owner/tenant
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

  // Tenant login
  @Post('tenant/login')
  async loginTenant(@Body() dto: { email: string; password: string }) {
    const email = dto.email.trim().toLowerCase();
    return this.authService.loginTenant(email, dto.password);
  }
}

