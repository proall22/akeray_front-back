import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lease } from './lease.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { LeaseService } from './lease.service';
import { LeaseController } from './lease.controller';
import { UnitsModule } from '../units/units.module';
import { PaymentsModule } from '../payments/payments.module';
import { InvoiceModule } from '../invoice/invoice.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Lease, Tenant, Property, Unit]),
    UnitsModule,
    forwardRef(() => InvoiceModule), 
     forwardRef(() => PaymentsModule),
  ],
  providers: [LeaseService],
  controllers: [LeaseController],
  exports: [LeaseService],
})
export class LeaseModule {}
