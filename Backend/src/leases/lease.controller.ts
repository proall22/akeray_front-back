import { 
  Controller, Post, Body, Get, Param, Put, Delete, Req, UseGuards, 
  UnauthorizedException, ParseIntPipe, ValidationPipe, NotFoundException, BadRequestException
} from '@nestjs/common';
import { LeaseService } from './lease.service';
import { SignLeaseDto } from './dto/sign-lease.dto';
import { CreateLeaseDto } from './dto/create-lease.dto';
import { UpdateLeaseDto } from './dto/update-lease.dto';
import { Request } from 'express';
import { User } from '../iam/users/entities/user.entity';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { UnitsService } from '../units/units.service';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { Role } from 'src/shared/enums/role.enum';

interface AuthRequest extends Request {
  user?: User;
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class LeaseController {
  constructor(
    private readonly leaseService: LeaseService,
    private readonly unitService: UnitsService
  ) {}

  @Post('properties/:propertyId/units/:unitId/rental')
  async reqUnitLease(
    @Param('propertyId', ParseIntPipe) propertyId: number,
    @Param('unitId', ParseIntPipe) unitId: number,
    @Body(new ValidationPipe({ whitelist: true, transform: true })) dto: CreateLeaseDto,
    @Req() req: AuthRequest,
  ) {
    if (!req.user) throw new UnauthorizedException('User not authenticated');

    const leaseData = {
      propertyId,
      unitId,
      digitalSignature: dto.digitalSignature,
      startDate: dto.startDate,
      endDate: dto.endDate,
      rentAmount: dto.rentAmount,
      status: dto.status ?? 'pending',
    };

    return this.leaseService.createLease(leaseData, req.user);
  }

@Post('properties/:propertyId/units/:unitId/lease/sign')
async signUnitLease(
  @Param('propertyId', ParseIntPipe) propertyId: number,
  @Param('unitId', ParseIntPipe) unitId: number,
  @Body(new ValidationPipe({ whitelist: true, transform: true })) signLeaseDto: SignLeaseDto,
  @Req() req: AuthRequest,
) {
  if (!req.user) throw new UnauthorizedException();

  const lease = await this.leaseService.findByPropertyAndUnit(propertyId, unitId);
  if (!lease) throw new NotFoundException('Lease not found');

  const unit = await this.unitService.findById(unitId);
  if (!unit) throw new NotFoundException('Unit not found');
  if (unit.status === 'occupied') {
    throw new BadRequestException('Unit is already occupied');
  }

  if (signLeaseDto.paymentMethod !== undefined) lease.paymentMethod = signLeaseDto.paymentMethod;
  if (signLeaseDto.digitalSignature !== undefined) lease.digitalSignature = signLeaseDto.digitalSignature;
  lease.status = 'active';

  await this.leaseService.updateLease(lease.id, {
    paymentMethod: lease.paymentMethod,
    digitalSignature: lease.digitalSignature,
    status: lease.status,
  });

  await this.unitService.updateUnitStatus(unitId, 'occupied');

  // await this.leaseService.generateInvoiceAndPaymentForLease(lease);

  return {
    message: 'Lease signed successfully. Unit marked as occupied, invoice and payment created.',
    leaseId: lease.id,
    unitId,
    unitStatus: 'occupied',
  };
}



  @Post('properties/:propertyId/rental')
async reqStandaloneLease(
  @Param('propertyId', ParseIntPipe) propertyId: number,
  @Body(new ValidationPipe({ whitelist: true, transform: true })) dto: CreateLeaseDto,
  @Req() req: AuthRequest,
) {
  if (!req.user) throw new UnauthorizedException('User not authenticated');

  const leaseData = {
    propertyId,
    digitalSignature: dto.digitalSignature,
    startDate: dto.startDate,
    endDate: dto.endDate,
    rentAmount: dto.rentAmount,
    status: dto.status ?? 'pending',
  };

  return this.leaseService.createLease(leaseData, req.user);
}


  @Post('properties/:propertyId/lease/sign')
  async signStandaloneLease(
    @Param('propertyId', ParseIntPipe) propertyId: number,
    @Body(new ValidationPipe({ whitelist: true, transform: true })) signLeaseDto: SignLeaseDto,
    @Req() req: AuthRequest,
  ) {
    if (!req.user) throw new UnauthorizedException();

    const lease = await this.leaseService.findByProperty(propertyId);
    if (!lease) throw new NotFoundException('Lease not found');

    if (signLeaseDto.paymentMethod !== undefined) lease.paymentMethod = signLeaseDto.paymentMethod;
    if (signLeaseDto.digitalSignature !== undefined) lease.digitalSignature = signLeaseDto.digitalSignature;
    lease.status = 'active';

    await this.leaseService.updateLease(lease.id, {
      paymentMethod: lease.paymentMethod,
      digitalSignature: lease.digitalSignature,
      status: lease.status,
    });
 await this.leaseService.updateAvailability(propertyId, 'occupied');
    return {
      message: 'Lease signed successfully.',
      leaseId: lease.id,
      propertyId,
      status: 'active',
    };
  }

  @Get('properties/:propertyId/units/:unitId/lease')
  async getLeaseByPropertyAndUnit(
    @Param('propertyId', ParseIntPipe) propertyId: number,
    @Param('unitId', ParseIntPipe) unitId: number,
  ) {
    return this.leaseService.findByPropertyAndUnit(propertyId, unitId);
  }

  @Get('properties/:propertyId/lease')
  async getLeaseByProperty(@Param('propertyId', ParseIntPipe) propertyId: number) {
    return this.leaseService.findByProperty(propertyId);
  }

  @Get('admin/tenantswith')
  async getTenantsWithPropertyUnit() {
    return this.leaseService.getTenantsWithPropertyAndUnit();
  }

  @Get('admin/leases')
  async getAllLeases() {
    return this.leaseService.findAllLeases();
  }

  @UseGuards(JwtAuthGuard)
  @Get('tenant/leases')
  async getLeasesByTenant(@Req() req: Request & { user: any }) {
    const tenantId = req.user?.id;
    if (!tenantId) throw new NotFoundException('Tenant ID not found in token');
    return this.leaseService.findLeasesByTenant(tenantId);
  }

  @Get('owner/leases')
  @Roles(Role.OWNER, Role.ADMIN)
  async getLeasesByOwner(@Req() req: Request & { user: any }) {
    const ownerId = req.user?.id;
    if (!ownerId) throw new UnauthorizedException('Owner ID not found in token');
    return this.leaseService.findLeasesByOwner(ownerId);
  }

  @Get(':id')
  async getLeaseById(@Param('id') id: string) {
    const lease = await this.leaseService.findLeaseById(id);
    if (!lease) throw new NotFoundException(`Lease with id ${id} not found`);
    return lease;
  }

  @Delete(':id')
  async deleteLease(@Param('id', ParseIntPipe) id: number) {
    return this.leaseService.deleteLease(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Put('leases/:id/renew')
  async renewLease(
    @Param('id') id: string,
    @Body(new ValidationPipe({ whitelist: true, transform: true })) dto: UpdateLeaseDto,
    @Req() req: AuthRequest,
  ) {
    if (!req.user) throw new UnauthorizedException('User not authenticated');

    const updatedLease = await this.leaseService.renewLease(id, dto);

    return {
      message: 'Lease renewed successfully',
      lease: updatedLease,
    };
  }
}
