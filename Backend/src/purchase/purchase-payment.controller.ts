import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Patch,
  UseGuards,
  Req,
  ParseUUIDPipe,UnauthorizedException
} from '@nestjs/common';
import { PurchasePaymentService } from './purchase-payment.service';
import { CreatePurchasePaymentDto } from './dto/create-purchase-payment.dto';
import { PurchasePayment } from './PurchasePayment.entity';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { Role } from 'src/shared/enums/role.enum';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.ADMIN, Role.TENANT) 
@Controller('user/purchase-payments')
export class PurchasePaymentController {
  constructor(private readonly paymentService: PurchasePaymentService) {}

  @Post()
  async create(@Body() dto: CreatePurchasePaymentDto): Promise<PurchasePayment> {
    return this.paymentService.createPayment(dto);
  }

@Get('my-requests')
async getMyRequests(@Req() req: any): Promise<PurchasePayment[]> {
  const tenantId = req.user?.id; 
  if (!tenantId) {
    throw new UnauthorizedException('Tenant not authenticated');
  }
  return this.paymentService.getPaymentsForTenant(tenantId);
}
  @Get(':saleId')
  async getBySale(
    @Param('saleId', new ParseUUIDPipe()) saleId: string,
  ): Promise<PurchasePayment[]> {
    return this.paymentService.getPaymentsBySale(saleId);
  }

  @Patch(':id/verify')
  async verify(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body('status') status: 'verified' | 'rejected',
  ): Promise<PurchasePayment> {
    return this.paymentService.verifyPayment(id, status);
  }
  @Get()
@Roles(Role.ADMIN, Role.OWNER) // optional: restrict only to admins/owners
async getAll(): Promise<PurchasePayment[]> {
  return this.paymentService.getAllPayments();
}

}
