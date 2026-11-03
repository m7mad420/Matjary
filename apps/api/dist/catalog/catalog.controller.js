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
exports.CatalogController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const catalog_service_js_1 = require("./catalog.service.js");
let CatalogController = class CatalogController {
    catalog;
    constructor(catalog) {
        this.catalog = catalog;
    }
    listProducts(req, status, categoryId, tag, search) {
        return this.catalog.listProducts(req.storeId, { status, categoryId, tag, search });
    }
    createProduct(req, body) {
        return this.catalog.createProduct(req.storeId, req.user.id, body);
    }
    getProduct(req, id) {
        return this.catalog.getProduct(req.storeId, id);
    }
    updateProduct(req, id, body) {
        return this.catalog.updateProduct(req.storeId, req.user.id, id, body);
    }
    deleteProduct(req, id) {
        return this.catalog.deleteProduct(req.storeId, req.user.id, id);
    }
    duplicateProduct(req, id) {
        return this.catalog.duplicateProduct(req.storeId, req.user.id, id);
    }
    getProductJsonLd(req, id) {
        return this.catalog.generateProductJsonLd(req.storeId, id);
    }
    bulkAction(req, body) {
        return this.catalog.bulkProductAction(req.storeId, req.user.id, body);
    }
    getCsvTemplate() {
        return { csv: this.catalog.getCsvTemplate() };
    }
    importCsv(req, body) {
        return this.catalog.importProductsCsv(req.storeId, req.user.id, body?.csv ?? '');
    }
    exportCsv(req) {
        return { csv: this.catalog.exportProductsCsv(req.storeId) };
    }
    exportProductFeed(req, format) {
        const feedFormat = format === 'google' ? 'google' : 'meta';
        return this.catalog.generateProductFeed(req.storeId, feedFormat);
    }
    listCategories(req) {
        return this.catalog.listCategories(req.storeId);
    }
    createCategory(req, body) {
        return this.catalog.createCategory(req.storeId, req.user.id, body);
    }
    listCollections(req) {
        return this.catalog.listCollections(req.storeId);
    }
    createCollection(req, body) {
        return this.catalog.createCollection(req.storeId, req.user.id, body);
    }
    getCollectionProducts(req, id) {
        return this.catalog.getCollectionProducts(req.storeId, id);
    }
    submitReview(req, body) {
        return this.catalog.submitProductReview(req.storeId, body);
    }
    listReviews(req, id, all) {
        return this.catalog.listProductReviews(req.storeId, id, { includeAllStatuses: all === 'true' });
    }
    moderateReview(req, id, body) {
        return this.catalog.moderateProductReview(req.storeId, req.user.id, id, body.decision);
    }
    getRecommendations(req, id) {
        return this.catalog.getProductRecommendations(req.storeId, id);
    }
    getQuickView(req, idOrSlug) {
        return this.catalog.getQuickView(req.storeId, idOrSlug);
    }
    presignUpload(req, body) {
        return this.catalog.createSignedMediaUpload(req.storeId, body);
    }
};
exports.CatalogController = CatalogController;
__decorate([
    (0, common_1.Get)('products'),
    (0, auth_decorators_js_1.RequirePermissions)('products:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List store products with search & filters' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('status')),
    __param(2, (0, common_1.Query)('categoryId')),
    __param(3, (0, common_1.Query)('tag')),
    __param(4, (0, common_1.Query)('search')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "listProducts", null);
__decorate([
    (0, common_1.Post)('products'),
    (0, auth_decorators_js_1.RequirePermissions)('products:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Create product with up to 3 option definitions & Cartesian variants' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "createProduct", null);
__decorate([
    (0, common_1.Get)('products/:id'),
    (0, auth_decorators_js_1.RequirePermissions)('products:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Get product by ID' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "getProduct", null);
__decorate([
    (0, common_1.Put)('products/:id'),
    (0, auth_decorators_js_1.RequirePermissions)('products:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Update product' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "updateProduct", null);
__decorate([
    (0, common_1.Delete)('products/:id'),
    (0, auth_decorators_js_1.RequirePermissions)('products:delete'),
    (0, swagger_1.ApiOperation)({ summary: 'Soft-delete (archive) product' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "deleteProduct", null);
__decorate([
    (0, common_1.Post)('products/:id/duplicate'),
    (0, auth_decorators_js_1.RequirePermissions)('products:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Duplicate existing product and variants' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "duplicateProduct", null);
__decorate([
    (0, common_1.Get)('products/:id/json-ld'),
    (0, auth_decorators_js_1.RequirePermissions)('products:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Generate schema.org/Product structured JSON-LD' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "getProductJsonLd", null);
__decorate([
    (0, common_1.Post)('products/bulk'),
    (0, auth_decorators_js_1.RequirePermissions)('products:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Execute bulk product actions (activate, deactivate, delete, category, prices, tags)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "bulkAction", null);
__decorate([
    (0, common_1.Get)('csv/template'),
    (0, auth_decorators_js_1.RequirePermissions)('products:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Download CSV product import template' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "getCsvTemplate", null);
__decorate([
    (0, common_1.Post)('csv/import'),
    (0, auth_decorators_js_1.RequirePermissions)('products:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Batch import products from CSV with row-level validation report' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "importCsv", null);
__decorate([
    (0, common_1.Get)('csv/export'),
    (0, auth_decorators_js_1.RequirePermissions)('products:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Export store catalog to CSV' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "exportCsv", null);
__decorate([
    (0, common_1.Get)('feeds/:format'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Export product feed for Meta Catalog or Google Merchant Center (FR-CAT-017)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('format')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "exportProductFeed", null);
__decorate([
    (0, common_1.Get)('categories'),
    (0, auth_decorators_js_1.RequirePermissions)('products:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List hierarchical categories (up to 3 levels)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "listCategories", null);
__decorate([
    (0, common_1.Post)('categories'),
    (0, auth_decorators_js_1.RequirePermissions)('products:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Create category (max 3 hierarchy levels)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "createCategory", null);
__decorate([
    (0, common_1.Get)('collections'),
    (0, auth_decorators_js_1.RequirePermissions)('products:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List manual product collections' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "listCollections", null);
__decorate([
    (0, common_1.Post)('collections'),
    (0, auth_decorators_js_1.RequirePermissions)('products:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Create manual product collection' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "createCollection", null);
__decorate([
    (0, common_1.Get)('collections/:id/products'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get products in collection, evaluating smart rules if automated (FR-CAT-006)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "getCollectionProducts", null);
__decorate([
    (0, common_1.Post)('reviews'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Submit product review with verified purchase detection (FR-CAT-015)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "submitReview", null);
__decorate([
    (0, common_1.Get)('products/:id/reviews'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'List approved customer reviews for a product (FR-CAT-015)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Query)('all')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "listReviews", null);
__decorate([
    (0, common_1.Put)('reviews/:id/moderate'),
    (0, auth_decorators_js_1.RequirePermissions)('products:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Moderate customer product review (approve or reject) (FR-CAT-015)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "moderateReview", null);
__decorate([
    (0, common_1.Get)('products/:id/recommendations'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get related, cross-sell, and upsell product recommendations (FR-CAT-014)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "getRecommendations", null);
__decorate([
    (0, common_1.Get)('products/:idOrSlug/quick-view'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get compact quick view payload for modal or mobile sticky cart (FR-STF-012)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('idOrSlug')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "getQuickView", null);
__decorate([
    (0, common_1.Post)('media/presign'),
    (0, auth_decorators_js_1.RequirePermissions)('products:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Generate presigned S3 upload URL with MIME, size, and malware checks' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CatalogController.prototype, "presignUpload", null);
exports.CatalogController = CatalogController = __decorate([
    (0, swagger_1.ApiTags)('Product Catalog & Media'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('catalog'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [catalog_service_js_1.CatalogService])
], CatalogController);
//# sourceMappingURL=catalog.controller.js.map