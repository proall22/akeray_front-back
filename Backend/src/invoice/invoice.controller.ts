import { Controller, Get, Param, Post, Body, Req, UseGuards, ParseIntPipe ,NotFoundException,UnauthorizedException,Delete} from '@nestjs/common';
import { InvoiceService } from './invoice.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { AuthGuard } from '@nestjs/passport'; 
import { Request } from 'express';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { Role } from 'src/shared/enums/role.enum';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}


  @Get('tenants')
  async getTenants(@Req() req: Request) {
    const ownerId = (req.user as any).id; 
    return this.invoiceService.getTenantsByOwner(ownerId);
  }
  @Roles(Role.OWNER, Role.ADMIN)
  @Post('invoices')
  async createInvoice(@Req() req: Request, @Body() dto: CreateInvoiceDto) {
    const ownerId = (req.user as any).id; 
    return this.invoiceService.createInvoice(ownerId, dto);
  }


  @Roles(Role.ADMIN)
@Get('admin/invoices')
async getAllInvoicesForAdmin() {
  return this.invoiceService.getAllInvoices(); 
}

@Roles(Role.ADMIN)
@Get('admin/invoices/:id')
async getAdminInvoiceById(@Param('id') invoiceId: string) {
  const invoice = await this.invoiceService.getInvoiceById(invoiceId);

  if (!invoice) {
    throw new NotFoundException(`Invoice with ID ${invoiceId} not found`);
  }

  return invoice;
}

@Roles(Role.OWNER, Role.ADMIN)
@Get('owner/invoices/:id')
async getOwnerInvoiceById(
  @Req() req: Request,
  @Param('id') invoiceId: string
) {
  const ownerId = (req.user as any).id;
  const invoice = await this.invoiceService.getInvoiceById(invoiceId);

  if (!invoice) {
    throw new NotFoundException(`Invoice ${invoiceId} not found`);
  }

  if (invoice.ownerId !== ownerId) {
    throw new UnauthorizedException('You cannot access this invoice');
  }

  return invoice;
}

@Get('owner/invoices')
async getOwnerInvoices(@Req() req: Request) {
  const ownerId = (req.user as any).id;
  return this.invoiceService.getInvoicesByOwner(ownerId);
}

@Roles(Role.TENANT)
  @Get('tenant/invoices')
  async getTenantInvoices(@Req() req: Request) {
    const tenantId = (req.user as any).id;
    return this.invoiceService.getInvoicesByTenant(tenantId);
  }
@Roles(Role.TENANT)
@Get('tenant/invoices/:id')
async getTenantInvoiceById(
  @Req() req: Request,
  @Param('id') invoiceId: string
) {
  const tenantId = (req.user as any).id;
  const invoice = await this.invoiceService.getInvoiceById(invoiceId);

  if (!invoice) {
    throw new NotFoundException(`Invoice ${invoiceId} not found`);
  }

  if (invoice.tenantId !== tenantId) {
    throw new UnauthorizedException('You cannot access this invoice');
  }

  return invoice;
}

@Delete('admin/invoices/:id')
@Roles(Role.ADMIN)
async deleteInvoice(@Param('id') id: string) {
  await this.invoiceService.deleteInvoice(id);
  return { message: 'Invoice deleted successfully' };
}

}
