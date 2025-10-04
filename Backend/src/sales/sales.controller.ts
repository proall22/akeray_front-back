import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  UnauthorizedException,
  Req,
  Param,
  Delete,
  Patch,
  BadRequestException,
  NotFoundException,
   UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';

import { SalesService } from './sales.service';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { Sale } from './sales.entity';

import { CreateSaleDto } from './dto/create-sale.dto';
import { ConfirmSaleDto } from './dto/confirm-sale.dto';  

import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { Role } from 'src/shared/enums/role.enum';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.ADMIN, Role.TENANT)
@Controller()
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post('/user/sales')
  async create(@Body() createSaleDto: CreateSaleDto, @Req() req: any): Promise<Sale> {
    const tenantId = req.user?.id;
    if (!tenantId) {
      throw new UnauthorizedException('Tenant not authenticated');
    }

    const payload: CreateSaleDto = {
      ...createSaleDto,
      propertyId: Number(createSaleDto.propertyId),
      salePrice: Number(createSaleDto.salePrice),
      ...(createSaleDto.unitId ? { unitId: Number(createSaleDto.unitId) } : {}),
    };

    return this.salesService.createSale(payload, tenantId);
  }

@Patch('/user/sales/:id/confirm')
@UseInterceptors(
  FileFieldsInterceptor([
    { name: 'uploadedDocuments', maxCount: 10 }, 
  ]),
)
async confirmSale(
  @Param('id') id: string,
  @Body() body: ConfirmSaleDto,
  @UploadedFiles() files: { uploadedDocuments?: Express.Multer.File[] },
) {
  const { agreeToTerms, digitalSignature, confirmDetails } = body;

  if (!agreeToTerms || !digitalSignature || !confirmDetails) {
    throw new BadRequestException(
      'Please complete all required fields and agreements',
    );
  }

  if (!files?.uploadedDocuments || files.uploadedDocuments.length === 0) {
    throw new BadRequestException('Please upload at least one required document.');
  }

  return this.salesService.confirmSale(id, {
    agreeToTerms,
    digitalSignature,
    confirmDetails,
    uploadedDocuments: files.uploadedDocuments,
  });
}

  @Get('/user/sales/confirmed')
  @Roles(Role.TENANT)
  async getConfirmedSalesByTenant(@Req() req: any): Promise<Sale[]> {
    const tenantId = req.user?.id;
    if (!tenantId) {
      throw new UnauthorizedException('Tenant not authenticated');
    }

    return this.salesService.getSalesByTenantAndStatus(tenantId, 'confirmed');
  }

  @Get('/owner/sales/confirmed')
  @Roles(Role.OWNER)
  async getConfirmedSalesByOwner(@Req() req: any): Promise<Sale[]> {
    const ownerId = req.user?.id;
    if (!ownerId) {
      throw new UnauthorizedException('Owner not authenticated');
    }

    return this.salesService.getSalesByOwnerAndStatus(ownerId, 'confirmed');
  }

  @Get('/user/sales')
  async findAll(): Promise<Sale[]> {
    return this.salesService.getAllSales();
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<Sale> {
    return this.salesService.getSaleById(id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateData: ConfirmSaleDto): Promise<Sale> {
    return this.salesService.updateSale(id, updateData);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<void> {
    return this.salesService.deleteSale(id);
  }
}
