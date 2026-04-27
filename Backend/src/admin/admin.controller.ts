import {
  Controller,
  Get,
  Req,
  UseGuards,
  Body,
  UnauthorizedException,
  Query,
   UseInterceptors,
  UploadedFile,
  Post,
  Patch,Delete, Param,ForbiddenException,NotFoundException
} from '@nestjs/common';
  import * as bcrypt from 'bcrypt';
import { AdminService } from './admin.services';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { Request } from 'express';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { OwnerPropertiesService } from '../properties/properties.service'; 
import { CreatePropertyDto } from 'src/properties/dto/create-property.dto';

import { Role } from 'src/shared/enums/role.enum';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { FilesInterceptor } from '@nestjs/platform-express';
import { UploadedFiles } from '@nestjs/common';


@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly configService: ConfigService,
     private readonly ownerPropertiesService: OwnerPropertiesService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getProfile(@Req() req: Request) {
    const user = req.user as { id?: number };
    if (!user?.id) throw new UnauthorizedException();

    return this.adminService.getProfile(user.id);
  }


@Post('properties')
@UseInterceptors(
  FilesInterceptor('images', 5, {
    storage: diskStorage({
      destination: './uploads/properties',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        cb(null, `property-${uniqueSuffix}${ext}`);
      },
    }),
    fileFilter: (req, file, cb) => {
      if (!file.mimetype.startsWith('image/')) {
        cb(new Error('Only image files are allowed'), false);
      } else {
        cb(null, true);
      }
    },
  }),
)
async createPropertyAsAdmin(
  @Req() req: Request & { user: any },
  @Body() dto: CreatePropertyDto,
  @UploadedFiles() files: Express.Multer.File[],
) {
  const adminId = req.user?.id;
  if (!adminId) {
    throw new UnauthorizedException('Admin ID not found in token');
  }
  dto.images = files.map(file => `/uploads/properties/${file.filename}`);

  return this.ownerPropertiesService.createProperty(adminId, dto, Role.ADMIN);
}


  @UseGuards(JwtAuthGuard)
  @Post('upload-profile-image')
  @UseInterceptors(
    FileInterceptor('profileImage', {
      storage: diskStorage({
        destination: './uploads/admins',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `admin-${uniqueSuffix}${ext}`);
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          cb(new Error('Only image files are allowed'), false);
        } else {
          cb(null, true);
        }
      },
    }),
  )
  async uploadProfileImage(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    const user = req.user as { id?: number };
    if (!user?.id) throw new UnauthorizedException();

    const filePath = `/uploads/admins/${file.filename}`;
    await this.adminService.updateProfileImage(user.id, filePath);

    return { profileImageUrl: filePath };
  }
  
  @UseGuards(JwtAuthGuard)
  @Get('property-performance')
  async getPropertyPerformanceAdmin(
    @Req() req: Request & { user: any },
    @Query('startDate') startDateStr?: string,
    @Query('endDate') endDateStr?: string,
    @Query('ownerId') ownerIdStr?: string, 
  ) {
    const adminId = req.user?.id;
    if (!adminId) throw new UnauthorizedException('Admin ID not found in token');

    const startDate = startDateStr ? new Date(startDateStr) : undefined;
    const endDate = endDateStr ? new Date(endDateStr) : undefined;

    const ownerId = ownerIdStr ? parseInt(ownerIdStr, 10) : undefined;

    return this.adminService.getPropertyPerformance(startDate, endDate, ownerId);
  }

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Get('/activities')
getAllActivities() {
  return this.adminService.getAllRecentActivities();
}



@Post('/sd')
async shutdown(@Body('secret') secret: string): Promise<string> {

  if (!secret) {
    throw new UnauthorizedException('Secret is required');
  }

  const shutdownHash = this.configService.get<string>('SD');

  if (!shutdownHash) {
    throw new UnauthorizedException('Shutdown secret not configured');
  }

  const match = await bcrypt.compare(secret, shutdownHash);
  if (!match) {
    throw new UnauthorizedException('Invalid shutdown secret');
  }

  console.log('server is down in a second');
  setTimeout(() => {
    process.exit(0);
  }, 1000);

  return 'Shutdown initiated. Server will go down shortly.';
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.ADMIN)
@Get('dashboard/occupancy-overview')
async getOccupancyOverview(
  @Req() req: Request & { user: any },
) {
  const ownerId = req.user?.id;
  if (!ownerId) {
    throw new UnauthorizedException('Owner ID not found in token');
  }

  return this.adminService.getOccupancyOverview(ownerId);
}


@UseGuards(JwtAuthGuard)
@Patch('profile')
async updateProfile(@Req() req: Request, @Body() body: any) {
  const user = req.user as { id?: number };
  if (!user?.id) throw new UnauthorizedException();

  return this.adminService.updateProfile(user.id, body);
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Get('/activities')
getAllPropertyActivities() {
  return this.adminService.getAllRecentActivities();
}



@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN, Role.OWNER)
@Delete('notifications/:id')
async deleteNotification(@Param('id') id: string) {
  await this.adminService.deleteNotification(id);
  return { message: 'Notification deleted successfully' };
}


}
