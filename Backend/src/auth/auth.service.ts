import {
  Injectable,
  ForbiddenException,
  InternalServerErrorException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AdminService } from '../admin/admin.services';
import { OwnerService } from '../owner/owner.service';
import { TenantService } from '../tenant/tenant.service';
import { CreateOwnerDto } from '../owner/dto/create-owner.dto';
import { Express } from 'express';
import { AccountStatus } from 'src/iam/users/enums/account-status.enum';
import * as jwt from 'jsonwebtoken';
import { JwtPayload } from 'jsonwebtoken';


@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
 private readonly resetPasswordSecret: string;
  private readonly resetPasswordExpiresIn: string;

  private readonly jwtSecret: string;
  private readonly jwtRefreshSecret: string;
  private readonly jwtExpiresIn: string;
  private readonly jwtRefreshExpiresIn: string;
  
 constructor(
    private readonly jwtService: JwtService,
    private readonly adminService: AdminService,
    private readonly ownerService: OwnerService,
    private readonly tenantService: TenantService,
  ) {
    this.resetPasswordSecret = process.env.RESET_PASSWORD_SECRET || 'resetSecret';
    this.resetPasswordExpiresIn = process.env.RESET_PASSWORD_EXPIRES_IN || '15m';

    this.jwtSecret = process.env.JWT_SECRET || 'secret';
    this.jwtRefreshSecret = process.env.JWT_REFRESH_SECRET || 'refreshSecret';
    this.jwtExpiresIn = process.env.JWT_EXPIRES_IN || '15m';
    this.jwtRefreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
  }

  async getTokens(id: number, email: string, role: string) {
    try {
      const [accessToken, refreshToken] = await Promise.all([
        this.jwtService.signAsync(
          { sub: id, email, role },
          { secret: this.jwtSecret, expiresIn: this.jwtExpiresIn },
        ),
        this.jwtService.signAsync(
          { sub: id, email, role },
          { secret: this.jwtRefreshSecret, expiresIn: this.jwtRefreshExpiresIn },
        ),
      ]);
      return { accessToken, refreshToken };
    } catch (error) {
      this.logger.error('Token generation failed', error.stack);
      throw new InternalServerErrorException('Could not generate tokens');
    }
  }

