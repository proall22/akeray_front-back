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
} from '@nestjs/common';
import { SalesService } from './sales.service';
import { Sale } from './sales.entity';
import { CreateSaleDto } from './dto/create-sale.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { Role } from 'src/shared/enums/role.enum';

class ConfirmSaleDto {
  agreeToTerms: boolean;
  digitalSignature: string;
  confirmDetails: boolean;
  uploadedDocuments?: string[];
}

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

  @Post('/user/sales/:id/confirm')
  async confirmSale(@Param('id') id: string, @Body() body: ConfirmSaleDto): Promise<Sale> {
    const sale = await this.salesService.getSaleById(id);

    if (!sale) {
      throw new NotFoundException('Sale not found');
    }

    if (sale.status !== 'pending') {
      throw new BadRequestException('This unit is already occupied or sold');
    }

    return this.salesService.updateSale(id, {
      status: 'confirmed',
      agreeToTerms: body.agreeToTerms,
      digitalSignature: body.digitalSignature,
      confirmDetails: body.confirmDetails,
      uploadedDocuments: body.uploadedDocuments,
    });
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
  async update(@Param('id') id: string, @Body() updateData: Partial<CreateSaleDto>): Promise<Sale> {
    return this.salesService.updateSale(id, updateData);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<void> {
    return this.salesService.deleteSale(id);
  }
  
}
