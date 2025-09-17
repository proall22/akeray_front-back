import {
  Controller,
  Get,
  Req,
  UseGuards,
  Body,
  UnauthorizedException,
  Query,
  Post,
} from '@nestjs/common';
  import * as bcrypt from 'bcrypt';
import { AdminService } from './admin.services';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { Request } from 'express';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { Role } from 'src/shared/enums/role.enum';
import { ConfigService } from '@nestjs/config';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly configService: ConfigService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getProfile(@Req() req: Request) {
    const user = req.user as { id?: number };
    if (!user?.id) throw new UnauthorizedException();

    return this.adminService.getProfile(user.id);
  }
  
  @UseGuards(JwtAuthGuard)
  @Get('property-performance')
  async getPropertyPerformanceAdmin(
    @Req() req: Request & { user: any },
    @Query('startDate') startDateStr?: string,
    @Query('endDate') endDateStr?: string,
    @Query('ownerId') ownerIdStr?: string, // optional for admin
  ) {
    const adminId = req.user?.id;
    if (!adminId) throw new UnauthorizedException('Admin ID not found in token');

    // parse dates safely
    const startDate = startDateStr ? new Date(startDateStr) : undefined;
    const endDate = endDateStr ? new Date(endDateStr) : undefined;

    // optional filtering by owner
    const ownerId = ownerIdStr ? parseInt(ownerIdStr, 10) : undefined;

    return this.adminService.getPropertyPerformance(startDate, endDate, ownerId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  @Get('activities')
  getAdminActivities(@Req() req: Request & { user: any }) {
    const ownerId = req.user?.id;
    if (!ownerId) {
      throw new UnauthorizedException('Owner ID not found in token');
    }
    return this.adminService.getRecentActivities(ownerId);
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
@Get('dashboard/recent-activities')
async getDashboardRecentActivities(
  @Req() req: Request & { user: any },
  @Query('limit') limitStr?: string,
) {
  const ownerId = req.user?.id;
  if (!ownerId) {
    throw new UnauthorizedException('Owner ID not found in token');
  }

  const limit = limitStr ? parseInt(limitStr, 10) : 10;

  return this.adminService.getRecentActivities(ownerId, limit);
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


}
