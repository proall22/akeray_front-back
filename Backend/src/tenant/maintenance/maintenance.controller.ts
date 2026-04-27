import {
  Controller,
  Post,
  Get,
  Req,
  Param,
  ParseIntPipe,
  Body,
  NotFoundException,
  UseGuards,Put,Query,Delete
} from '@nestjs/common';
import { MaintenanceRequestService } from './maintenance.service';
import { CreateMaintenanceRequestDto } from './dto/maintenance-request.dto';
import { UpdateMaintenanceRequestDto } from './dto/update-request.dto';
import { TenantService } from '../tenant.service';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Role } from 'src/shared/enums/role.enum';
import { Request } from 'express';

@Controller('')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MaintenanceRequestController {
  constructor(
    private readonly maintenanceService: MaintenanceRequestService,
    private readonly tenantService: TenantService,
  ) {}

@Post('maintenance')
async createMaintenance(@Body() dto: CreateMaintenanceRequestDto) {
  return this.maintenanceService.createMaintenanceRequest(dto);
}


  @Get('my-maintenance')
  async getMaintenanceRequestsByTenant(@Req() req: Request & { user: any }) {
    const tenantId = req.user?.id;
    if (!tenantId) throw new NotFoundException('Tenant ID not found in token');
    return this.maintenanceService.getRequestsByTenant(tenantId);
  }

@Get('tenant/maintenance')
async getMaintenanceRequests(
  @Req() req: Request & { user: any },
  @Query('propertyId') propertyId?: string,
  @Query('unitId') unitId?: string
) {
  const tenantId = req.user?.id;
  if (!tenantId) throw new NotFoundException('Tenant ID not found');

  return this.maintenanceService.findByTenantAndPropertyUnit(tenantId, propertyId, unitId);
}

@Get('admin/maintenance')
async getAllMaintenanceRequests() {
  return this.maintenanceService.findAllForAdmin();
}

@Roles(Role.OWNER)
@Get('owner/maintenance')
async getMaintenanceForOwner(@Req() req: Request & { user: any }) {
  const ownerId = req.user?.id;
  if (!ownerId) throw new NotFoundException('Owner ID not found in token');
  return this.maintenanceService.findByOwner(ownerId);
}

@Get('tenant/maintenance/:id')
async getMaintenanceByTenantAndId(
  @Param('id', ParseIntPipe) id: number,
  @Req() req: Request & { user: any }
) {
  const tenantId = req.user?.id;
  if (!tenantId) throw new NotFoundException('Tenant ID not found in token');

  const maintenance = await this.maintenanceService.findById(id);

  if (!maintenance) {
    throw new NotFoundException(`Maintenance request with id ${id} not found`);
  }

 
  if (maintenance.tenantId !== tenantId) {
    throw new NotFoundException(`Maintenance request does not belong to tenant`);
  }

  return maintenance;
}

@Roles(Role.OWNER)
@Get('owner/maintenance/:id')
async getMaintenanceByOwnerAndId(
  @Param('id', ParseIntPipe) id: number,
  @Req() req: Request & { user: any }
) {
  const ownerId = req.user?.id;
  if (!ownerId) throw new NotFoundException('Owner ID not found in token');

  const maintenance = await this.maintenanceService.findById(id);

  if (!maintenance) {
    throw new NotFoundException(`Maintenance request with id ${id} not found`);
  }

  if (maintenance.property?.owner?.id !== ownerId) {
    throw new NotFoundException(`Maintenance request does not belong to owner`);
  }

  return maintenance;
}

@Roles(Role.ADMIN)
@Get('admin/maintenance/:id')
async getMaintenanceByAdminAndId(
  @Param('id', ParseIntPipe) id: number
) {
  const maintenance = await this.maintenanceService.findById(id);

  if (!maintenance) {
    throw new NotFoundException(`Maintenance request with id ${id} not found`);
  }

  return maintenance;
}

 @Roles(Role.ADMIN, Role.TENANT) 
  @Put('admin/maintenance/:id')
  async updateMaintenanceRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMaintenanceRequestDto,
    @Req() req: Request & { user: any }
  ) {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    const maintenance = await this.maintenanceService.findById(id);
    if (!maintenance) {
      throw new NotFoundException(`Maintenance request with id ${id} not found`);
    }

    if (userRole === Role.TENANT && maintenance.tenantId !== userId) {
      throw new NotFoundException('You are not authorized to update this request');
    }
    if (userRole === Role.OWNER && maintenance.property?.owner?.id !== userId) {
      throw new NotFoundException('You are not authorized to update this request');
    }

    return this.maintenanceService.updateMaintenanceRequest(id, dto);
  }

   @Roles(Role.ADMIN, Role.TENANT,Role.OWNER) 
  @Put('tenant/maintenance/:id')
  async MaintenanceRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMaintenanceRequestDto,
    @Req() req: Request & { user: any }
  ) {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    const maintenance = await this.maintenanceService.findById(id);
    if (!maintenance) {
      throw new NotFoundException(`Maintenance request with id ${id} not found`);
    }

    if (userRole === Role.TENANT && maintenance.tenantId !== userId) {
      throw new NotFoundException('You are not authorized to update this request');
    }
    if (userRole === Role.OWNER && maintenance.property?.owner?.id !== userId) {
      throw new NotFoundException('You are not authorized to update this request');
    }

    return this.maintenanceService.updateMaintenanceRequest(id, dto);
  }

@Delete('admin/maintenance/:id')
@Roles(Role.ADMIN)
async deleteMaintenance(@Param('id', ParseIntPipe) id: number) {
  const maintenance = await this.maintenanceService.findById(id);
  if (!maintenance) {
    throw new NotFoundException(`Maintenance request with ID ${id} not found`);
  }
  await this.maintenanceService.delete(id);
  return { message: 'Maintenance request deleted successfully' };
}


}


