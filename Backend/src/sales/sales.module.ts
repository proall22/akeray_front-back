import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';
import { Sale } from './sales.entity';
import { Property } from '../properties/entities/property.entity'; 
import { Unit } from '../units/entities/unit.entity'; 
import { Tenant } from '../tenant/entities/tenant.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Sale, Property, Unit,Tenant,]), 
  ],
  controllers: [SalesController],
  providers: [SalesService],
})
export class SalesModule {}
