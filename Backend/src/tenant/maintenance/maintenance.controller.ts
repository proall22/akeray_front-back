import {
  Controller,
  Post,
  Get,
  Req,
  Param,
  ParseIntPipe,
  Body,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { MaintenanceRequestService } from './maintenance.service';
import { CreateMaintenanceRequestDto } from './dto/maintenance-request.dto';
import { TenantService } from '../tenant.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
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
    @Param('tenantId', ParseIntPipe) tenantId: number,
  ) {
    const tenant = await this.tenantService.findById(tenantId);
    if (!tenant) {
      throw new NotFoundException(`Tenant with id ${tenantId} not found`);
    }
    return this.maintenanceService.findByTenant(tenant);
  }

@Get('admin/maintenance')
async getAllMaintenanceRequests() {
  return this.maintenanceService.findAllForAdmin();
}

}


