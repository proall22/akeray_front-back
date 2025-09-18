import { Repository } from 'typeorm';
import { BusinessSetup } from './business-setup.entity';
import { CreateBusinessSetupDto } from './dto/create-business-setup.dto';
import { Lease } from '../leases/lease.entity';
export declare class BusinessSetupService {
    private readonly businessRepo;
    private readonly leaseRepository;
    constructor(businessRepo: Repository<BusinessSetup>, leaseRepository: Repository<Lease>);
    createOrUpdate(ownerId: number, dto: CreateBusinessSetupDto): Promise<BusinessSetup>;
    findOwnerByTenantId(tenantId: number): Promise<import("../owner/entities/owner.entity").Owner | null>;
    getByOwner(ownerId: number): Promise<BusinessSetup>;
}
