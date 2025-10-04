import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PurchasePayment } from './PurchasePayment.entity';
import { Sale } from 'src/sales/sales.entity';
import { Property } from 'src/properties/entities/property.entity';
import { Unit } from 'src/units/entities/unit.entity';
import { PurchasePaymentService } from './purchase-payment.service';
import { PurchasePaymentController } from './purchase-payment.controller';
import { Invoice } from 'src/invoice/invoice.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([PurchasePayment, Sale, Property, Unit,Invoice]), 
  ],
  providers: [PurchasePaymentService],
  controllers: [PurchasePaymentController],
  exports: [PurchasePaymentService],
})
export class PurchasePaymentModule {}
