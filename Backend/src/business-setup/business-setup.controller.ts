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
  
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.ADMIN, Role.TENANT)
@Get('owner/business-setup')
async getSetup(@Req() req: Request) {
  const user = req.user as any;
  
  let ownerId: number;

  if (user.role === Role.TENANT) {
    const tenantId = user.id;
    const owner = await this.businessService.findOwnerByTenantId(tenantId);
    if (!owner) {
      throw new NotFoundException(`Owner not found for tenant ${tenantId}`);
    }
    ownerId = owner.id;
  } else {
    ownerId = user.id;
  }
  
  return this.businessService.getByOwner(ownerId);
}

}
