import { Repository } from 'typeorm';
import { Sale } from './sales.entity';
import { CreateSaleDto } from './dto/create-sale.dto';
import { Property } from '../properties/entities/property.entity';
import { Unit } from '../units/entities/unit.entity';
import { Tenant } from '../tenant/entities/tenant.entity';
export declare class SalesService {
    private readonly salesRepository;
    private readonly propertyRepository;
    private readonly unitRepository;
    private readonly tenantRepository;
    constructor(salesRepository: Repository<Sale>, propertyRepository: Repository<Property>, unitRepository: Repository<Unit>, tenantRepository: Repository<Tenant>);
    createSale(createSaleDto: CreateSaleDto, tenantId: string): Promise<Sale>;
    getAllSales(): Promise<Sale[]>;
    getSaleById(id: string): Promise<Sale>;
    updateSale(id: string, updateData: Partial<CreateSaleDto>): Promise<Sale>;
    deleteSale(id: string): Promise<void>;
    getSalesByTenant(tenantId: string): Promise<Sale[]>;
}
