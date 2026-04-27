import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Patch,
  UseGuards,
  Req,Delete,
  UseInterceptors,UploadedFiles,Res,
  ParseUUIDPipe,UnauthorizedException,NotFoundException,ForbiddenException, BadRequestException,
} from '@nestjs/common';
import { createReadStream, existsSync } from 'fs';
import { Response } from 'express';
import { join } from 'path';
import { PurchasePaymentService } from './purchase-payment.service';
import { CreatePurchasePaymentDto } from './dto/create-purchase-payment.dto';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { PurchasePayment } from './PurchasePayment.entity';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { Role } from 'src/shared/enums/role.enum';
import { FilesInterceptor } from '@nestjs/platform-express';


@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.OWNER, Role.ADMIN, Role.TENANT) 
@Controller()
export class PurchasePaymentController {
  constructor(private readonly paymentService: PurchasePaymentService) {}
@Post('/purchase-payments')
@UseInterceptors(
  FilesInterceptor('uploadedDocuments', 5, {
    storage: diskStorage({
      destination: './uploads/purchase-documents',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        cb(null, `doc-${uniqueSuffix}${ext}`);
      },
    }),
    fileFilter: (req, file, cb) => {
      const allowedMimes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg',
        'image/png',
      ];
      if (!allowedMimes.includes(file.mimetype)) {
        return cb(
          new BadRequestException('Only PDF, DOC, DOCX, JPG, PNG files are allowed'),
          false,
        );
      }
      cb(null, true);
    },
    limits: { fileSize: 10 * 1024 * 1024 },
  }),
)
async create(
  @Body() dto: CreatePurchasePaymentDto,
  @UploadedFiles() uploadedDocuments: Express.Multer.File[],
): Promise<PurchasePayment> {
  if (uploadedDocuments && uploadedDocuments.length > 0) {
    (dto as any).uploadedDocuments = uploadedDocuments.map((file) => file.filename);
  }
  return this.paymentService.createPayment(dto);
}

@Get('tenant/my-requests')
async getMyRequests(@Req() req: any): Promise<PurchasePayment[]> {
  const tenantId = req.user?.id; 
  if (!tenantId) {
    throw new UnauthorizedException('Tenant not authenticated');
  }
  return this.paymentService.getPaymentsForTenant(tenantId);
}


@Get('tenant/my-requests/:id')
async getMyRequestById(
  @Req() req: any,
  @Param('id', new ParseUUIDPipe()) id: string,
): Promise<PurchasePayment> {
  const tenantId = req.user?.id;
  if (!tenantId) {
    throw new UnauthorizedException('Tenant not authenticated');
  }
    const payment = await this.paymentService.getPaymentByIdForTenant(id, tenantId);

  if (!payment) {
    throw new NotFoundException('Purchase payment not found or access denied');
  }

  return payment;
}
@Get('owner/purchase-payments')
@Roles(Role.OWNER)
async getMyPurchasePayments(@Req() req: any): Promise<PurchasePayment[]> {
  const ownerId = req.user?.id;
  if (!ownerId) {
    throw new UnauthorizedException('Owner not authenticated');
  }

  return this.paymentService.getPaymentsForOwner(ownerId);
}

@Get('/purchase-payments/:id')
@Roles(Role.OWNER, Role.ADMIN)
async getMyRequestsById(
  @Req() req: any,
  @Param('id', new ParseUUIDPipe()) id: string,
): Promise<PurchasePayment> {
  const user = req.user;
  if (!user) {
    throw new UnauthorizedException('User not authenticated');
  }

  let payment: PurchasePayment | null;
  if (user.role === Role.ADMIN) {
    payment = await this.paymentService.getPaymentById(id);
  } else if (user.role === Role.OWNER) {
    payment = await this.paymentService.getPaymentByIdForTenant(id, user.id);
  } else {
    throw new ForbiddenException('Access denied');
  }

  if (!payment) {
    throw new NotFoundException('Purchase payment not found or access denied');
  }

  return payment;
}

@Get('/purchase-payments/documents/:filename')
@Roles(Role.OWNER, Role.ADMIN, Role.TENANT)
async downloadUploadedDocument(
  @Param('filename') filename: string,
  @Res() res: Response,
) {
  const filePath = join(__dirname, '..', '..', 'uploads', 'purchase-documents', filename);
  if (!existsSync(filePath)) {
    throw new NotFoundException('Document not found');
  }

  res.set({
    'Content-Disposition': `inline; filename="${filename}"`,
  });

  const fileStream = createReadStream(filePath);
  fileStream.pipe(res);
}

 
  @Get(':saleId')
  async getBySale(
    @Param('saleId', new ParseUUIDPipe()) saleId: string,
  ): Promise<PurchasePayment[]> {
    return this.paymentService.getPaymentsBySale(saleId);
  }

@Patch('purchase-payments/:id/verify')
async verify(
  @Param('id', new ParseUUIDPipe()) id: string,
  @Body() body: { status: 'verified' | 'rejected'; rejectionReason?: string },
): Promise<PurchasePayment> {
  return this.paymentService.verifyPayment(id, body.status, body.rejectionReason);
}

@Patch('purchase-payments/:id')
@UseInterceptors(
  FilesInterceptor('uploadedDocuments', 5, {
    storage: diskStorage({
      destination: './uploads/purchase-documents',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        cb(null, `doc-${uniqueSuffix}${ext}`);
      },
    }),
    fileFilter: (req, file, cb) => {
      const allowedMimes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg',
        'image/png',
      ];
      if (!allowedMimes.includes(file.mimetype)) {
        return cb(new BadRequestException('Only PDF, DOC, DOCX, JPG, PNG files are allowed'), false);
      }
      cb(null, true);
    },
    limits: { fileSize: 10 * 1024 * 1024 },
  }),
)
@Roles(Role.TENANT)
async updatePurchasePayment(
  @Param('id', new ParseUUIDPipe()) id: string,
  @UploadedFiles() uploadedDocuments: Express.Multer.File[],
  @Body() dto: Partial<CreatePurchasePaymentDto>,
  @Req() req: any,
): Promise<PurchasePayment> {
  const tenantId = req.user?.id;
  if (!tenantId) {
    throw new UnauthorizedException('Tenant not authenticated');
  }

  dto.tenantId = tenantId;
  (dto as any).uploadedDocuments = uploadedDocuments.map(file => file.filename);

  return this.paymentService.updatePurchasePayment(id, dto);
}



  @Get('admin/purchase-payments')
@Roles(Role.ADMIN, Role.OWNER) 
async getAll(): Promise<PurchasePayment[]> {
  return this.paymentService.getAllPayments();
}
 @Delete('admin/purchase-payments/:id')
  @Roles(Role.ADMIN, Role.OWNER) 
  async deletePurchasePayment(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: any,
  ): Promise<{ message: string }> {
    const user = req.user;
    if (!user) {
      throw new UnauthorizedException('User not authenticated');
    }

    await this.paymentService.deletePayment(id);

    return { message: 'Purchase payment deleted successfully' };
  }

}
