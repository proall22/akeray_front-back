import { OwnerService } from './owner.service';
import { CreateOwnerDto } from './dto/create-owner.dto';
import { UpdateOwnerDto } from './dto/UpdateOwnerDto.dto';
import { AccountStatus } from 'src/iam/users/enums/account-status.enum';
import { CreatePropertyDto } from '../properties/dto/create-property.dto';
import { Owner } from 'src/owner/entities/owner.entity';
import { Request, Response } from 'express';
import { MailService } from 'src/auth/email/mail.service';
export declare class OwnerController {
    private readonly ownerService;
    private readonly mailService;
    constructor(ownerService: OwnerService, mailService: MailService);
    private readonly service;
    registerOwner(dto: CreateOwnerDto, file: Express.Multer.File): Promise<{
        message: string;
        owner: Owner;
    }>;
    getPendingOwners(): Promise<Owner[]>;
    getAllOwners(): Promise<Owner[]>;
    verifyOwner(id: number): Promise<{
        message: string;
        ownerId?: undefined;
        status?: undefined;
    } | {
        message: string;
        ownerId: number;
        status: AccountStatus;
    }>;
    createProperty(dto: CreatePropertyDto, req: Request & {
        user: any;
    }): Promise<{
        message: string;
        property: import("../properties/entities/property.entity").Property;
    }>;
    rejectOwner(id: number): Promise<{
        message: string;
        ownerId: number;
        status: AccountStatus;
    }>;
    deleteOwner(id: number): Promise<{
        message: string;
    }>;
    getOwnershipProof(filename: string, res: Response): Promise<void>;
    getMaintenanceNotifications(req: Request & {
        user: any;
    }): Promise<{
        id: number;
        title: string;
        message: string;
        date: Date;
        type: string;
        priority: import("../tenant/maintenance/maintenance.entity").Priority;
        status: string;
        property: string;
    }[]>;
    getPropertyActivities(req: Request & {
        user: any;
    }): Promise<({
        id: string;
        type: string;
        message: string;
        date: string;
        status: "pending" | "rejected" | "unpaid" | "verified" | "paid" | "overdue";
        amount: string;
        tenantName: string;
    } | {
        id: number;
        type: string;
        message: string;
        date: string;
        priority: import("../tenant/maintenance/maintenance.entity").Priority;
        status: string;
        tenantName: string;
        property: string;
        unit: string;
    } | {
        id: string;
        type: string;
        message: string;
        date: string;
        status: string;
        priority: string;
        recipient: string;
    })[]>;
    getPropertyPerformance(req: Request & {
        user: any;
    }): Promise<{
        property: string;
        revenue: number;
        occupancy: number;
        trend: string;
        totalUnits: number;
        pricePerUnit: number;
        units: {
            id: number;
            monthlyRent: number;
        }[];
    }[]>;
    updateOwnerProfile(req: Request & {
        user: any;
    }, updateData: UpdateOwnerDto): Promise<{
        message: string;
        updated: Owner;
    }>;
    uploadProfileImage(file: Express.Multer.File, req: Request & {
        user: {
            id: number;
        };
    }): Promise<{
        message: string;
        profileImageUrl: string;
        owner: Owner;
    }>;
    getOwnerProfile(req: Request & {
        user: any;
    }): Promise<{
        profileImage: string | null;
        id: number;
        firstname: string;
        lastname: string;
        idNumber: string;
        phone: string;
        email: string;
        password: string;
        location: string;
        city: string;
        googleMapLink: string;
        agreementsAccepted: boolean;
        ownershipProofUrl?: string;
        role: string;
        invoices: import("../invoice/invoice.entity").Invoice[];
        verified: boolean;
        emergencyContact?: string;
        emergencyPhone?: string;
        rejectionReason?: string;
        status: AccountStatus;
        refreshToken?: string;
        properties: import("../properties/entities/property.entity").Property[];
        user?: import("../iam/users/entities/user.entity").User;
        userId?: number;
        units: import("../units/entities/unit.entity").Unit[];
        createdAt: Date;
        updatedAt: Date;
    }>;
    getOwnerById(id: number): Promise<Owner>;
}
