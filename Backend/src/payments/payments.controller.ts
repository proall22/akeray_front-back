import {
  Controller,
  Post,
  Body,
  Param,
  Get,Req,
  Delete,
  ParseIntPipe,
  UseGuards,
  BadRequestException,
  UseInterceptors,
  UploadedFiles,
  Request,
  UnauthorizedException,NotFoundException, Patch, ParseUUIDPipe
} from '@nestjs/common';

import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { Role } from 'src/shared/enums/role.enum'
import { FilesInterceptor } from '@nestjs/platform-express';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

@UseGuards(JwtAuthGuard, RolesGuard)
@Post('properties/:propertyId/units/:unitId/payment')
async createPayment(
  @Param('propertyId', ParseIntPipe) propertyId: number,
  @Param('unitId', ParseIntPipe) unitId: number,
  @Body() createPaymentDto: CreatePaymentDto,
  @Request() req  
) {
  const tenantId = req.user?.id; 

  if (!tenantId) {
    throw new BadRequestException('Invalid tenant ID from token');
  }

  createPaymentDto.tenantId = tenantId; 
  createPaymentDto.propertyId = propertyId;
  createPaymentDto.unitId = unitId;

  return this.paymentsService.createPayment(createPaymentDto);
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Post('properties/:propertyId/payment')
@UseInterceptors(FilesInterceptor('uploadedDocuments', 5)) 
async createStandalonePayment(
  @Param('propertyId', ParseIntPipe) propertyId: number,
  @UploadedFiles() uploadedDocuments: Express.Multer.File[], 
  @Body() createPaymentDto: CreatePaymentDto,
  @Request() req,
) {
  const tenantId = req.user?.id;

  if (!tenantId) {
    throw new BadRequestException('Invalid tenant ID from token');
  }

  createPaymentDto.tenantId = tenantId;
  createPaymentDto.propertyId = propertyId;
  (createPaymentDto as any).uploadedDocuments = uploadedDocuments;

  return this.paymentsService.createPayment(createPaymentDto);
}
@UseGuards(JwtAuthGuard, RolesGuard)
@Patch('payments/:paymentId')
@UseInterceptors(FilesInterceptor('uploadedDocuments', 5))
async updatePayment(
  @Param('paymentId') paymentId: string,
  @UploadedFiles() uploadedDocuments: Express.Multer.File[],
  @Body() updatePaymentDto: CreatePaymentDto, 
  @Request() req,
) {
  const tenantId = req.user?.id;

  if (!tenantId) {
    throw new BadRequestException('Invalid tenant ID from token');
  }

  updatePaymentDto.tenantId = tenantId;
  (updatePaymentDto as any).uploadedDocuments = uploadedDocuments;

  return this.paymentsService.updatePayment(paymentId, updatePaymentDto);
}


  @Get('admin/payments')
async getAllPayments() {
  return this.paymentsService.getAllPayments();
}

  @Get(':paymentId')
  async getPaymentById(@Param('paymentId') paymentId: string) {
    return this.paymentsService.getPaymentById(paymentId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.ADMIN)
@Get('/owner/payments/:paymentId')
async getOwnerPaymentById(@Param('paymentId') paymentId: string) {
  return this.paymentsService.getPaymentById(paymentId);
}

  @UseGuards(JwtAuthGuard, RolesGuard)
@Roles( Role.ADMIN)
@Get('/admin/payments/:paymentId')
async getAdminPaymentById(@Param('paymentId') paymentId: string) {
  return this.paymentsService.getPaymentById(paymentId);
}

  @UseGuards(JwtAuthGuard, RolesGuard)
@Roles( Role.OWNER, Role.ADMIN, Role.TENANT)
@Get('/tenant/payments/:paymentId')
async getTenantPaymentById(@Param('paymentId') paymentId: string) {
  return this.paymentsService.getPaymentById(paymentId);
}
 @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('tenant/payments')
  async getPaymentsByTenant(@Req() req: Request & { user: any }) {
    const tenantId = req.user?.id;
    console.log('Fetching payments for tenant:', tenantId);

    if (!tenantId) {
      throw new NotFoundException('Tenant ID not found in token');
    }

    return this.paymentsService.getPaymentsByTenant(tenantId);
  }

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN, Role.OWNER)
@Patch('payments/:id/verify')
async verifyPaymentRequest(
  @Param('id', new ParseUUIDPipe()) id: string,
  @Body() body: { status: 'paid' | 'rejected'; rejectionReason?: string },
) {
  return this.paymentsService.verifyPaymentRequest(id, body.status, body.rejectionReason);
}

 @UseGuards(JwtAuthGuard, RolesGuard)  
@Roles(Role.OWNER, Role.ADMIN)
@Get('owner/payments')
async getPaymentsByOwner(@Req() req: Request & { user: any }) {
  const ownerId = req.user?.id;

  if (!ownerId) {
    throw new UnauthorizedException('Owner ID not found in token');
  }

  return this.paymentsService.getPaymentsByOwner(ownerId);
}

@Get('/admin/payments/lease/:leaseId')
async getPaymentsByLeaseId(@Param('leaseId') leaseId: string) {
  return this.paymentsService.getPaymentsByLeaseId(leaseId);
}

@Get('/owner/payments/lease/:leaseId')
async getPaymentsByLease(@Param('leaseId') leaseId: string) {
  return this.paymentsService.getPaymentsByLeaseId(leaseId);
}

  @Delete(':paymentId')
  async deletePayment(@Param('paymentId') paymentId: string) {
    return this.paymentsService.deletePayment(paymentId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)  
@Roles(Role.OWNER, Role.ADMIN)
@Get('/owner/tenants/count')
async getTenantCount(@Req() req: Request & { user: any }) {
  const ownerId = req.user?.id;

  if (!ownerId) {
    throw new UnauthorizedException('Owner ID not found in token');
  }

  const count = await this.paymentsService.countTenantsByOwner(ownerId);
  return { count };
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.ADMIN)
@Get('owner/payment-summary')
async getPaymentSummary(@Req() req: Request & { user: any }) {
  const ownerId = req.user?.id;
  if (!ownerId) {
    throw new UnauthorizedException('Owner ID not found in token');
  }
  return this.paymentsService.getPaymentSummaryByOwner(ownerId);
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.TENANT)
@Get('tenant/payments/lease/:leaseId')
async getPaymentsByLeaseForTenant(
  @Param('leaseId') leaseId: string,
  @Req() req: Request & { user: any }
) {
  const tenantId = req.user?.id;

  if (!tenantId) {
    throw new UnauthorizedException('Tenant ID not found in token');
  }

  return this.paymentsService.getPaymentsByLeaseId(leaseId);
}

}
