"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TenantModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const tenant_entity_1 = require("./entities/tenant.entity");
const payment_entity_1 = require("../payments/payment.entity");
const maintenance_entity_1 = require("./maintenance/maintenance.entity");
const amenity_entity_1 = require("../amenity/amenity.entity");
const landlord_entity_1 = require("../landlord/landlord.entity");
const lease_entity_1 = require("../leases/lease.entity");
const tenant_service_1 = require("./tenant.service");
const tenant_controller_1 = require("./tenant.controller");
const notification_entity_1 = require("../notifications/notification.entity");
const mail_module_1 = require("../auth/email/mail.module");
let TenantModule = class TenantModule {
};
exports.TenantModule = TenantModule;
exports.TenantModule = TenantModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                tenant_entity_1.Tenant,
                lease_entity_1.Lease,
                payment_entity_1.Payment,
                maintenance_entity_1.MaintenanceRequest,
                amenity_entity_1.Amenity,
                landlord_entity_1.Landlord,
                notification_entity_1.Notification,
            ]),
            mail_module_1.MailModule,
        ],
        providers: [tenant_service_1.TenantService],
        controllers: [tenant_controller_1.TenantController],
        exports: [tenant_service_1.TenantService],
    })
], TenantModule);
//# sourceMappingURL=tenant.module.js.map