import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessSetup } from './business-setup.entity';
import { CreateBusinessSetupDto } from './dto/create-business-setup.dto';

@Injectable()
export class BusinessSetupService {
  constructor(
    @InjectRepository(BusinessSetup)
    private readonly businessRepo: Repository<BusinessSetup>,
  ) {}

  async createOrUpdate(ownerId: number, dto: CreateBusinessSetupDto) {
    let setup = await this.businessRepo.findOne({ where: { ownerId } });

    if (setup) {
      Object.assign(setup, dto);
    } else {
      setup = this.businessRepo.create({ ownerId, ...dto });
    }

    return await this.businessRepo.save(setup);
  }

  async getByOwner(ownerId: number) {
    const setup = await this.businessRepo.findOne({ where: { ownerId } });
    if (!setup) {
      throw new NotFoundException(`Business setup not found for owner ${ownerId}`);
    }
    
    return setup;
  }
}
