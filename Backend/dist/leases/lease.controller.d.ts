import { LeaseService } from './lease.service';
import { SignLeaseDto } from './dto/sign-lease.dto';
import { CreateLeaseDto } from './dto/create-lease.dto';
import { UpdateLeaseDto } from './dto/update-lease.dto';
import { Request } from 'express';
import { User } from '../iam/users/entities/user.entity';
import { UnitsService } from '../units/units.service';
interface AuthRequest extends Request {
    user?: User;
}
export declare class LeaseController {
    private readonly leaseService;
    private readonly unitService;
    constructor(leaseService: LeaseService, unitService: UnitsService);
    reqUnitLease(propertyId: number, unitId: number, dto: CreateLeaseDto, req: AuthRequest): Promise<import("./lease.entity").Lease>;
    signUnitLease(propertyId: number, unitId: number, signLeaseDto: SignLeaseDto, req: AuthRequest): Promise<{
        message: string;
        leaseId: string;
        unitId: number;
        unitStatus: string;
    }>;
    reqStandaloneLease(propertyId: number, dto: CreateLeaseDto, req: AuthRequest): Promise<import("./lease.entity").Lease>;
    signStandaloneLease(propertyId: number, signLeaseDto: SignLeaseDto, req: AuthRequest): Promise<{
        message: string;
        leaseId: string;
        propertyId: number;
        status: string;
    }>;
    getLeaseByPropertyAndUnit(propertyId: number, unitId: number): Promise<import("./lease.entity").Lease | null>;
    getLeaseByProperty(propertyId: number): Promise<import("./lease.entity").Lease>;
    getTenantsWithPropertyUnit(): Promise<{
        tenantId: number;
        tenantFirstName: string | null;
        tenantLastName: string | null;
        propertyId: number;
        unitId: number;
    }[]>;
    getAllLeases(): Promise<import("./lease.entity").Lease[]>;
    getLeasesByTenant(req: Request & {
        user: any;
    }): Promise<import("./lease.entity").Lease[]>;
    getLeasesByOwner(req: Request & {
        user: any;
    }): Promise<import("./lease.entity").Lease[]>;
    getLeaseById(id: string): Promise<import("./lease.entity").Lease>;
    deleteLease(id: number): Promise<void>;
    renewLease(id: string, dto: UpdateLeaseDto, req: AuthRequest): Promise<{
        message: string;
        lease: import("./lease.entity").Lease;
    }>;
}
export {};
