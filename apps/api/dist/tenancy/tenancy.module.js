"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TenancyModule = void 0;
const common_1 = require("@nestjs/common");
const core_module_js_1 = require("../core/core.module.js");
const tenant_context_middleware_js_1 = require("./tenant-context.middleware.js");
let TenancyModule = class TenancyModule {
};
exports.TenancyModule = TenancyModule;
exports.TenancyModule = TenancyModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        imports: [core_module_js_1.CoreModule],
        providers: [tenant_context_middleware_js_1.TenantContextMiddleware],
        exports: [tenant_context_middleware_js_1.TenantContextMiddleware],
    })
], TenancyModule);
//# sourceMappingURL=tenancy.module.js.map