import { Module } from '@nestjs/common';
import { MailModule } from 'src/auth/email/mail.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OwnerService } from './owner.service';
import { OwnerController } from './owner.controller'; 
import { Owner } from './entities/owner.entity';
import { MaintenanceRequest } from '../tenant/maintenance/maintenance.entity';
import { Property } from '../properties/entities/property.entity';
import { Lease } from '../leases/lease.entity'; 
import { PurchasePayment } from '../purchase/PurchasePayment.entity';
import { Payment } from '../payments/payment.entity'; 
import { Invoice } from '../invoice/invoice.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Owner, MaintenanceRequest, Property,Lease, 
      Payment,Invoice,PurchasePayment]),
    MailModule,
  ],
  controllers: [OwnerController], 
  providers: [OwnerService],
  exports: [OwnerService],
})
export class OwnerModule {}
