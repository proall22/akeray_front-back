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
Object.defineProperty(exports, "__esModule", { value: true });
exports.Sale = void 0;
const typeorm_1 = require("typeorm");
const property_entity_1 = require("../properties/entities/property.entity");
const unit_entity_1 = require("../units/entities/unit.entity");
const PurchasePayment_entity_1 = require("../purchase/PurchasePayment.entity");
const tenant_entity_1 = require("../tenant/entities/tenant.entity");
let Sale = class Sale {
    id;
    propertyId;
    unitId;
    property;
    unit;
    salePrice;
    totalCost;
    fullName;
    phone;
    email;
    occupation;
    monthlyIncome;
    downPayment;
    financingType;
    bankName;
    loanAmount;
    intendedUse;
    moveInDate;
    emergencyContactName;
    emergencyContactPhone;
    emergencyContactRelation;
    additionalRequests;
    agreeToTerms;
    agreeToInspection;
    purchaseType;
    status;
    createdAt;
    agreement;
    get registrationFee() {
        return this.agreement?.registrationFee ?? 0;
    }
    get legalFee() {
        return this.agreement?.legalFee ?? 0;
    }
    get titleTransferFee() {
        return this.agreement?.titleTransferFee ?? 0;
    }
    payments;
    setAgreement() {
        const closingDate = new Date();
        closingDate.setDate(closingDate.getDate() + 20);
        this.agreement = {
            closingDate: closingDate.toISOString().split('T')[0],
            titleTransferFee: 35000,
            legalFee: 25000,
            registrationFee: 15000,
        };
    }
    calculateTotalCost() {
        this.totalCost =
            (this.salePrice ?? 0) +
                (this.agreement?.registrationFee ?? 0) +
                (this.agreement?.legalFee ?? 0) +
                (this.agreement?.titleTransferFee ?? 0);
    }
    tenant;
    tenantId;
    digitalSignature;
    confirmDetails;
    uploadedDocuments;
};
exports.Sale = Sale;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], Sale.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", Number)
], Sale.prototype, "propertyId", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", Number)
], Sale.prototype, "unitId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => property_entity_1.Property, (property) => property.sales, { eager: true }),
    (0, typeorm_1.JoinColumn)({ name: 'propertyId' }),
    __metadata("design:type", property_entity_1.Property)
], Sale.prototype, "property", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => unit_entity_1.Unit, (unit) => unit.sales, { eager: true }),
    (0, typeorm_1.JoinColumn)({ name: 'unitId' }),
    __metadata("design:type", unit_entity_1.Unit)
], Sale.prototype, "unit", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", Number)
], Sale.prototype, "salePrice", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", Number)
], Sale.prototype, "totalCost", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], Sale.prototype, "fullName", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], Sale.prototype, "phone", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], Sale.prototype, "email", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], Sale.prototype, "occupation", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], Sale.prototype, "monthlyIncome", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], Sale.prototype, "downPayment", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: 'cash' }),
    __metadata("design:type", String)
], Sale.prototype, "financingType", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], Sale.prototype, "bankName", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], Sale.prototype, "loanAmount", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: 'personal' }),
    __metadata("design:type", String)
], Sale.prototype, "intendedUse", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], Sale.prototype, "moveInDate", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], Sale.prototype, "emergencyContactName", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], Sale.prototype, "emergencyContactPhone", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], Sale.prototype, "emergencyContactRelation", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], Sale.prototype, "additionalRequests", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: false }),
    __metadata("design:type", Boolean)
], Sale.prototype, "agreeToTerms", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: false }),
    __metadata("design:type", Boolean)
], Sale.prototype, "agreeToInspection", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: 'online' }),
    __metadata("design:type", String)
], Sale.prototype, "purchaseType", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: 'unpaid' }),
    __metadata("design:type", String)
], Sale.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], Sale.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.Column)('jsonb', { nullable: true }),
    __metadata("design:type", Object)
], Sale.prototype, "agreement", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => PurchasePayment_entity_1.PurchasePayment, (payment) => payment.sale, { cascade: true }),
    __metadata("design:type", Array)
], Sale.prototype, "payments", void 0);
__decorate([
    (0, typeorm_1.BeforeInsert)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], Sale.prototype, "setAgreement", null);
__decorate([
    (0, typeorm_1.BeforeInsert)(),
    (0, typeorm_1.BeforeUpdate)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], Sale.prototype, "calculateTotalCost", null);
__decorate([
    (0, typeorm_1.ManyToOne)(() => tenant_entity_1.Tenant, (tenant) => tenant.sales, { onDelete: 'CASCADE', eager: true }),
    (0, typeorm_1.JoinColumn)({ name: 'tenantId' }),
    __metadata("design:type", tenant_entity_1.Tenant)
], Sale.prototype, "tenant", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], Sale.prototype, "tenantId", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], Sale.prototype, "digitalSignature", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: false }),
    __metadata("design:type", Boolean)
], Sale.prototype, "confirmDetails", void 0);
__decorate([
    (0, typeorm_1.Column)('text', { array: true, nullable: true }),
    __metadata("design:type", Array)
], Sale.prototype, "uploadedDocuments", void 0);
exports.Sale = Sale = __decorate([
    (0, typeorm_1.Entity)('sales')
], Sale);
//# sourceMappingURL=sales.entity.js.map