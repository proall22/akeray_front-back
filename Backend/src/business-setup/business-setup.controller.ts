import { Controller, Post, Get, Req, Body, UseGuards ,NotFoundException} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { Role } from 'src/shared/enums/role.enum';
import { BusinessSetupService } from './business-setup.service';
import { CreateBusinessSetupDto } from './dto/create-business-setup.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()  
export class BusinessSetupController {
  constructor(private readonly businessService: BusinessSetupService) {}

  @Roles(Role.OWNER, Role.ADMIN)
  @Post('owner/business-setup')
  async createOrUpdate(@Req() req: Request, @Body() dto: CreateBusinessSetupDto) {
    const ownerId = (req.user as any).id;
    return this.businessService.createOrUpdate(ownerId, dto);
  }
  
@Get('owner/business-setup')
@Roles(Role.OWNER, Role.ADMIN)
async getSetup(@Req() req: Request) {
  const ownerId = (req.user as any).id;
  return this.businessService.getByOwner(ownerId);
}


@Roles(Role.TENANT)
@Get('tenant/business-setup')
async getSetupForTenant(@Req() req: Request) {
  const tenantId = (req.user as any).id;

  const result = await this.businessService.getBusinessSetupWithTenants(tenantId);

  if (!result?.businessSetup) {
    throw new NotFoundException(`Business setup not found for tenant ${tenantId}`);
  }

  return result.businessSetup;
}


}
