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
exports.Tenant = void 0;
const typeorm_1 = require("typeorm");
const account_status_enum_1 = require("../../iam/users/enums/account-status.enum");
const property_entity_1 = require("../../properties/entities/property.entity");
const payment_entity_1 = require("../../payments/payment.entity");
const maintenance_entity_1 = require("../maintenance/maintenance.entity");
const lease_entity_1 = require("../../leases/lease.entity");
const typeorm_2 = require("typeorm");
const notification_entity_1 = require("../../notifications/notification.entity");
const sales_entity_1 = require("../../sales/sales.entity");
let Tenant = class Tenant {
    id;
    email;
    password;
    firstname;
    lastname;
    idNumber;
    phone;
    occupation;
    city;
    emergencyContact;
    emergencyPhone;
    verified;
    role;
    otp;
    otpExpiresAt;
    refreshToken;
    unit;
    leaseStart;
    leaseEnd;
    monthlyRent;
    deposit;
    rejectionReason;
    status;
    property;
    propertyId;
    notifications;
    payments;
    maintenanceRequests;
    leases;
    sales;
    createdAt;
    updatedAt;
    profileImage;
    bio;
    emergencyContactName;
    emergencyContactPhone;
    emergencyContactRelation;
};
exports.Tenant = Tenant;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Tenant.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', unique: true }),
    __metadata("design:type", String)
], Tenant.prototype, "email", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], Tenant.prototype, "password", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "firstname", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "lastname", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "idNumber", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "phone", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "occupation", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "city", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "emergencyContact", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "emergencyPhone", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], Tenant.prototype, "verified", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "role", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 6, nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "otp", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "otpExpiresAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "refreshToken", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "unit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "leaseStart", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "leaseEnd", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "monthlyRent", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "deposit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "rejectionReason", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: account_status_enum_1.AccountStatus, default: account_status_enum_1.AccountStatus.PENDING }),
    __metadata("design:type", String)
], Tenant.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => property_entity_1.Property, (property) => property.tenants, {
        onDelete: 'CASCADE',
        nullable: true,
    }),
    (0, typeorm_1.JoinColumn)({ name: 'propertyId' }),
    __metadata("design:type", property_entity_1.Property)
], Tenant.prototype, "property", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "propertyId", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => notification_entity_1.Notification, notification => notification.tenant),
    __metadata("design:type", Array)
], Tenant.prototype, "notifications", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => payment_entity_1.Payment, (payment) => payment.tenant),
    __metadata("design:type", Array)
], Tenant.prototype, "payments", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => maintenance_entity_1.MaintenanceRequest, (maintenance) => maintenance.tenant),
    __metadata("design:type", Array)
], Tenant.prototype, "maintenanceRequests", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => lease_entity_1.Lease, (lease) => lease.tenant),
    __metadata("design:type", Array)
], Tenant.prototype, "leases", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => sales_entity_1.Sale, (sale) => sale.tenant),
    __metadata("design:type", Array)
], Tenant.prototype, "sales", void 0);
__decorate([
    (0, typeorm_2.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], Tenant.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_2.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], Tenant.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "profileImage", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "bio", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "emergencyContactName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "emergencyContactPhone", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", Object)
], Tenant.prototype, "emergencyContactRelation", void 0);
exports.Tenant = Tenant = __decorate([
    (0, typeorm_1.Entity)()
], Tenant);
//# sourceMappingURL=tenant.entity.js.map