async signupTenant(dto: {
  email: string;
  password: string;
  firstname: string;
  lastname: string;
  idNumber?: string;
  phone?: string;
  occupation?: string;
}) {
  try {
    const email = dto.email.trim().toLowerCase();
    const firstname = dto.firstname.trim();
    const lastname = dto.lastname.trim();

    if (!firstname) throw new BadRequestException('Firstname is required');
    if (!lastname) throw new BadRequestException('Lastname is required');

    const existing = await this.tenantService.findByEmail(email);
    if (existing) throw new ForbiddenException('Email already registered');

    const user = await this.tenantService.createTenant({
      email,
      password: dto.password,
      firstname,
      lastname,
      idNumber: dto.idNumber || null,
      phone: dto.phone || null,
      occupation: dto.occupation || null,
      role: 'TENANT',       
      verified: false,
    });

    const tokens = await this.getTokens(user.id, user.email, 'TENANT');
    await this.tenantService.updateRefreshToken(user.id, tokens.refreshToken);

    return { message: 'Tenant created', ...tokens, role: 'TENANT' };
  } catch (error) {
    this.logger.error('Tenant signup failed', error.stack);
    if (error instanceof ForbiddenException) throw error;
    throw new InternalServerErrorException('Tenant signup failed');
  }
}


  async loginTenant(email: string, password: string) {
    try {
      const user = await this.tenantService.findByEmail(email);
      if (!user) {
        throw new ForbiddenException('Invalid credentials');
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        throw new ForbiddenException('Invalid credentials');
      }

      if ((user as any).status && (user as any).status !== AccountStatus.APPROVED) {
        const status = (user as any).status;
        if (status === AccountStatus.PENDING) {
          this.logger.warn(`Tenant pending approval: ${email}`);
          throw new ForbiddenException('Account pending admin approval');
        }
        if (status === AccountStatus.REJECTED) {
          this.logger.warn(`Tenant rejected; allowing login for correction: ${email}`);
          // Allow login to proceed so frontend can redirect to correction flow
        } else {
          this.logger.warn(`Tenant not approved: ${email}`);
          throw new ForbiddenException('Account pending admin approval');
        }
      }

      const tokens = await this.getTokens(user.id, user.email, 'tenant');
      await this.tenantService.updateRefreshToken(user.id, tokens.refreshToken);

      return { message: 'Tenant login successful', ...tokens, role: 'tenant' };
    } catch (error) {
      if (error instanceof ForbiddenException) throw error;
      throw new InternalServerErrorException('Tenant login failed');
    }
  }


  async signupAdmin(email: string, password: string) {
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await this.adminService.createAdmin(email, hashedPassword);

      const tokens = await this.getTokens(user.id, user.email, 'admin');
      await this.adminService.updateRefreshToken(user.id, tokens.refreshToken);

      return { message: 'Admin created', ...tokens, role: 'admin' };
    } catch (error) {
      this.logger.error('Admin signup failed', error.stack);
      throw new InternalServerErrorException('Admin signup failed');
    }
  }

  async loginAdmin(email: string, password: string) {
    try {

      const user = await this.adminService.findByEmail(email);
      if (!user) {
        throw new ForbiddenException('Invalid credentials');
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        this.logger.warn(`Password mismatch for admin: ${email}`);
        throw new ForbiddenException('Invalid credentials');
      }

      const tokens = await this.getTokens(user.id, user.email, 'admin');
      await this.adminService.updateRefreshToken(user.id, tokens.refreshToken);

      this.logger.log(`Admin login successful for email: ${email}`);

      return { message: 'Admin login successful', ...tokens, role: 'admin' };
    } catch (error) {
      if (error instanceof ForbiddenException) throw error;
      throw new InternalServerErrorException('Admin login failed');
    }
  }

  async signupOwner(dto: CreateOwnerDto, ownershipProofFile?: Express.Multer.File) {
    try {
      const email = dto.email.trim().toLowerCase();

      const existing = await this.ownerService.findByEmail(email);
      if (existing) throw new ForbiddenException('Email already registered');

      const ownershipProofUrl = ownershipProofFile
        ? `/uploads/${ownershipProofFile.filename}`
        : '';

      const hashedPassword = await bcrypt.hash(dto.password, 10);

      const user = await this.ownerService.createOwner({
        firstname: dto.firstname,
        lastname: dto.lastname,
        idNumber: dto.idNumber,
        phone: dto.phone,
        email,
        password: hashedPassword,
        location: dto.location,
        googleMapLink: dto.googleMapLink,
        agreementsAccepted: dto.agreementsAccepted,
        ownershipProofUrl,
        role: 'owner',
        verified: false,
      });

      const tokens = await this.getTokens(user.id, user.email, 'owner');
      await this.ownerService.updateRefreshToken(user.id, tokens.refreshToken);

      return { message: 'Owner created', ...tokens, role: 'owner' };
    } catch (error) {
      this.logger.error('Owner signup failed', error.stack);
      if (error instanceof ForbiddenException) throw error;
      throw new InternalServerErrorException('Owner signup failed');
    }
  }

  async loginOwner(email: string, password: string) {
    try {
      const owner = await this.ownerService.findByEmail(email);
      if (!owner) {
        throw new ForbiddenException('Invalid credentials');
      }

      const passwordMatches = await bcrypt.compare(password, owner.password);
      if (!passwordMatches) {
        throw new ForbiddenException('Invalid credentials');
      }

      if (owner.status && owner.status !== AccountStatus.APPROVED) {
        const status = owner.status;
        if (status === AccountStatus.PENDING) {
          this.logger.warn(`Owner pending approval: ${email}`);
          throw new ForbiddenException('Account pending admin approval');
        }
        if (status === AccountStatus.REJECTED) {
          this.logger.warn(`Owner rejected; allowing login for correction: ${email}`);
          // Allow login to proceed so frontend can redirect to correction flow
        } else {
          this.logger.warn(`Owner not approved: ${email}`);
          throw new ForbiddenException('Account pending admin approval');
        }
      }

      const tokens = await this.getTokens(owner.id, owner.email, 'owner');
      await this.ownerService.updateRefreshToken(owner.id, tokens.refreshToken);

      return {
        message: 'Login successful',
        ...tokens,
        role: 'owner',
      };
    } catch (error) {
      if (error instanceof ForbiddenException) throw error;
      throw new InternalServerErrorException('Owner login failed');
    }
  }

async generateResetToken(email: string, role: string): Promise<string> {
  return this.jwtService.signAsync(
    { email, role },    // include role here
    {
      secret: this.resetPasswordSecret,
      expiresIn: this.resetPasswordExpiresIn,
    },
  );
}


async verifyResetToken(token: string): Promise<{ email: string }> {
  try {
    const decoded = await this.jwtService.verifyAsync(token, {
      secret: this.resetPasswordSecret,
    });
    return { email: decoded.email }; // no role here
  } catch (err) {
    this.logger.error('Failed to verify reset token', err);
    throw new ForbiddenException('Invalid or expired reset token');
  }
}


async updateUserPassword(email: string, newPassword: string): Promise<void> {
  const hashed = await bcrypt.hash(newPassword, 10);

  // Try admin first
  const admin = await this.adminService.findByEmail(email);
  if (admin) {
    await this.adminService.updatePassword(email, hashed);
    return;
  }

  // Try owner next
  const owner = await this.ownerService.findByEmail(email);
  if (owner) {
    await this.ownerService.updatePassword(email, hashed);
    return;
  }

  // Try tenant last
  const tenant = await this.tenantService.findByEmail(email);
  if (tenant) {
    await this.tenantService.updatePassword(email, hashed);
    return;
  }

  throw new BadRequestException('User not found');
}


}
