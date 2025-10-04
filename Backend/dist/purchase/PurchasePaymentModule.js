"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PurchasePaymentModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const PurchasePayment_entity_1 = require("./PurchasePayment.entity");
const sales_entity_1 = require("../sales/sales.entity");
const property_entity_1 = require("../properties/entities/property.entity");
const unit_entity_1 = require("../units/entities/unit.entity");
const purchase_payment_service_1 = require("./purchase-payment.service");
const purchase_payment_controller_1 = require("./purchase-payment.controller");
const invoice_entity_1 = require("../invoice/invoice.entity");
let PurchasePaymentModule = class PurchasePaymentModule {
};
exports.PurchasePaymentModule = PurchasePaymentModule;
exports.PurchasePaymentModule = PurchasePaymentModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([PurchasePayment_entity_1.PurchasePayment, sales_entity_1.Sale, property_entity_1.Property, unit_entity_1.Unit, invoice_entity_1.Invoice]),
        ],
        providers: [purchase_payment_service_1.PurchasePaymentService],
        controllers: [purchase_payment_controller_1.PurchasePaymentController],
        exports: [purchase_payment_service_1.PurchasePaymentService],
    })
], PurchasePaymentModule);
//# sourceMappingURL=PurchasePaymentModule.js.map