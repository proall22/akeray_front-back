import { SalesService } from './sales.service';
import { Sale } from './sales.entity';
import { CreateSaleDto } from './dto/create-sale.dto';
declare class ConfirmSaleDto {
    agreeToTerms: boolean;
    digitalSignature: string;
    confirmDetails: boolean;
    uploadedDocuments?: string[];
}
export declare class SalesController {
    private readonly salesService;
    constructor(salesService: SalesService);
    create(createSaleDto: CreateSaleDto, req: any): Promise<Sale>;
    confirmSale(id: string, body: ConfirmSaleDto): Promise<Sale>;
    findAll(): Promise<Sale[]>;
    findOne(id: string): Promise<Sale>;
    update(id: string, updateData: Partial<CreateSaleDto>): Promise<Sale>;
    remove(id: string): Promise<void>;
}
export {};
