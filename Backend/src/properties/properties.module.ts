import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Property } from './entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { Owner } from 'src/owner/entities/owner.entity';
import { Admin } from 'src/admin/entities/admin.entity';
import { Tenant } from '../tenant/entities/tenant.entity';

import { UsersModule } from 'src/iam/users/users.module';
import { TenantModule } from '../tenant/tenant.module';

import { PropertiesController } from './properties.controller';
import { PublicPropertiesController } from './public-properties.controller';
import { OwnerPropertiesService } from './properties.service';
import { Lease } from '../leases/lease.entity';
import { Payment } from '../payments/payment.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Property, Unit, Owner, Admin, Tenant, Lease, Payment]),
    UsersModule,
    TenantModule,
  ],
  controllers: [PropertiesController, PublicPropertiesController],
  providers: [OwnerPropertiesService],
  exports: [OwnerPropertiesService],
})
export class PropertyModule { }
