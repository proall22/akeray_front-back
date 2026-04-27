"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OwnerModule = void 0;
const common_1 = require("@nestjs/common");
const mail_module_1 = require("../auth/email/mail.module");
const typeorm_1 = require("@nestjs/typeorm");
const owner_service_1 = require("./owner.service");
const owner_controller_1 = require("./owner.controller");
const owner_entity_1 = require("./entities/owner.entity");
const maintenance_entity_1 = require("../tenant/maintenance/maintenance.entity");
const property_entity_1 = require("../properties/entities/property.entity");
const lease_entity_1 = require("../leases/lease.entity");
const PurchasePayment_entity_1 = require("../purchase/PurchasePayment.entity");
const payment_entity_1 = require("../payments/payment.entity");
const invoice_entity_1 = require("../invoice/invoice.entity");
let OwnerModule = class OwnerModule {
};
exports.OwnerModule = OwnerModule;
exports.OwnerModule = OwnerModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([owner_entity_1.Owner, maintenance_entity_1.MaintenanceRequest, property_entity_1.Property, lease_entity_1.Lease,
                payment_entity_1.Payment, invoice_entity_1.Invoice, PurchasePayment_entity_1.PurchasePayment]),
            mail_module_1.MailModule,
        ],
        controllers: [owner_controller_1.OwnerController],
        providers: [owner_service_1.OwnerService],
        exports: [owner_service_1.OwnerService],
    })
], OwnerModule);
//# sourceMappingURL=owner.module.js.map