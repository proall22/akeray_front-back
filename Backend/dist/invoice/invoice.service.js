"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const invoice_entity_1 = require("./invoice.entity");
const tenant_entity_1 = require("../tenant/entities/tenant.entity");
const property_entity_1 = require("../properties/entities/property.entity");
const unit_entity_1 = require("../units/entities/unit.entity");
const owner_entity_1 = require("../owner/entities/owner.entity");
const lease_entity_1 = require("../leases/lease.entity");
let InvoiceService = class InvoiceService {
    invoiceRepo;
    tenantRepo;
    ownerRepo;
    propertyRepo;
    unitRepo;
    leaseRepo;
    constructor(invoiceRepo, tenantRepo, ownerRepo, propertyRepo, unitRepo, leaseRepo) {
        this.invoiceRepo = invoiceRepo;
        this.tenantRepo = tenantRepo;
        this.ownerRepo = ownerRepo;
        this.propertyRepo = propertyRepo;
        this.unitRepo = unitRepo;
        this.leaseRepo = leaseRepo;
    }
    async getTenantsByOwner(ownerId) {
        const tenants = await this.tenantRepo.find({
            relations: ['leases', 'leases.property', 'leases.unit'],
            where: { leases: { property: { ownerId } } },
        });
        if (!tenants.length) {
            throw new common_1.NotFoundException(`No tenants found for owner ${ownerId}`);
        }
        return tenants.map((t) => ({
            id: t.id,
            firstname: t.firstname,
            lastname: t.lastname,
            email: t.email,
            phone: t.phone,
            leases: t.leases.map((l) => ({
                leaseId: l.id,
                property: { id: l.property.id, name: l.property.name },
                unit: l.unit ? { id: l.unit.id, number: l.unit.unitNumber } : null,
                startDate: l.startDate,
                endDate: l.endDate,
                rentAmount: l.rentAmount,
            })),
        }));
    }
    async createInvoice(ownerId, data) {
        if (!ownerId) {
            throw new Error('OwnerId must be provided');
        }
        const tenant = await this.tenantRepo.findOne({ where: { id: data.tenantId } });
        if (!tenant) {
            throw new common_1.NotFoundException(`Tenant with ID ${data.tenantId} not found`);
        }
        const property = await this.propertyRepo.findOne({ where: { id: data.propertyId }, relations: ['owner'] });
        if (!property) {
            throw new common_1.NotFoundException(`Property with ID ${data.propertyId} not found`);
        }
        if (!property.owner || property.owner.id !== ownerId) {
            throw new Error('Owner ID does not match property owner');
        }
        let unit = null;
        if (data.unitId) {
            unit = await this.unitRepo.findOne({ where: { id: data.unitId } });
            if (!unit) {
                throw new common_1.NotFoundException(`Unit with ID ${data.unitId} not found`);
            }
        }
        const amount = Number(data.amount);
        const vatAmount = data.vatIncluded ? amount * 0.15 : 0;
        const totalAmount = data.vatIncluded ? amount + vatAmount : amount;
        const invoice = {
            tenantId: data.tenantId,
            propertyId: data.propertyId,
            unitId: data.unitId ?? undefined,
            ownerId,
            unitNumber: unit?.unitNumber ?? undefined,
            invoiceType: data.invoiceType,
            status: data.status,
            amount,
            description: data.description ?? '',
            notes: data.notes ?? '',
            sendImmediately: data.sendImmediately ?? false,
            dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
            vatAmount,
            totalAmount,
        };
        return await this.invoiceRepo.save(this.invoiceRepo.create(invoice));
    }
    async getAllInvoices() {
        const invoices = await this.invoiceRepo.find({
            relations: ['tenant', 'property', 'property.owner', 'unit', 'owner'],
            order: { createdAt: 'DESC' },
        });
        return invoices;
    }
    async findInvoiceByLease(leaseId) {
        const lease = await this.leaseRepo.findOne({ where: { id: leaseId } });
        if (!lease) {
            throw new common_1.NotFoundException(`Lease with ID ${leaseId} not found`);
        }
        const whereCondition = {
            tenantId: lease.tenantId,
            propertyId: lease.propertyId,
            unitId: lease.unitId === null ? (0, typeorm_2.IsNull)() : lease.unitId,
        };
        const invoice = await this.invoiceRepo.findOne({ where: whereCondition });
        if (!invoice) {
            throw new common_1.NotFoundException(`Invoice for lease ${leaseId} not found`);
        }
        return invoice;
    }
    async getInvoiceById(invoiceId) {
        const invoice = await this.invoiceRepo.findOne({
            where: { id: invoiceId },
            relations: ['tenant', 'property', 'unit', 'owner'],
        });
        if (!invoice) {
            throw new common_1.NotFoundException(`Invoice ${invoiceId} not found`);
        }
        return invoice;
    }
    async getInvoicesByOwner(ownerId) {
        const invoices = await this.invoiceRepo.find({
            where: { ownerId },
            relations: ['tenant', 'property', 'unit', 'owner'],
            order: { createdAt: 'DESC' },
        });
        if (!invoices.length) {
            throw new common_1.NotFoundException(`No invoices found for owner ${ownerId}`);
        }
        return invoices;
    }
    async getOwnerById(ownerId) {
        const owner = await this.ownerRepo.findOne({ where: { id: ownerId } });
        if (!owner) {
            throw new common_1.NotFoundException(`Owner with ID ${ownerId} not found`);
        }
        return owner;
    }
    async getInvoicesByTenant(tenantId) {
        return this.invoiceRepo.find({
            where: { tenantId },
            relations: ['tenant', 'property', 'property.owner', 'unit', 'owner'],
        });
    }
    async deleteInvoice(invoiceId) {
        const result = await this.invoiceRepo.delete(invoiceId);
        if (result.affected === 0) {
            throw new common_1.NotFoundException(`Invoice with ID ${invoiceId} not found`);
        }
    }
};
exports.InvoiceService = InvoiceService;
exports.InvoiceService = InvoiceService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(invoice_entity_1.Invoice)),
    __param(1, (0, typeorm_1.InjectRepository)(tenant_entity_1.Tenant)),
    __param(2, (0, typeorm_1.InjectRepository)(owner_entity_1.Owner)),
    __param(3, (0, typeorm_1.InjectRepository)(property_entity_1.Property)),
    __param(4, (0, typeorm_1.InjectRepository)(unit_entity_1.Unit)),
    __param(5, (0, typeorm_1.InjectRepository)(lease_entity_1.Lease)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], InvoiceService);
//# sourceMappingURL=invoice.service.js.map