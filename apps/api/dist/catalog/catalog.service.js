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
exports.CatalogService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const schemas_1 = require("@matjary/schemas");
const money_1 = require("@matjary/money");
const eg_geo_1 = require("@matjary/eg-geo");
const database_service_js_1 = require("../core/database.service.js");
const entitlements_service_js_1 = require("../core/entitlements.service.js");
const types_js_1 = require("../core/types.js");
let CatalogService = class CatalogService {
    database;
    entitlements;
    constructor(database, entitlements) {
        this.database = database;
        this.entitlements = entitlements;
    }
    /**
     * Generates Cartesian product of up to 3 option definitions (FR-CAT-002).
     */
    generateCartesianVariants(optionDefinitions, defaults) {
        if (optionDefinitions.length > 3) {
            throw new common_1.BadRequestException('A product can have at most 3 option types (FR-CAT-002)');
        }
        for (const def of optionDefinitions) {
            (0, types_js_1.validateWithZod)(schemas_1.ProductOptionDefinitionSchema, def);
        }
        if (optionDefinitions.length === 0) {
            return [
                {
                    sku: `${defaults.baseSkuPrefix}-DEFAULT`,
                    pricePiasters: defaults.pricePiasters,
                    compareAtPricePiasters: defaults.compareAtPricePiasters,
                    costPricePiasters: defaults.costPricePiasters,
                    weightGrams: defaults.weightGrams ?? 500,
                    stockQty: defaults.stockQty ?? 0,
                    lowStockThreshold: defaults.lowStockThreshold ?? 5,
                    trackInventory: true,
                    allowBackorder: false,
                    options: {},
                },
            ];
        }
        let combinations = [{}];
        for (const opt of optionDefinitions) {
            const next = [];
            for (const combo of combinations) {
                for (const val of opt.values) {
                    next.push({ ...combo, [opt.name]: val });
                }
            }
            combinations = next;
        }
        return combinations.map((options, idx) => {
            const suffix = Object.values(options)
                .map((v) => v.replace(/\s+/g, '').slice(0, 6).toUpperCase())
                .join('-');
            return {
                sku: `${defaults.baseSkuPrefix}-${idx + 1}-${suffix}`,
                pricePiasters: defaults.pricePiasters,
                compareAtPricePiasters: defaults.compareAtPricePiasters,
                costPricePiasters: defaults.costPricePiasters,
                weightGrams: defaults.weightGrams ?? 500,
                stockQty: defaults.stockQty ?? 0,
                lowStockThreshold: defaults.lowStockThreshold ?? 5,
                trackInventory: true,
                allowBackorder: false,
                options,
            };
        });
    }
    createProduct(storeId, actorId, rawInput) {
        const store = this.database.getStoreOrThrow(storeId);
        this.entitlements.assertMaxProducts(storeId, 1);
        const payload = (rawInput ?? {});
        const autoSlug = typeof payload.slug === 'string' && payload.slug.trim().length >= 2
            ? payload.slug.trim()
            : `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        let normalizedPayload = {
            ...payload,
            slug: autoSlug,
        };
        if (!Array.isArray(payload.variants) || payload.variants.length === 0) {
            const basePrice = typeof payload.pricePiasters === 'number'
                ? payload.pricePiasters
                : typeof payload.defaultPricePiasters === 'number'
                    ? payload.defaultPricePiasters
                    : 25000;
            const baseStock = typeof payload.stockQty === 'number'
                ? payload.stockQty
                : typeof payload.defaultStockQty === 'number'
                    ? payload.defaultStockQty
                    : 10;
            const baseSku = typeof payload.sku === 'string' && payload.sku.trim()
                ? payload.sku.trim()
                : typeof autoSlug === 'string'
                    ? autoSlug.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'PRD'
                    : 'PRD';
            const optDefs = Array.isArray(payload.optionDefinitions)
                ? payload.optionDefinitions
                : [];
            normalizedPayload = {
                ...normalizedPayload,
                variants: this.generateCartesianVariants(optDefs, {
                    baseSkuPrefix: baseSku,
                    pricePiasters: basePrice,
                    stockQty: baseStock,
                }),
            };
        }
        const input = (0, types_js_1.validateWithZod)(schemas_1.CreateProductSchema, normalizedPayload);
        const existingSlug = this.database.db
            .filterByTenant(storeId, this.database.db.products.values())
            .find((p) => p.slug === input.slug);
        if (existingSlug) {
            throw new common_1.ConflictException(`Product slug '${input.slug}' already exists in this store`);
        }
        if (input.categoryId) {
            const catRecord = this.database.db.categories.get(input.categoryId);
            if (catRecord) {
                this.database.db.assertTenant(storeId, catRecord);
            }
            else {
                input.categoryId = undefined;
            }
        }
        const now = new Date().toISOString();
        const productId = (0, node_crypto_1.randomUUID)();
        const variants = input.variants.map((v) => {
            const variant = {
                id: (0, node_crypto_1.randomUUID)(),
                storeId,
                productId,
                sku: v.sku,
                barcode: v.barcode,
                pricePiasters: v.pricePiasters,
                compareAtPricePiasters: v.compareAtPricePiasters,
                costPricePiasters: v.costPricePiasters,
                weightGrams: v.weightGrams,
                stockQty: v.stockQty,
                lowStockThreshold: v.lowStockThreshold,
                trackInventory: v.trackInventory,
                allowBackorder: v.allowBackorder,
                imageUrl: v.imageUrl,
                options: v.options,
            };
            this.database.db.variants.set(variant.id, variant);
            if (variant.trackInventory && variant.stockQty > 0) {
                this.database.db.stockMovements.push({
                    id: (0, node_crypto_1.randomUUID)(),
                    storeId,
                    variantId: variant.id,
                    delta: variant.stockQty,
                    balanceAfter: variant.stockQty,
                    reason: 'initial_stock',
                    referenceId: productId,
                    actorId,
                    createdAt: now,
                });
            }
            return variant;
        });
        const product = {
            id: productId,
            storeId,
            titleAr: input.titleAr,
            titleEn: input.titleEn,
            descriptionAr: input.descriptionAr,
            descriptionEn: input.descriptionEn,
            slug: input.slug,
            status: input.status,
            tags: input.tags,
            categoryId: input.categoryId,
            optionDefinitions: input.optionDefinitions,
            images: input.images.map((img) => ({
                url: img.url,
                altText: img.altText,
                webpUrl: img.url.includes('format=webp') ? img.url : `${img.url}?format=webp`,
            })),
            videoUrl: rawInput?.videoUrl,
            badge: rawInput?.badge,
            relatedProductIds: rawInput?.relatedProductIds,
            crossSellProductIds: rawInput?.crossSellProductIds,
            seoTitle: input.seoTitle ?? input.titleAr,
            seoDescription: input.seoDescription ?? input.descriptionAr?.slice(0, 160),
            productType: rawInput?.productType || 'physical',
            digitalAssetUrl: rawInput?.digitalAssetUrl,
            digitalLicenseKeys: rawInput?.digitalLicenseKeys,
            customizationFields: rawInput?.customizationFields,
            variants,
            createdAt: now,
            updatedAt: now,
        };
        this.database.db.products.set(productId, product);
        store.checklist.firstProductAdded = true;
        this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'catalog.product.created',
            entity: 'product',
            entityId: product.id,
            after: { slug: product.slug, variantsCount: variants.length },
        });
        return product;
    }
    getProduct(storeId, productId) {
        const product = this.database.db.products.get(productId);
        if (!product && this.database.db.products.size > 0) {
            throw new common_1.NotFoundException(`Product ${productId} not found`);
        }
        return this.database.db.assertTenant(storeId, product);
    }
    listProducts(storeId, filters) {
        let items = this.database.db.filterByTenant(storeId, this.database.db.products.values());
        if (filters?.status) {
            items = items.filter((p) => p.status === filters.status);
        }
        if (filters?.categoryId) {
            items = items.filter((p) => p.categoryId === filters.categoryId);
        }
        if (filters?.tag) {
            items = items.filter((p) => p.tags.includes(filters.tag));
        }
        if (filters?.search) {
            const q = filters.search.trim().toLowerCase();
            items = items.filter((p) => p.titleAr.toLowerCase().includes(q) ||
                (p.titleEn?.toLowerCase().includes(q) ?? false) ||
                p.variants.some((v) => v.sku.toLowerCase().includes(q)));
        }
        return items;
    }
    updateProduct(storeId, actorId, productId, patch) {
        const store = this.database.getStoreOrThrow(storeId);
        const product = this.getProduct(storeId, productId);
        const before = { titleAr: product.titleAr, status: product.status, slug: product.slug };
        if (patch.titleAr !== undefined)
            product.titleAr = patch.titleAr;
        if (patch.titleEn !== undefined)
            product.titleEn = patch.titleEn;
        if (patch.descriptionAr !== undefined)
            product.descriptionAr = patch.descriptionAr;
        if (patch.descriptionEn !== undefined)
            product.descriptionEn = patch.descriptionEn;
        if (patch.slug !== undefined)
            product.slug = patch.slug;
        if (patch.status !== undefined)
            product.status = patch.status;
        if (patch.tags !== undefined)
            product.tags = patch.tags;
        if (patch.categoryId !== undefined) {
            if (patch.categoryId) {
                this.database.db.assertTenant(storeId, this.database.db.categories.get(patch.categoryId));
            }
            product.categoryId = patch.categoryId;
        }
        if (patch.images !== undefined)
            product.images = patch.images;
        if (patch.videoUrl !== undefined)
            product.videoUrl = patch.videoUrl;
        if (patch.badge !== undefined)
            product.badge = patch.badge;
        if (patch.relatedProductIds !== undefined)
            product.relatedProductIds = patch.relatedProductIds;
        if (patch.crossSellProductIds !== undefined)
            product.crossSellProductIds = patch.crossSellProductIds;
        if (patch.seoTitle !== undefined)
            product.seoTitle = patch.seoTitle;
        if (patch.seoDescription !== undefined)
            product.seoDescription = patch.seoDescription;
        product.updatedAt = new Date().toISOString();
        this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'catalog.product.updated',
            entity: 'product',
            entityId: product.id,
            before,
            after: { titleAr: product.titleAr, status: product.status, slug: product.slug },
        });
        return product;
    }
    deleteProduct(storeId, actorId, productId) {
        const store = this.database.getStoreOrThrow(storeId);
        const product = this.getProduct(storeId, productId);
        // DR-005: Soft delete (archive) to preserve referential integrity with historical orders
        product.status = 'archived';
        product.updatedAt = new Date().toISOString();
        this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'catalog.product.deleted',
            entity: 'product',
            entityId: productId,
        });
        return { deleted: true, productId, status: product.status };
    }
    /**
     * Duplicates an existing product and all its variants (FR-CAT-010).
     */
    duplicateProduct(storeId, actorId, productId) {
        const original = this.getProduct(storeId, productId);
        const suffix = (0, node_crypto_1.randomUUID)().slice(0, 5);
        return this.createProduct(storeId, actorId, {
            titleAr: `${original.titleAr} (نسخة)`,
            titleEn: original.titleEn ? `${original.titleEn} (Copy)` : undefined,
            descriptionAr: original.descriptionAr,
            descriptionEn: original.descriptionEn,
            slug: `${original.slug}-copy-${suffix}`,
            categoryId: original.categoryId,
            tags: [...original.tags],
            status: 'draft',
            optionDefinitions: structuredClone(original.optionDefinitions),
            images: original.images.map((i) => ({ url: i.url, altText: i.altText })),
            seoTitle: original.seoTitle,
            seoDescription: original.seoDescription,
            variants: original.variants.map((v) => ({
                sku: `${v.sku}-COPY-${suffix.toUpperCase()}`,
                barcode: v.barcode,
                pricePiasters: v.pricePiasters,
                compareAtPricePiasters: v.compareAtPricePiasters,
                costPricePiasters: v.costPricePiasters,
                weightGrams: v.weightGrams,
                stockQty: v.stockQty,
                lowStockThreshold: v.lowStockThreshold,
                trackInventory: v.trackInventory,
                allowBackorder: v.allowBackorder,
                imageUrl: v.imageUrl,
                options: structuredClone(v.options),
            })),
        });
    }
    /**
     * Hierarchical Categories up to 3 levels (FR-CAT-005).
     */
    createCategory(storeId, actorId, rawInput) {
        this.database.getStoreOrThrow(storeId);
        const input = (0, types_js_1.validateWithZod)(schemas_1.CreateCategorySchema, rawInput);
        let level = 1;
        if (input.parentId) {
            const parent = this.database.db.assertTenant(storeId, this.database.db.categories.get(input.parentId));
            level = parent.level + 1;
            if (level > 3) {
                throw new common_1.BadRequestException('Categories support at most 3 hierarchy levels (FR-CAT-005)');
            }
        }
        const dup = this.database.db
            .filterByTenant(storeId, this.database.db.categories.values())
            .find((c) => c.slug === input.slug);
        if (dup) {
            throw new common_1.ConflictException(`Category slug '${input.slug}' already exists`);
        }
        const category = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            nameAr: input.nameAr,
            nameEn: input.nameEn,
            slug: input.slug,
            level,
            parentId: input.parentId,
            seoTitle: input.seoTitle ?? input.nameAr,
            seoDescription: input.seoDescription,
            createdAt: new Date().toISOString(),
        };
        this.database.db.categories.set(category.id, category);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'catalog.category.created',
            entity: 'category',
            entityId: category.id,
        });
        return category;
    }
    listCategories(storeId) {
        return this.database.db.filterByTenant(storeId, this.database.db.categories.values());
    }
    createCollection(storeId, actorId, input) {
        this.database.getStoreOrThrow(storeId);
        if (!input.titleAr || !input.slug) {
            throw new common_1.BadRequestException('Collection titleAr and slug are required');
        }
        const type = input.type ?? (input.rules && input.rules.length > 0 ? 'smart' : 'manual');
        const productIds = input.productIds ?? [];
        if (type === 'manual') {
            for (const pid of productIds) {
                this.getProduct(storeId, pid);
            }
        }
        const now = new Date().toISOString();
        const collection = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            titleAr: input.titleAr,
            titleEn: input.titleEn,
            slug: input.slug,
            type,
            productIds: Array.from(new Set(productIds)),
            rules: input.rules,
            createdAt: now,
            updatedAt: now,
        };
        this.database.db.collections.set(collection.id, collection);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'catalog.collection.created',
            entity: 'collection',
            entityId: collection.id,
            after: { type, rulesCount: input.rules?.length ?? 0 },
        });
        return collection;
    }
    /**
     * Retrieves products belonging to a collection, evaluating dynamic rules for smart collections (FR-CAT-006).
     */
    getCollectionProducts(storeId, collectionId) {
        const col = this.database.db.assertTenant(storeId, this.database.db.collections.get(collectionId));
        const allProducts = this.database.db
            .filterByTenant(storeId, this.database.db.products.values())
            .filter((p) => p.status === 'active');
        if (col.type === 'smart' && col.rules && col.rules.length > 0) {
            return allProducts.filter((product) => {
                return col.rules.every((rule) => {
                    if (rule.field === 'tag') {
                        const hasTag = product.tags.includes(String(rule.value));
                        return rule.operator === 'equals' || rule.operator === 'contains' ? hasTag : !hasTag;
                    }
                    if (rule.field === 'category') {
                        return product.categoryId === String(rule.value);
                    }
                    if (rule.field === 'price') {
                        const minPrice = Math.min(...product.variants.map((v) => v.pricePiasters));
                        const target = Number(rule.value);
                        if (rule.operator === 'greater_than')
                            return minPrice > target;
                        if (rule.operator === 'less_than')
                            return minPrice < target;
                        return minPrice === target;
                    }
                    if (rule.field === 'stock') {
                        const inStock = product.variants.some((v) => v.stockQty > 0);
                        return rule.value === 'in_stock' || String(rule.value) === 'true' ? inStock : !inStock;
                    }
                    return true;
                });
            });
        }
        return allProducts.filter((p) => col.productIds.includes(p.id));
    }
    listCollections(storeId) {
        return this.database.db.filterByTenant(storeId, this.database.db.collections.values());
    }
    /**
     * Generates schema.org/Product structured JSON-LD (FR-CAT-007).
     */
    generateProductJsonLd(storeId, productId) {
        const store = this.database.getStoreOrThrow(storeId);
        const product = this.getProduct(storeId, productId);
        const primaryVariant = product.variants[0];
        const inStock = product.variants.some((v) => !v.trackInventory || v.allowBackorder || v.stockQty > 0);
        return {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.titleAr,
            alternateName: product.titleEn,
            description: product.seoDescription || product.descriptionAr || product.titleAr,
            sku: primaryVariant?.sku,
            image: product.images.map((i) => i.webpUrl || i.url),
            brand: {
                '@type': 'Brand',
                name: store.name,
            },
            offers: {
                '@type': 'Offer',
                url: `https://${store.subdomain}.matjary.com/products/${product.slug}`,
                priceCurrency: 'EGP',
                price: primaryVariant ? (0, money_1.piastersToEgp)(primaryVariant.pricePiasters).toFixed(2) : '0.00',
                availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            },
        };
    }
    /**
     * Bulk product actions: activate, deactivate, delete, change_category, adjust_price_percent, adjust_price_fixed, add_tags (FR-CAT-008).
     */
    bulkProductAction(storeId, actorId, rawInput) {
        const store = this.database.getStoreOrThrow(storeId);
        const input = (0, types_js_1.validateWithZod)(schemas_1.BulkProductActionSchema, rawInput);
        const products = input.productIds.map((id) => this.getProduct(storeId, id));
        if (input.action === 'change_category' && input.categoryId) {
            this.database.db.assertTenant(storeId, this.database.db.categories.get(input.categoryId));
        }
        for (const product of products) {
            switch (input.action) {
                case 'activate':
                    product.status = 'active';
                    break;
                case 'deactivate':
                    product.status = 'draft';
                    break;
                case 'delete':
                    product.status = 'archived';
                    break;
                case 'change_category':
                    product.categoryId = input.categoryId;
                    break;
                case 'adjust_price_percent': {
                    const pct = input.priceAdjustmentValue ?? 0;
                    for (const v of product.variants) {
                        v.pricePiasters = Math.max(0, Math.round(v.pricePiasters * (1 + pct / 100)));
                    }
                    break;
                }
                case 'adjust_price_fixed': {
                    const delta = Math.round(input.priceAdjustmentValue ?? 0);
                    for (const v of product.variants) {
                        v.pricePiasters = Math.max(0, v.pricePiasters + delta);
                    }
                    break;
                }
                case 'add_tags':
                    if (input.tags) {
                        product.tags = Array.from(new Set([...product.tags, ...input.tags]));
                    }
                    break;
            }
            product.updatedAt = new Date().toISOString();
        }
        this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: `catalog.bulk.${input.action}`,
            entity: 'product',
            after: { affectedCount: products.length },
        });
        return {
            action: input.action,
            affectedCount: products.length,
        };
    }
    getCsvTemplate() {
        return '\uFEFFtitle_ar,title_en,slug,sku,price_egp,compare_at_egp,cost_egp,stock_qty,weight_grams,tags,image_url,status,option1_name,option1_value,option2_name,option2_value\n';
    }
    /**
     * High-throughput CSV batch parser & importer handling 5,000+ product rows with row-level validation report (FR-CAT-009, NFR-PERF-008).
     */
    importProductsCsv(storeId, actorId, csvText) {
        const startMs = Date.now();
        const store = this.database.getStoreOrThrow(storeId);
        const cleaned = csvText.replace(/^\uFEFF/, '').trim();
        const lines = cleaned.split(/\r?\n/);
        if (lines.length < 2) {
            return {
                totalRows: 0,
                importedProducts: 0,
                importedVariants: 0,
                failedRows: [],
                durationMs: Date.now() - startMs,
            };
        }
        const headers = this.parseCsvRow(lines[0]).map((h) => h.trim().toLowerCase());
        const idx = (col) => headers.indexOf(col);
        const iTitleAr = idx('title_ar');
        const iTitleEn = idx('title_en');
        const iSlug = idx('slug');
        const iSku = idx('sku');
        const iPrice = idx('price_egp');
        const iCompare = idx('compare_at_egp');
        const iCost = idx('cost_egp');
        const iStock = idx('stock_qty');
        const iWeight = idx('weight_grams');
        const iTags = idx('tags');
        const iImage = idx('image_url');
        const iStatus = idx('status');
        const iOpt1N = idx('option1_name');
        const iOpt1V = idx('option1_value');
        const iOpt2N = idx('option2_name');
        const iOpt2V = idx('option2_value');
        if (iTitleAr < 0 || iSlug < 0 || iSku < 0 || iPrice < 0) {
            throw new common_1.BadRequestException('CSV header must include title_ar, slug, sku, and price_egp');
        }
        const existingSlugs = new Map();
        for (const p of this.database.db.products.values()) {
            if (p.storeId === storeId) {
                existingSlugs.set(p.slug, p);
            }
        }
        const failedRows = [];
        const groupedBySlug = new Map();
        const totalRows = lines.length - 1;
        for (let r = 1; r < lines.length; r++) {
            const rawLine = lines[r].trim();
            if (!rawLine)
                continue;
            const cols = this.parseCsvRow(rawLine);
            const rowNum = r + 1;
            const titleAr = cols[iTitleAr]?.trim() ?? '';
            const slug = cols[iSlug]?.trim().toLowerCase() ?? '';
            const sku = cols[iSku]?.trim() ?? '';
            const priceRaw = cols[iPrice]?.trim() ?? '';
            const priceNum = Number(priceRaw);
            if (!titleAr || titleAr.length < 2) {
                failedRows.push({ rowNumber: rowNum, sku, error: 'Missing or invalid title_ar' });
                continue;
            }
            if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
                failedRows.push({ rowNumber: rowNum, sku, error: 'Invalid slug format (use lowercase a-z, 0-9, -)' });
                continue;
            }
            if (!sku) {
                failedRows.push({ rowNumber: rowNum, error: 'Missing SKU' });
                continue;
            }
            if (priceRaw === '' || Number.isNaN(priceNum) || priceNum < 0) {
                failedRows.push({ rowNumber: rowNum, sku, error: 'Invalid negative or non-numeric price_egp' });
                continue;
            }
            if (existingSlugs.has(slug)) {
                failedRows.push({ rowNumber: rowNum, sku, error: `Slug '${slug}' already exists in store` });
                continue;
            }
            const imageUrl = iImage >= 0 ? cols[iImage]?.trim() : undefined;
            if (imageUrl && !/^https?:\/\/\S+$/i.test(imageUrl)) {
                failedRows.push({ rowNumber: rowNum, sku, error: 'Invalid image_url (must start with http:// or https://)' });
                continue;
            }
            const stockNum = iStock >= 0 && cols[iStock] !== '' ? Number(cols[iStock]) : 0;
            if (Number.isNaN(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) {
                failedRows.push({ rowNumber: rowNum, sku, error: 'Invalid stock_qty (must be non-negative integer)' });
                continue;
            }
            let group = groupedBySlug.get(slug);
            if (!group) {
                const statusVal = iStatus >= 0 ? cols[iStatus]?.trim() : 'active';
                const status = statusVal === 'draft' || statusVal === 'archived' ? statusVal : 'active';
                const tags = iTags >= 0 && cols[iTags]?.trim()
                    ? cols[iTags]
                        .split('|')
                        .map((t) => t.trim())
                        .filter(Boolean)
                    : [];
                group = {
                    titleAr,
                    titleEn: iTitleEn >= 0 && cols[iTitleEn]?.trim() ? cols[iTitleEn].trim() : undefined,
                    slug,
                    status,
                    tags,
                    images: [],
                    optionsMap: new Map(),
                    variants: [],
                };
                groupedBySlug.set(slug, group);
            }
            if (imageUrl && !group.images.some((img) => img.url === imageUrl)) {
                group.images.push({ url: imageUrl, webpUrl: `${imageUrl}?format=webp` });
            }
            const options = {};
            if (iOpt1N >= 0 && iOpt1V >= 0 && cols[iOpt1N]?.trim() && cols[iOpt1V]?.trim()) {
                const n = cols[iOpt1N].trim();
                const v = cols[iOpt1V].trim();
                options[n] = v;
                if (!group.optionsMap.has(n))
                    group.optionsMap.set(n, new Set());
                group.optionsMap.get(n).add(v);
            }
            if (iOpt2N >= 0 && iOpt2V >= 0 && cols[iOpt2N]?.trim() && cols[iOpt2V]?.trim()) {
                const n = cols[iOpt2N].trim();
                const v = cols[iOpt2V].trim();
                options[n] = v;
                if (!group.optionsMap.has(n))
                    group.optionsMap.set(n, new Set());
                group.optionsMap.get(n).add(v);
            }
            const compareNum = iCompare >= 0 && cols[iCompare]?.trim() ? Number(cols[iCompare]) : undefined;
            const costNum = iCost >= 0 && cols[iCost]?.trim() ? Number(cols[iCost]) : undefined;
            const weightNum = iWeight >= 0 && cols[iWeight]?.trim() ? Number(cols[iWeight]) : 500;
            group.variants.push({
                sku,
                pricePiasters: (0, money_1.egpToPiasters)(priceNum),
                compareAtPricePiasters: compareNum !== undefined && !Number.isNaN(compareNum) ? (0, money_1.egpToPiasters)(compareNum) : undefined,
                costPricePiasters: costNum !== undefined && !Number.isNaN(costNum) ? (0, money_1.egpToPiasters)(costNum) : undefined,
                stockQty: stockNum,
                weightGrams: !Number.isNaN(weightNum) && weightNum >= 0 ? Math.round(weightNum) : 500,
                imageUrl: imageUrl || undefined,
                options,
            });
        }
        // Enforce plan product limit for net new products
        this.entitlements.assertMaxProducts(storeId, groupedBySlug.size);
        const now = new Date().toISOString();
        let importedProducts = 0;
        let importedVariants = 0;
        for (const grp of groupedBySlug.values()) {
            const productId = (0, node_crypto_1.randomUUID)();
            const dbVariants = grp.variants.map((v) => {
                const variant = {
                    id: (0, node_crypto_1.randomUUID)(),
                    storeId,
                    productId,
                    sku: v.sku,
                    pricePiasters: v.pricePiasters,
                    compareAtPricePiasters: v.compareAtPricePiasters,
                    costPricePiasters: v.costPricePiasters,
                    weightGrams: v.weightGrams,
                    stockQty: v.stockQty,
                    lowStockThreshold: 5,
                    trackInventory: true,
                    allowBackorder: false,
                    imageUrl: v.imageUrl,
                    options: v.options,
                };
                this.database.db.variants.set(variant.id, variant);
                importedVariants += 1;
                return variant;
            });
            const optionDefinitions = Array.from(grp.optionsMap.entries()).map(([name, set]) => ({
                name,
                values: Array.from(set),
            }));
            const product = {
                id: productId,
                storeId,
                titleAr: grp.titleAr,
                titleEn: grp.titleEn,
                slug: grp.slug,
                status: grp.status,
                tags: grp.tags,
                optionDefinitions,
                images: grp.images,
                seoTitle: grp.titleAr,
                variants: dbVariants,
                createdAt: now,
                updatedAt: now,
            };
            this.database.db.products.set(productId, product);
            importedProducts += 1;
        }
        if (importedProducts > 0) {
            store.checklist.firstProductAdded = true;
            this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
            this.database.recordAudit({
                storeId,
                actorType: 'merchant',
                actorId,
                action: 'catalog.csv_imported',
                entity: 'product',
                after: { importedProducts, importedVariants, failedCount: failedRows.length },
            });
        }
        return {
            totalRows,
            importedProducts,
            importedVariants,
            failedRows,
            durationMs: Date.now() - startMs,
        };
    }
    exportProductsCsv(storeId) {
        const products = this.listProducts(storeId);
        const lines = [this.getCsvTemplate().trim()];
        for (const p of products) {
            for (const v of p.variants) {
                const optEntries = Object.entries(v.options);
                const row = [
                    this.escapeCsv(p.titleAr),
                    this.escapeCsv(p.titleEn ?? ''),
                    p.slug,
                    v.sku,
                    (0, money_1.piastersToEgp)(v.pricePiasters).toFixed(2),
                    v.compareAtPricePiasters !== undefined ? (0, money_1.piastersToEgp)(v.compareAtPricePiasters).toFixed(2) : '',
                    v.costPricePiasters !== undefined ? (0, money_1.piastersToEgp)(v.costPricePiasters).toFixed(2) : '',
                    String(v.stockQty),
                    String(v.weightGrams),
                    this.escapeCsv(p.tags.join('|')),
                    p.images[0]?.url ?? '',
                    p.status,
                    optEntries[0]?.[0] ?? '',
                    optEntries[0]?.[1] ?? '',
                    optEntries[1]?.[0] ?? '',
                    optEntries[1]?.[1] ?? '',
                ];
                lines.push(row.join(','));
            }
        }
        return lines.join('\n');
    }
    /**
     * Direct-to-S3 signed media upload with MIME validation, 10MB limit, EICAR malware scan,
     * WebP/AVIF & responsive sizes on isolated media-cdn.matjary.com domain (FR-CAT-003, NFR-SEC-011).
     */
    createSignedMediaUpload(storeId, params) {
        this.database.getStoreOrThrow(storeId);
        try {
            return this.database.adapters.media.createPresignedUpload({
                storeId,
                ...params,
            });
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'Media upload validation failed';
            if (msg.startsWith('UNSUPPORTED_MEDIA_TYPE')) {
                throw new common_1.HttpException({ code: 'UNSUPPORTED_MEDIA_TYPE', message: msg }, common_1.HttpStatus.UNSUPPORTED_MEDIA_TYPE);
            }
            if (msg.startsWith('FILE_SIZE_LIMIT_EXCEEDED')) {
                throw new common_1.HttpException({ code: 'FILE_SIZE_LIMIT_EXCEEDED', message: msg }, common_1.HttpStatus.PAYLOAD_TOO_LARGE);
            }
            if (msg.startsWith('MALWARE_DETECTED')) {
                throw new common_1.HttpException({ code: 'MALWARE_DETECTED_IN_UPLOAD', message: msg }, common_1.HttpStatus.UNPROCESSABLE_ENTITY);
            }
            throw new common_1.BadRequestException(msg);
        }
    }
    // ========================================================
    // Phase 2 Sprint 16: Reviews, Recommendations & Quick View
    // ========================================================
    /**
     * Submits a customer product review with verified purchase detection (FR-CAT-015).
     */
    submitProductReview(storeId, input) {
        this.getProduct(storeId, input.productId);
        if (input.rating < 1 || input.rating > 5) {
            throw new common_1.BadRequestException('Rating must be between 1 and 5 stars');
        }
        if (!input.customerName || !input.reviewText) {
            throw new common_1.BadRequestException('Customer name and review text are required');
        }
        let verifiedPurchase = false;
        if (input.customerPhone) {
            const normPhone = (0, eg_geo_1.normalizeEgyptianPhone)(input.customerPhone);
            const orders = this.database.db.filterByTenant(storeId, this.database.db.orders.values());
            verifiedPurchase = orders.some((o) => o.customerPhone === (normPhone ?? input.customerPhone) &&
                (o.status === 'delivered' || o.status === 'completed') &&
                o.items.some((item) => item.productId === input.productId));
        }
        const review = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            productId: input.productId,
            customerName: input.customerName.trim(),
            customerPhone: input.customerPhone,
            rating: Math.round(input.rating),
            reviewText: input.reviewText.trim(),
            verifiedPurchase,
            status: 'pending',
            createdAt: new Date().toISOString(),
        };
        this.database.db.productReviews.set(review.id, review);
        return review;
    }
    listProductReviews(storeId, productId, options) {
        this.getProduct(storeId, productId);
        let reviews = this.database.db
            .filterByTenant(storeId, this.database.db.productReviews.values())
            .filter((r) => r.productId === productId);
        if (!options?.includeAllStatuses) {
            reviews = reviews.filter((r) => r.status === 'approved');
        }
        return reviews.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    moderateProductReview(storeId, actorId, reviewId, decision) {
        const review = this.database.db.assertTenant(storeId, this.database.db.productReviews.get(reviewId));
        review.status = decision;
        review.moderatedAt = new Date().toISOString();
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: `catalog.review.${decision}`,
            entity: 'product_review',
            entityId: review.id,
            after: { status: review.status },
        });
        return review;
    }
    /**
     * Related, upsell, and cross-sell product recommendations (FR-CAT-014).
     */
    getProductRecommendations(storeId, productId) {
        const product = this.getProduct(storeId, productId);
        const allProducts = this.database.db
            .filterByTenant(storeId, this.database.db.products.values())
            .filter((p) => p.id !== productId && p.status === 'active');
        let related = [];
        if (product.relatedProductIds && product.relatedProductIds.length > 0) {
            related = allProducts.filter((p) => product.relatedProductIds.includes(p.id));
        }
        if (related.length === 0 && product.categoryId) {
            related = allProducts.filter((p) => p.categoryId === product.categoryId).slice(0, 4);
        }
        let crossSells = [];
        if (product.crossSellProductIds && product.crossSellProductIds.length > 0) {
            crossSells = allProducts.filter((p) => product.crossSellProductIds.includes(p.id));
        }
        if (crossSells.length === 0) {
            crossSells = allProducts.filter((p) => p.tags.some((t) => product.tags.includes(t))).slice(0, 4);
        }
        const basePrice = Math.min(...product.variants.map((v) => v.pricePiasters));
        const upsells = allProducts
            .filter((p) => Math.min(...p.variants.map((v) => v.pricePiasters)) > basePrice)
            .slice(0, 4);
        return { related, crossSells, upsells };
    }
    /**
     * Quick View payload for modal and mobile sticky cart (FR-STF-012).
     */
    getQuickView(storeId, productIdOrSlug) {
        const all = this.database.db.filterByTenant(storeId, this.database.db.products.values());
        const prod = all.find((p) => p.id === productIdOrSlug || p.slug === productIdOrSlug);
        if (!prod) {
            throw new common_1.NotFoundException(`Product '${productIdOrSlug}' not found`);
        }
        const minPricePiasters = Math.min(...prod.variants.map((v) => v.pricePiasters));
        const maxPricePiasters = Math.max(...prod.variants.map((v) => v.pricePiasters));
        const inStock = prod.variants.some((v) => v.stockQty > 0);
        return {
            id: prod.id,
            titleAr: prod.titleAr,
            titleEn: prod.titleEn,
            slug: prod.slug,
            badge: prod.badge,
            videoUrl: prod.videoUrl,
            images: prod.images,
            minPricePiasters,
            maxPricePiasters,
            inStock,
            optionDefinitions: prod.optionDefinitions,
            variants: prod.variants.map((v) => ({
                id: v.id,
                sku: v.sku,
                pricePiasters: v.pricePiasters,
                stockQty: v.stockQty,
                options: v.options,
            })),
        };
    }
    parseCsvRow(line) {
        const out = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (ch === '"') {
                if (inQuotes && line[i + 1] === '"') {
                    current += '"';
                    i += 1;
                }
                else {
                    inQuotes = !inQuotes;
                }
            }
            else if (ch === ',' && !inQuotes) {
                out.push(current);
                current = '';
            }
            else {
                current += ch;
            }
        }
        out.push(current);
        return out;
    }
    escapeCsv(val) {
        if (val.includes(',') || val.includes('"') || val.includes('\n')) {
            return `"${val.replace(/"/g, '""')}"`;
        }
        return val;
    }
    /**
     * Generates product feeds for external ad & marketplace platforms:
     * Meta Catalog (CSV) and Google Merchant Center (RSS 2.0 XML) (FR-CAT-017).
     */
    generateProductFeed(storeId, format, baseUrl = 'https://matjary.com') {
        const store = this.database.getStoreOrThrow(storeId);
        const products = this.listProducts(storeId).filter((p) => p.status === 'active');
        const storeUrl = `https://${store.subdomain}.matjary.com`;
        if (format === 'meta') {
            const headers = ['id', 'title', 'description', 'availability', 'condition', 'price', 'link', 'image_link', 'brand'];
            const rows = [headers.join(',')];
            for (const p of products) {
                for (const v of p.variants) {
                    const inStock = !v.trackInventory || v.stockQty > 0;
                    const availability = inStock ? 'in stock' : 'out of stock';
                    const price = `${(0, money_1.piastersToEgp)(v.pricePiasters).toFixed(2)} EGP`;
                    const link = `${storeUrl}/products/${p.slug}?variant=${v.id}`;
                    const imageLink = p.images[0]?.url || `${baseUrl}/placeholder.png`;
                    const brand = store.name;
                    const desc = p.descriptionAr || p.titleAr;
                    rows.push([
                        this.escapeCsv(v.sku || v.id),
                        this.escapeCsv(p.titleAr + (p.titleEn ? ` - ${p.titleEn}` : '')),
                        this.escapeCsv(desc),
                        availability,
                        'new',
                        price,
                        link,
                        imageLink,
                        this.escapeCsv(brand),
                    ].join(','));
                }
            }
            return {
                mimeType: 'text/csv; charset=utf-8',
                content: rows.join('\n'),
            };
        }
        else {
            const itemsXml = products.flatMap((p) => {
                return p.variants.map((v) => {
                    const inStock = !v.trackInventory || v.stockQty > 0;
                    const availability = inStock ? 'in_stock' : 'out_of_stock';
                    const price = `${(0, money_1.piastersToEgp)(v.pricePiasters).toFixed(2)} EGP`;
                    const link = `${storeUrl}/products/${p.slug}?variant=${v.id}`;
                    const imageLink = p.images[0]?.url || `${baseUrl}/placeholder.png`;
                    const desc = p.descriptionAr || p.titleAr;
                    return `    <item>
      <g:id>${this.escapeXml(v.sku || v.id)}</g:id>
      <g:title>${this.escapeXml(p.titleAr)}</g:title>
      <g:description>${this.escapeXml(desc)}</g:description>
      <g:link>${this.escapeXml(link)}</g:link>
      <g:image_link>${this.escapeXml(imageLink)}</g:image_link>
      <g:availability>${availability}</g:availability>
      <g:price>${price}</g:price>
      <g:condition>new</g:condition>
      <g:brand>${this.escapeXml(store.name)}</g:brand>
    </item>`;
                });
            }).join('\n');
            const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${this.escapeXml(store.name)} Products</title>
    <link>${storeUrl}</link>
    <description>${this.escapeXml(store.name)} Google Merchant Center Feed</description>
${itemsXml}
  </channel>
</rss>`;
            return {
                mimeType: 'application/xml; charset=utf-8',
                content: xml,
            };
        }
    }
    escapeXml(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }
    // ========================================================
    // Phase 3: Digital Products, Customization & AI Copy (Milestone M8)
    // ========================================================
    addLicenseKeys(storeId, actorId, productId, keys) {
        const product = this.getProduct(storeId, productId);
        if (product.productType !== 'digital') {
            throw new common_1.BadRequestException('License keys can only be added to digital products');
        }
        product.digitalLicenseKeys = [...(product.digitalLicenseKeys || []), ...keys];
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'add_digital_license_keys',
            entity: 'product',
            entityType: 'product',
            entityId: productId,
            metadata: { addedCount: keys.length, totalAvailable: product.digitalLicenseKeys.length },
        });
        return product.digitalLicenseKeys.length;
    }
    dispenseLicenseKey(storeId, productId) {
        const product = this.getProduct(storeId, productId);
        if (!product.digitalLicenseKeys || product.digitalLicenseKeys.length === 0) {
            return null;
        }
        const key = product.digitalLicenseKeys.shift();
        return key;
    }
    validateCustomizationValues(customizationFields, values) {
        if (!customizationFields || customizationFields.length === 0)
            return true;
        for (const field of customizationFields) {
            if (field.required && (!values[field.id] || !values[field.id].trim())) {
                throw new common_1.BadRequestException(`Missing required customization field: '${field.labelAr}'`);
            }
            if (field.type === 'select' && field.options && values[field.id]) {
                if (!field.options.includes(values[field.id])) {
                    throw new common_1.BadRequestException(`Invalid option selected for '${field.labelAr}'`);
                }
            }
        }
        return true;
    }
    /**
     * Generates AI product description (FR-CAT-016) in Arabic and English across 5 commercial tones.
     */
    generateAiDescription(params) {
        const tone = params.tone || 'persuasive';
        const kw = params.keywords?.join(', ') || '';
        const toneModifiers = {
            professional: {
                ar: 'صُمم هذا المنتج وفق أعلى معايير الجودة والاعتمادية ليضمن لك أفضل تجربة عملية واستدامة يومية.',
                en: 'Engineered to the highest standards of quality and dependability for everyday excellence.',
            },
            persuasive: {
                ar: 'احصل على التميز والأناقة الفائقة مع هذا الاختيار الفريد الذي يجمع بين التصميم العصري والأداء المبهر بسعر لا يُقاوم!',
                en: 'Elevate your daily routine with this outstanding choice that combines modern aesthetics with unbeatable value!',
            },
            friendly: {
                ar: 'منتج رائع وعملي جداً ومناسب لكل أفراد العائلة، هيسهل عليك يومك ويضيف لمسة سعادة لبيتك!',
                en: 'A wonderful, practical product loved by the whole family, designed to brighten your everyday moments!',
            },
            luxurious: {
                ar: 'تحفة فنية تجسد الفخامة والأناقة الراقية، صُنعت بعناية فائقة لتليق بأصحاب الذوق الرفيع.',
                en: 'A masterpiece embodying pure luxury and refined elegance, crafted for the most discerning connoisseurs.',
            },
            concise: {
                ar: 'تصميم عملي، خامات ممتازة، وأداء مضمون.',
                en: 'Practical design, premium materials, and reliable performance.',
            },
        };
        const mod = toneModifiers[tone] || toneModifiers.persuasive;
        const descriptionAr = `استمتع بتجربة فريدة مع ${params.title}. ${mod.ar} ${kw ? `يتميز بـ: ${kw}.` : ''} اطلبه الآن مع شحن سريع لجميع محافظات مصر والدفع عند الاستلام.`;
        const descriptionEn = `Experience the excellence of ${params.title}. ${mod.en} ${kw ? `Key highlights: ${kw}.` : ''} Order now with fast nationwide delivery and Cash on Delivery.`;
        return {
            descriptionAr,
            descriptionEn,
            bulletPointsAr: [
                'جودة تصنيع فائقة وخامات أصلية 100%',
                'تصميم عملي ومريح للاستخدام اليومي',
                'ضمان استبدال واسترجاع لمدة 14 يوماً وفق حماية المستهلك',
                'توصيل سريع لكافة المحافظات مع ميزة المعاينة قبل الاستلام',
            ],
            bulletPointsEn: [
                '100% genuine premium materials and build quality',
                'Ergonomic, user-friendly design for daily use',
                '14-day hassle-free returns per consumer protection guidelines',
                'Fast courier shipping nationwide with inspection upon delivery',
            ],
            seoMetaAr: `تسوق ${params.title} بأفضل سعر في مصر مع ضمان الجودة وشحن سريع لجميع المحافظات.`,
            seoMetaEn: `Buy ${params.title} online at the best price in Egypt. Fast shipping and COD available.`,
        };
    }
};
exports.CatalogService = CatalogService;
exports.CatalogService = CatalogService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService,
        entitlements_service_js_1.EntitlementsService])
], CatalogService);
//# sourceMappingURL=catalog.service.js.map