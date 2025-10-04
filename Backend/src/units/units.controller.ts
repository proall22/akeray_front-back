import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  UseGuards,
  Req,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { UnitsService } from './units.service';
import { CreateUnitDto } from './dto/create-unit.dto';
import { UpdateUnitDto } from './dto/update-unit.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/shared/decorators/roles.decorator';
import { Role } from 'src/shared/enums/role.enum';
import { Request } from 'express';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('properties/:propertyId/units')
@Roles(Role.ADMIN, Role.OWNER, Role.TENANT)
export class UnitsController {
  constructor(private readonly unitsService: UnitsService) {}

  @Post()
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'unitImages', maxCount: 10 }], {
      storage: diskStorage({
        destination: './uploads/units',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png)$/)) {
          return cb(new Error('Only image files are allowed!'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    }),
  )
  async createUnit(
    @Param('propertyId', ParseIntPipe) propertyId: number,
    @Body() dto: CreateUnitDto,
    @UploadedFiles() files: { unitImages?: Express.Multer.File[] },
    @Req() req: Request & { user: any },
  ) {
    const images = files?.unitImages ?? [];
    if (images.length) {
      dto.images = images.map(file => `/uploads/units/${file.filename}`);
    }

    console.log('Authenticated User:', req.user);

    const unit = await this.unitsService.createUnit(propertyId, dto);
    return { message: 'Unit created successfully', unit };
  }

  @Post('upload')
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'files', maxCount: 5 }], {
      storage: diskStorage({
        destination: './uploads/units',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png)$/)) {
          return cb(new Error('Only image files are allowed!'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  @Roles(Role.ADMIN, Role.OWNER)
  async uploadUnitImages(
    @Param('propertyId', ParseIntPipe) propertyId: number,
    @UploadedFiles() files: { files?: Express.Multer.File[] },
  ) {
    return (
      files.files?.map(file => ({
        filename: file.filename,
        url: `/uploads/units/${file.filename}`,
      })) || []
    );
  }

  @Get()
  async getUnits(@Param('propertyId', ParseIntPipe) propertyId: number) {
    return this.unitsService.getUnitsByProperty(propertyId);
  }

  @Get(':id')
  async getUnit(
    @Param('propertyId', ParseIntPipe) propertyId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.unitsService.getUnitById(id);
  }

  @Put(':id')
  async updateUnit(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUnitDto,
  ) {
    return this.unitsService.updateUnit(id, dto);
  }

  @Delete(':id')
  async deleteUnit(@Param('id', ParseIntPipe) id: number) {
    await this.unitsService.deleteUnit(id);
    return { message: 'Unit deleted successfully' };
  }

  @Get(':id/owner')
  async getOwner(
    @Param('propertyId', ParseIntPipe) propertyId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.unitsService.getOwnerByUnitId(id);
  }
}
