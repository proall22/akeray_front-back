"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BusinessSetupModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const business_setup_entity_1 = require("./business-setup.entity");
const business_setup_service_1 = require("./business-setup.service");
const business_setup_controller_1 = require("./business-setup.controller");
const lease_entity_1 = require("../leases/lease.entity");
const sales_entity_1 = require("../sales/sales.entity");
const tenant_entity_1 = require("../tenant/entities/tenant.entity");
let BusinessSetupModule = class BusinessSetupModule {
};
exports.BusinessSetupModule = BusinessSetupModule;
exports.BusinessSetupModule = BusinessSetupModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([business_setup_entity_1.BusinessSetup, lease_entity_1.Lease, sales_entity_1.Sale, tenant_entity_1.Tenant])],
        providers: [business_setup_service_1.BusinessSetupService],
        controllers: [business_setup_controller_1.BusinessSetupController],
    })
], BusinessSetupModule);
//# sourceMappingURL=business-setup.module.js.map