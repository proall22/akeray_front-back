"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const sales_controller_1 = require("./sales.controller");
const sales_service_1 = require("./sales.service");
const sales_entity_1 = require("./sales.entity");
const property_entity_1 = require("../properties/entities/property.entity");
const unit_entity_1 = require("../units/entities/unit.entity");
const tenant_entity_1 = require("../tenant/entities/tenant.entity");
const invoice_module_1 = require("../invoice/invoice.module");
const payments_module_1 = require("../payments/payments.module");
const PurchasePaymentModule_1 = require("../purchase/PurchasePaymentModule");
let SalesModule = class SalesModule {
};
exports.SalesModule = SalesModule;
exports.SalesModule = SalesModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([sales_entity_1.Sale, property_entity_1.Property, unit_entity_1.Unit, tenant_entity_1.Tenant,]),
            invoice_module_1.InvoiceModule,
            payments_module_1.PaymentsModule,
            PurchasePaymentModule_1.PurchasePaymentModule,
        ],
        controllers: [sales_controller_1.SalesController],
        providers: [sales_service_1.SalesService],
    })
], SalesModule);
//# sourceMappingURL=sales.module.js.map