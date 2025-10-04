import { SalesService } from './sales.service';
import { Sale } from './sales.entity';
import { CreateSaleDto } from './dto/create-sale.dto';
import { ConfirmSaleDto } from './dto/confirm-sale.dto';
export declare class SalesController {
    private readonly salesService;
    constructor(salesService: SalesService);
    create(createSaleDto: CreateSaleDto, req: any): Promise<Sale>;
    confirmSale(id: string, body: ConfirmSaleDto, files: {
        uploadedDocuments?: Express.Multer.File[];
    }): Promise<Sale>;
    getConfirmedSalesByTenant(req: any): Promise<Sale[]>;
    getConfirmedSalesByOwner(req: any): Promise<Sale[]>;
    findAll(): Promise<Sale[]>;
    findOne(id: string): Promise<Sale>;
    update(id: string, updateData: ConfirmSaleDto): Promise<Sale>;
    remove(id: string): Promise<void>;
}
