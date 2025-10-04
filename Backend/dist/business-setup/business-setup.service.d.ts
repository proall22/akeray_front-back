import { Repository } from 'typeorm';
import { BusinessSetup } from './business-setup.entity';
import { CreateBusinessSetupDto } from './dto/create-business-setup.dto';
import { Tenant } from '../tenant/entities/tenant.entity';
import { Lease } from '../leases/lease.entity';
import { Sale } from '../sales/sales.entity';
export declare class BusinessSetupService {
    private readonly businessRepo;
    private readonly tenantRepository;
    private readonly leaseRepository;
    private readonly salesRepository;
    constructor(businessRepo: Repository<BusinessSetup>, tenantRepository: Repository<Tenant>, leaseRepository: Repository<Lease>, salesRepository: Repository<Sale>);
    createOrUpdate(ownerId: number, dto: CreateBusinessSetupDto): Promise<BusinessSetup>;
    getBusinessSetupWithTenants(ownerId: number): Promise<{
        businessSetup: BusinessSetup;
        tenants: Tenant[];
    }>;
    getByOwner(ownerId: number): Promise<BusinessSetup>;
}
