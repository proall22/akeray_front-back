import { Module } from '@nestjs/common';
import { InvoiceService } from './invoice.service';
import { InvoiceController } from './invoice.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Invoice } from './invoice.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { Owner } from '../owner/entities/owner.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Owner,Invoice, Tenant, Property, Unit])],
  controllers: [InvoiceController],
  providers: [InvoiceService],
})
export class InvoicesModule {}
