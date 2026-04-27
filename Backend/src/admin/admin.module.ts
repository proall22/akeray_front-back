import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.services';
import { Admin } from './entities/admin.entity';
import { AuthModule } from 'src/auth/auth.module';
import { Owner } from 'src/owner/entities/owner.entity';
import { Property } from '../properties/entities/property.entity';
import { MaintenanceRequest } from '../tenant/maintenance/maintenance.entity';
import { Lease } from '../leases/lease.entity';
import { Payment } from '../payments/payment.entity';
import { PurchasePayment } from '../purchase/PurchasePayment.entity';
import { Notification } from '../notifications/notification.entity';
import { PropertyModule } from 'src/properties/properties.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Admin,
      Owner,
      Property,
     MaintenanceRequest,
      Lease,
      Payment,
      Notification,
      PurchasePayment,
    ]),
    forwardRef(() => AuthModule),PropertyModule, 
  ],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
