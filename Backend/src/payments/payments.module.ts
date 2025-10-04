import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { Payment } from './payment.entity';
import { Property } from '../properties/entities/property.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Lease } from '../leases/lease.entity';
import { Invoice } from '../invoice/invoice.entity';
import { InvoiceModule } from '../invoice/invoice.module';
//import { LeaseModule } from '../leases/lease.module'; 
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    TypeOrmModule.forFeature([Payment, Tenant, Lease, Property, Invoice]),
      ScheduleModule,
    forwardRef(() => InvoiceModule),  
   // forwardRef(() => LeaseModule),    
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
   exports: [PaymentsService, TypeOrmModule,], 
})
export class PaymentsModule {}
