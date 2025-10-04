import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BusinessSetup } from './business-setup.entity';
import { BusinessSetupService } from './business-setup.service';
import { BusinessSetupController } from './business-setup.controller';
import { Lease } from '../leases/lease.entity';
import { Sale } from 'src/sales/sales.entity';
import { Tenant } from '../tenant/entities/tenant.entity'; 
@Module({
  imports: [TypeOrmModule.forFeature([BusinessSetup,Lease,Sale,Tenant])],
  providers: [BusinessSetupService],
  controllers: [BusinessSetupController],
})
export class BusinessSetupModule {}
