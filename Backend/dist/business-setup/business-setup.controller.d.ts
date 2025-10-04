import { Request } from 'express';
import { BusinessSetupService } from './business-setup.service';
import { CreateBusinessSetupDto } from './dto/create-business-setup.dto';
export declare class BusinessSetupController {
    private readonly businessService;
    constructor(businessService: BusinessSetupService);
    createOrUpdate(req: Request, dto: CreateBusinessSetupDto): Promise<import("./business-setup.entity").BusinessSetup>;
    getSetup(req: Request): Promise<import("./business-setup.entity").BusinessSetup>;
    getSetupForTenant(req: Request): Promise<import("./business-setup.entity").BusinessSetup>;
}
