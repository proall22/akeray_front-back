import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';
import { Sale } from './sales.entity';
import { Property } from '../properties/entities/property.entity'; 
import { Unit } from '../units/entities/unit.entity'; 
import { Tenant } from '../tenant/entities/tenant.entity';
import { InvoiceModule } from '../invoice/invoice.module'; 
import { PaymentsModule } from '../payments/payments.module'; 
import { PurchasePaymentModule } from '../purchase/PurchasePaymentModule';


@Module({
  imports: [
    TypeOrmModule.forFeature([Sale, Property, Unit,Tenant,]), 
     InvoiceModule, 
     PaymentsModule,
     PurchasePaymentModule,
  ],
  controllers: [SalesController],
  providers: [SalesService],
})
export class SalesModule {}
