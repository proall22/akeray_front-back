import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BusinessSetup } from './business-setup.entity';
import { BusinessSetupService } from './business-setup.service';
import { BusinessSetupController } from './business-setup.controller';

@Module({
  imports: [TypeOrmModule.forFeature([BusinessSetup])],
  providers: [BusinessSetupService],
  controllers: [BusinessSetupController],
})
export class BusinessSetupModule {}
