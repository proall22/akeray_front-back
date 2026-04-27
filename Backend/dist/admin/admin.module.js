"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const admin_controller_1 = require("./admin.controller");
const admin_services_1 = require("./admin.services");
const admin_entity_1 = require("./entities/admin.entity");
const auth_module_1 = require("../auth/auth.module");
const owner_entity_1 = require("../owner/entities/owner.entity");
const property_entity_1 = require("../properties/entities/property.entity");
const maintenance_entity_1 = require("../tenant/maintenance/maintenance.entity");
const lease_entity_1 = require("../leases/lease.entity");
const payment_entity_1 = require("../payments/payment.entity");
const PurchasePayment_entity_1 = require("../purchase/PurchasePayment.entity");
const notification_entity_1 = require("../notifications/notification.entity");
const properties_module_1 = require("../properties/properties.module");
let AdminModule = class AdminModule {
};
exports.AdminModule = AdminModule;
exports.AdminModule = AdminModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                admin_entity_1.Admin,
                owner_entity_1.Owner,
                property_entity_1.Property,
                maintenance_entity_1.MaintenanceRequest,
                lease_entity_1.Lease,
                payment_entity_1.Payment,
                notification_entity_1.Notification,
                PurchasePayment_entity_1.PurchasePayment,
            ]),
            (0, common_1.forwardRef)(() => auth_module_1.AuthModule), properties_module_1.PropertyModule,
        ],
        controllers: [admin_controller_1.AdminController],
        providers: [admin_services_1.AdminService],
        exports: [admin_services_1.AdminService],
    })
], AdminModule);
//# sourceMappingURL=admin.module.js.map