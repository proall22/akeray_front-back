import { Repository } from 'typeorm';
import { BusinessSetup } from './business-setup.entity';
import { CreateBusinessSetupDto } from './dto/create-business-setup.dto';
export declare class BusinessSetupService {
    private readonly businessRepo;
    constructor(businessRepo: Repository<BusinessSetup>);
    createOrUpdate(ownerId: number, dto: CreateBusinessSetupDto): Promise<BusinessSetup>;
    getByOwner(ownerId: number): Promise<BusinessSetup>;
}
