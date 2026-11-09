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
exports.StorefrontController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const types_js_1 = require("../core/types.js");
const database_service_js_1 = require("../core/database.service.js");
const storefront_service_js_1 = require("./storefront.service.js");
let StorefrontController = class StorefrontController {
    storefront;
    database;
    constructor(storefront, database) {
        this.storefront = storefront;
        this.database = database;
    }
    // ==================== Public Storefront Endpoints ====================
    getBootstrap(req, subdomain, hostname, maintenancePassword) {
        return this.storefront.getPublicStoreBootstrap({
            storeId: req.storeId,
            subdomain,
            hostname: hostname ?? (0, types_js_1.getHeader)(req, 'host'),
            maintenancePassword: maintenancePassword ?? (0, types_js_1.getHeader)(req, 'x-maintenance-password'),
        });
    }
    searchProducts(req, q, categoryId, collectionSlug, minPrice, maxPrice, inStockOnly, sort) {
        return this.storefront.searchPublicProducts(req.storeId, {
            q,
            categoryId,
            collectionSlug,
            minPricePiasters: minPrice ? Number(minPrice) : undefined,
            maxPricePiasters: maxPrice ? Number(maxPrice) : undefined,
            inStockOnly: inStockOnly === 'true',
            sort,
        }, (0, types_js_1.getHeader)(req, 'x-maintenance-password'));
    }
    getPublicProduct(req, slug) {
        return this.storefront.getPublicProductBySlug(req.storeId, slug, (0, types_js_1.getHeader)(req, 'x-maintenance-password'));
    }
    getPublicPage(req, slug) {
        return this.storefront.getPublicPage(req.storeId, slug, (0, types_js_1.getHeader)(req, 'x-maintenance-password'));
    }
    getSitemap(req) {
        return this.storefront.generateSitemapXml(req.storeId);
    }
    getRobots(req) {
        return this.storefront.generateRobotsTxt(req.storeId);
    }
    // ==================== Store Builder & Domains (Merchant) ====================
    listThemes() {
        return this.storefront.listAvailableThemes();
    }
    updateActiveTheme(req, body) {
        const store = this.database.getStoreOrThrow(req.storeId);
        if (body.settings && typeof body.settings === 'object') {
            store.settings = {
                ...store.settings,
                ...body.settings,
                payoutSettings: {
                    ...store.settings?.payoutSettings,
                    ...body.settings.payoutSettings,
                },
                customerPaymentSettings: {
                    ...store.settings?.customerPaymentSettings,
                    ...body.settings.customerPaymentSettings,
                },
            };
            store.updatedAt = new Date().toISOString();
        }
        if (body.nameAr || body.name) {
            store.nameAr = (body.nameAr || body.name).trim();
            store.name = store.nameAr;
        }
        if (body.nameEn) {
            store.nameEn = body.nameEn.trim();
        }
        if (body.category) {
            store.category = body.category;
        }
        if (body.themeId || body.sections) {
            this.storefront.updateThemeAndSections(req.storeId, req.user.id, {
                themeId: body.themeId,
                sections: body.sections,
            });
        }
        if (body.primaryColor || body.accentColor || body.logoUrl !== undefined) {
            this.storefront.updateBranding(req.storeId, req.user.id, {
                primaryColor: body.primaryColor,
                accentColor: body.accentColor,
                logoUrl: body.logoUrl,
            });
        }
        if (body.whatsappNumber) {
            store.whatsappNumber = body.whatsappNumber;
        }
        if ((body.nameAr || body.name || body.nameEn) && !body.sections) {
            const nameAr = (store.nameAr || store.name).trim();
            const nameEn = (store.nameEn || store.name).trim();
            for (const s of store.themeConfig.sections) {
                if (s.type === 'hero_banner' && s.settings) {
                    if (store.category === 'grocery') {
                        s.settings.titleAr = `أشهى المأكولات والمنتجات الطازجة من ${nameAr}`;
                        s.settings.titleEn = `Fresh Products and Delicious Foods by ${nameEn}`;
                    }
                    else {
                        s.settings.titleAr = `أحدث تشكيلات ${nameAr}`;
                        s.settings.titleEn = `Latest Collections from ${nameEn}`;
                    }
                }
            }
        }
        return this.storefront.getPublicStoreBootstrap({ storeId: req.storeId });
    }
    updateTheme(req, body) {
        return this.storefront.updateThemeAndSections(req.storeId, req.user.id, body);
    }
    updateBranding(req, body) {
        return this.storefront.updateBranding(req.storeId, req.user.id, body);
    }
    listPages(req) {
        return this.storefront.listPages(req.storeId);
    }
    upsertPage(req, body) {
        return this.storefront.upsertPage(req.storeId, req.user.id, body);
    }
    deletePage(req, id) {
        return this.storefront.deletePage(req.storeId, req.user.id, id);
    }
    updateMenus(req, body) {
        return this.storefront.updateNavigationMenus(req.storeId, req.user.id, body);
    }
    listDomains(req) {
        return this.storefront.listCustomDomains(req.storeId);
    }
    connectDomain(req, body) {
        return this.storefront.connectCustomDomain(req.storeId, req.user.id, body);
    }
    verifyDomain(req, id, body) {
        return this.storefront.verifyCustomDomainDns(req.storeId, req.user.id, id, body);
    }
    listThemeVersions(req) {
        return this.storefront.listThemeVersions(req.storeId);
    }
    rollbackTheme(req, versionId) {
        return this.storefront.rollbackThemeVersion(req.storeId, req.user.id, versionId);
    }
    updateAnnouncements(req, body) {
        return this.storefront.updateAnnouncementsAndPopups(req.storeId, req.user.id, body);
    }
    getPublicAnnouncements(req) {
        return this.storefront.getAnnouncementsAndPopups(req.storeId);
    }
};
exports.StorefrontController = StorefrontController;
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('public/bootstrap'),
    (0, swagger_1.ApiOperation)({ summary: 'Resolve public storefront by subdomain or custom domain' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('subdomain')),
    __param(2, (0, common_1.Query)('hostname')),
    __param(3, (0, common_1.Query)('maintenancePassword')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "getBootstrap", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('public/products'),
    (0, swagger_1.ApiOperation)({ summary: 'Typo-tolerant Arabic product search, filters & sorting' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('q')),
    __param(2, (0, common_1.Query)('categoryId')),
    __param(3, (0, common_1.Query)('collectionSlug')),
    __param(4, (0, common_1.Query)('minPricePiasters')),
    __param(5, (0, common_1.Query)('maxPricePiasters')),
    __param(6, (0, common_1.Query)('inStockOnly')),
    __param(7, (0, common_1.Query)('sort')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String, String, String]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "searchProducts", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('public/products/:slug'),
    (0, swagger_1.ApiOperation)({ summary: 'Get public product page details with schema.org JSON-LD & WhatsApp link' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('slug')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "getPublicProduct", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('public/pages/:slug'),
    (0, swagger_1.ApiOperation)({ summary: 'Get published static or legal page' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('slug')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "getPublicPage", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('public/sitemap.xml'),
    (0, swagger_1.ApiOperation)({ summary: 'Generate SEO sitemap.xml' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "getSitemap", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('public/robots.txt'),
    (0, swagger_1.ApiOperation)({ summary: 'Generate robots.txt' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "getRobots", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('themes'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List all 5 core RTL/LTR industry themes' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "listThemes", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Put)('themes/active'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Update active theme and branding' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "updateActiveTheme", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Put)('builder/theme'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Update theme & sections and purge Cloudflare edge cache' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "updateTheme", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Put)('builder/branding'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Update branding (logo, colors, Arabic font, button style)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "updateBranding", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('builder/pages'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List store static & legal pages' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "listPages", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('builder/pages'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Create or update static/legal page' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "upsertPage", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Delete)('builder/pages/:id'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete store page' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "deletePage", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Put)('builder/menus'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Update 2-level header & footer navigation menus' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "updateMenus", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('domains'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List connected custom domains' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "listDomains", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('domains'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Connect custom domain and generate DNS CNAME/TXT records' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "connectDomain", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('domains/:id/verify'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Verify custom domain DNS and provision SSL' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "verifyDomain", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('builder/theme/versions'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List theme versions history (last 10 versions) (FR-STB-010)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "listThemeVersions", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('builder/theme/rollback/:versionId'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Rollback theme to past version (FR-STB-010)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('versionId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "rollbackTheme", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Put)('builder/announcements'),
    (0, auth_decorators_js_1.RequirePermissions)('storefront:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Update announcement bar and promotion pop-ups (FR-STB-011)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "updateAnnouncements", null);
__decorate([
    (0, common_1.Get)('public/announcements'),
    (0, swagger_1.ApiOperation)({ summary: 'Get active storefront announcement bar and pop-ups' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StorefrontController.prototype, "getPublicAnnouncements", null);
exports.StorefrontController = StorefrontController = __decorate([
    (0, swagger_1.ApiTags)('Storefront Public API & Store Builder'),
    (0, common_1.Controller)('storefront'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [storefront_service_js_1.StorefrontService,
        database_service_js_1.DatabaseService])
], StorefrontController);
//# sourceMappingURL=storefront.controller.js.map