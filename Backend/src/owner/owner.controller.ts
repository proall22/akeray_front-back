import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseIntPipe,
  NotFoundException,
  BadRequestException,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { OwnerService } from './owner.service';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Role } from 'src/shared/enums/role.enum';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { CreateOwnerDto } from './dto/create-owner.dto';
import { UpdateOwnerDto } from './dto/UpdateOwnerDto.dto';
import { AccountStatus } from 'src/iam/users/enums/account-status.enum';
import { CreatePropertyDto } from '../properties/dto/create-property.dto';
import { Owner } from 'src/owner/entities/owner.entity';
import { Request, Response } from 'express';
import { OwnerPropertiesService } from '../properties/properties.service';
import { MailService } from 'src/auth/email/mail.service';
import { createReadStream, existsSync } from 'fs';



@Controller()
export class OwnerController {
  constructor(
    private readonly ownerService: OwnerService,
    private readonly mailService: MailService,
  ) {}
private readonly service: OwnerPropertiesService


  async registerOwner(
    @Body() dto: CreateOwnerDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!dto.agreementsAccepted) {
      throw new BadRequestException('Agreements must be accepted');
    }

    const ownershipProofUrl = file ? file.filename : undefined;

    const created = await this.ownerService.createOwner({
      ...dto,
      ownershipProofUrl,
      verified: false,
    });

    return {
      message: 'Owner registered successfully',
      owner: created,
    };
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/owners/pending')
  async getPendingOwners() {
    return this.ownerService.findPendingOwners();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/owners')
  async getAllOwners() {
    return this.ownerService.findAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Patch('admin/owners/verify/:id')
  async verifyOwner(@Param('id', ParseIntPipe) id: number) {
    const owner = await this.ownerService.findById(id);

    if (!owner) throw new NotFoundException('Owner not found');
    if (owner.status === AccountStatus.APPROVED) {
      return { message: 'Owner already verified' };
    }

    owner.status = AccountStatus.APPROVED;
    owner.verified = true;

    const updated = await this.ownerService.saveOwner(owner);

    try {
      await this.mailService.sendApprovalDecisionEmail(updated.email, 'OWNER', 'approved');
    } catch {}

    return {
      message: 'Owner verified successfully',
      ownerId: updated.id,
      status: updated.status,
    };
  }

  async createProperty(
  @Body() dto: CreatePropertyDto,
  @Req() req: Request & { user: any }
) {
  const userId = req.user.id;
  const userRole = req.user.role as Role;

  const property = await this.service.createProperty(userId, dto, userRole);

  return { message: 'Property created successfully', property };
}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Patch('admin/owners/reject/:id')
  async rejectOwner(@Param('id', ParseIntPipe) id: number) {
    const owner = await this.ownerService.findById(id);
    if (!owner) throw new NotFoundException('Owner not found');
    owner.status = AccountStatus.REJECTED;
    owner.verified = false;
    const updated = await this.ownerService.saveOwner(owner);
    try {
      await this.mailService.sendApprovalDecisionEmail(updated.email, 'OWNER', 'rejected');
    } catch {}
    return { message: 'Owner rejected successfully', ownerId: updated.id, status: updated.status };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Delete('admin/owners/:id')
  async deleteOwner(@Param('id', ParseIntPipe) id: number) {
    const result = await this.ownerService.deleteOwner(id);
    if (!result.affected) throw new NotFoundException('Owner not found');

    return { message: 'Owner deleted successfully' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get('admin/owners/proof/:filename')
  async getOwnershipProof(@Param('filename') filename: string, @Res() res: Response) {
    const filePath = join(process.cwd(), 'uploads', 'ownership-proofs', filename);
    if (!existsSync(filePath)) {
      throw new NotFoundException('File not found');
    }
    const ext = extname(filename).toLowerCase();
    const mime = ext === '.pdf' ? 'application/pdf' : ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'application/octet-stream';
    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    createReadStream(filePath).pipe(res);
  }

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER)
@Get('/owner/notifications/maintenance')
async getMaintenanceNotifications(@Req() req: Request & { user: any }) {
  const ownerId = req.user?.id;

  if (!ownerId) {
    throw new UnauthorizedException('Owner ID not found in token');
  }

  return this.ownerService.getMaintenanceNotifications(ownerId);
}
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.ADMIN)
@Get('/owner/activities')
getPropertyActivities(@Req() req: Request & { user: any }) {


  const ownerId = req.user?.id;

  if (!ownerId) {
    throw new UnauthorizedException('Owner ID not found in token');
  }

  return this.ownerService.getRecentActivities(ownerId);
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.ADMIN)
@Get('/owner/property-performance')
async getPropertyPerformance(@Req() req: Request & { user: any }) {
  const ownerId = req.user?.id;
  if (!ownerId) {
    throw new UnauthorizedException('Owner ID not found in token');
  }
  return this.ownerService.getPropertyPerformance(ownerId);
}

@Patch('owners/profile')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER)
async updateOwnerProfile(
  @Req() req: Request & { user: any },
  @Body() updateData: UpdateOwnerDto,
) {
  const ownerId = req.user?.id;
  if (!ownerId) throw new UnauthorizedException('Owner ID not found in token');

  const owner = await this.ownerService.findById(ownerId);
  if (!owner) throw new NotFoundException('Owner not found');

  const updated = await this.ownerService.updateOwner(ownerId, updateData);
  return { message: 'Profile updated successfully', updated };
}

@UseGuards(JwtAuthGuard)
@Post('owners/upload-profile-image')
@UseInterceptors(
  FileInterceptor('profileImage', {
    storage: diskStorage({
      destination: './uploads/owner-profile-images',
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
  @Req() req: Request & { user: { id: number } },
) {
  if (!file) throw new BadRequestException('No file uploaded');

  const ownerId = req.user.id;
  const imagePath = `/uploads/owner-profile-images/${file.filename}`;

  const updatedOwner = await this.ownerService.updateOwner(ownerId, {
    profileImage: imagePath,
  });

  return {
    message: 'Profile image uploaded successfully',
    profileImageUrl: `http://localhost:5000${imagePath}`,
    owner: updatedOwner,
  };
}



@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN, Role.OWNER, Role.TENANT)
@Get('owners/profile')
async getOwnerProfile(@Req() req: Request & { user: any }) {
  const ownerId = req.user?.id;
  if (!ownerId) throw new UnauthorizedException('Owner ID not found in token');

  const owner = await this.ownerService.findById(ownerId);
  if (!owner) throw new NotFoundException('Owner not found');

  return {
    ...owner,
    profileImage: owner.profileImage
      ? `http://localhost:5000${owner.profileImage}`
      : null,
  };
}


  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.OWNER, Role.TENANT)
  @Get('owners/:id')
  async getOwnerById(@Param('id', ParseIntPipe) id: number) {
    return this.ownerService.findById(id);
  }


}


