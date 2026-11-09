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
exports.StorefrontService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const eg_geo_1 = require("@matjary/eg-geo");
const money_1 = require("@matjary/money");
const schemas_1 = require("@matjary/schemas");
const themes_1 = require("@matjary/themes");
const catalog_service_js_1 = require("../catalog/catalog.service.js");
const database_service_js_1 = require("../core/database.service.js");
const entitlements_service_js_1 = require("../core/entitlements.service.js");
const types_js_1 = require("../core/types.js");
let StorefrontService = class StorefrontService {
    database;
    entitlements;
    catalog;
    constructor(database, entitlements, catalog) {
        this.database = database;
        this.entitlements = entitlements;
        this.catalog = catalog;
    }
    /**
     * Resolves public storefront by storeId, subdomain, or verified custom domain,
     * enforcing suspended store gate (FR-SUB-006) & maintenance password gate (FR-ONB-014).
     */
    resolvePublicStore(params) {
        let store;
        if (params.hostname) {
            store = this.database.findStoreByVerifiedCustomDomain(params.hostname);
            if (!store && params.hostname.toLowerCase().endsWith('.matjary.com')) {
                const sub = params.hostname.toLowerCase().split('.')[0];
                store = this.database.findStoreBySubdomain(sub);
            }
        }
        if (!store && params.subdomain) {
            store = this.database.findStoreBySubdomain(params.subdomain);
        }
        if (!store && params.storeId) {
            store = this.database.db.stores.get(params.storeId);
        }
        if (!store) {
            throw new common_1.NotFoundException('Storefront not found');
        }
        const sub = this.database.db.subscriptions.get(store.id);
        if (store.status === 'suspended' ||
            store.status === 'closed' ||
            sub?.status === 'suspended') {
            throw new common_1.ServiceUnavailableException({
                code: 'STORE_TEMPORARILY_UNAVAILABLE',
                messageAr: 'المتجر غير متاح مؤقتاً',
                messageEn: 'Store temporarily unavailable',
            });
        }
        if (store.maintenanceMode) {
            if (!store.maintenancePassword || params.maintenancePassword !== store.maintenancePassword) {
                throw new common_1.ForbiddenException({
                    code: 'STORE_MAINTENANCE_MODE',
                    passwordProtected: Boolean(store.maintenancePassword),
                    messageAr: 'المتجر في وضع الصيانة قبل الإطلاق',
                    messageEn: 'Store is currently in maintenance mode',
                });
            }
        }
        return store;
    }
    getPublicStoreBootstrap(params) {
        const store = this.resolvePublicStore(params);
        const hasPixels = Boolean(store.pixelsConfig.metaPixelId ||
            store.pixelsConfig.ga4MeasurementId ||
            store.pixelsConfig.tiktokPixelId ||
            store.pixelsConfig.snapchatPixelId);
        const waDigits = store.whatsappNumber.replace(/\D/g, '');
        return {
            id: store.id,
            name: store.name,
            nameAr: store.nameAr || store.name,
            nameEn: store.nameEn || store.name,
            category: store.category,
            subdomain: store.subdomain,
            defaultLanguage: store.defaultLanguage,
            enabledLanguages: store.enabledLanguages,
            currency: store.currency,
            timezone: store.timezone,
            logoUrl: store.logoUrl,
            faviconUrl: store.faviconUrl,
            whatsappNumber: store.whatsappNumber,
            contactEmail: store.contactEmail,
            contactPhone: store.contactPhone,
            address: store.address,
            whatsappChatUrl: `https://wa.me/${waDigits}?text=${encodeURIComponent(`مرحباً ${store.nameAr || store.name}، لدي استفسار`)}`,
            themeConfig: structuredClone(store.themeConfig),
            navigationMenus: structuredClone(store.navigationMenus),
            settings: structuredClone(store.settings),
            categories: this.catalog.listCategories(store.id),
            publicPixels: {
                metaPixelId: store.pixelsConfig.metaPixelId,
                ga4MeasurementId: store.pixelsConfig.ga4MeasurementId,
                googleAdsId: store.pixelsConfig.googleAdsId,
                tiktokPixelId: store.pixelsConfig.tiktokPixelId,
                snapchatPixelId: store.pixelsConfig.snapchatPixelId,
            },
            customCodeConfig: store.customCodeConfig?.active ? store.customCodeConfig : undefined,
            cookieConsentRequired: hasPixels,
            cacheControl: 'public, s-maxage=60, stale-while-revalidate=86400',
        };
    }
    /**
     * Typo-tolerant Arabic & English product search, multi-facet filtering, and sorting (FR-STF-003, 004).
     */
    searchPublicProducts(storeId, query = {}, maintenancePassword) {
        const store = this.resolvePublicStore({ storeId, maintenancePassword });
        let products = this.database.db
            .filterByTenant(store.id, this.database.db.products.values())
            .filter((p) => p.status === 'active');
        // Collection filter
        if (query.collectionSlug) {
            const col = this.database.db
                .filterByTenant(store.id, this.database.db.collections.values())
                .find((c) => c.slug === query.collectionSlug);
            if (!col)
                return [];
            const allowedIds = new Set(col.productIds);
            products = products.filter((p) => allowedIds.has(p.id));
        }
        // Hierarchical category filter (matches selected category & descendants)
        if (query.categoryId) {
            const categoryIds = this.collectDescendantCategoryIds(store.id, query.categoryId);
            products = products.filter((p) => p.categoryId && categoryIds.has(p.categoryId));
        }
        // Hide out-of-stock setting or explicit inStockOnly filter (FR-INV-004)
        const enforceInStock = store.settings.hideOutOfStock || Boolean(query.inStockOnly);
        if (enforceInStock) {
            products = products.filter((p) => this.isProductInStock(p));
        }
        // Price range filter
        if (query.minPricePiasters !== undefined) {
            products = products.filter((p) => p.variants.some((v) => v.pricePiasters >= query.minPricePiasters));
        }
        if (query.maxPricePiasters !== undefined) {
            products = products.filter((p) => p.variants.some((v) => v.pricePiasters <= query.maxPricePiasters));
        }
        // Variant option values filter (e.g. { Size: 'L', Color: 'أبيض' })
        if (query.options && Object.keys(query.options).length > 0) {
            const reqEntries = Object.entries(query.options);
            products = products.filter((p) => p.variants.some((v) => reqEntries.every(([optName, optVal]) => v.options[optName] === optVal)));
        }
        // Typo-tolerant Arabic & Latin search (FR-STF-003)
        if (query.q && query.q.trim()) {
            const q = query.q.trim();
            products = products.filter((p) => {
                const searchableCorpus = [
                    p.titleAr,
                    p.titleEn ?? '',
                    p.descriptionAr ?? '',
                    p.descriptionEn ?? '',
                    ...p.tags,
                    ...p.variants.map((v) => v.sku),
                ].join(' ');
                return (0, eg_geo_1.fuzzyArabicMatch)(searchableCorpus, q, 1);
            });
        }
        // Sorting: newest, price_asc, price_desc, best_selling (FR-STF-004)
        const sortMode = query.sort ?? 'newest';
        if (sortMode === 'price_asc') {
            products.sort((a, b) => this.minVariantPrice(a) - this.minVariantPrice(b));
        }
        else if (sortMode === 'price_desc') {
            products.sort((a, b) => this.minVariantPrice(b) - this.minVariantPrice(a));
        }
        else if (sortMode === 'best_selling') {
            const soldCounts = this.computeProductSoldCounts(store.id);
            products.sort((a, b) => (soldCounts.get(b.id) ?? 0) - (soldCounts.get(a.id) ?? 0));
        }
        else {
            products.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        }
        return products.map((p) => this.toPublicProduct(store, p));
    }
    getPublicProductBySlug(storeId, slug, maintenancePassword) {
        const store = this.resolvePublicStore({ storeId, maintenancePassword });
        const product = this.database.db
            .filterByTenant(store.id, this.database.db.products.values())
            .find((p) => p.slug === slug && p.status === 'active');
        if (!product) {
            throw new common_1.NotFoundException(`Product '${slug}' not found`);
        }
        return {
            ...this.toPublicProduct(store, product),
            jsonLd: this.catalog.generateProductJsonLd(store.id, product.id),
        };
    }
    getPublicPage(storeId, slug, maintenancePassword) {
        const store = this.resolvePublicStore({ storeId, maintenancePassword });
        const page = this.database.db
            .filterByTenant(store.id, this.database.db.pages.values())
            .find((p) => p.slug === slug && p.published);
        if (!page) {
            throw new common_1.NotFoundException(`Page '${slug}' not found`);
        }
        return page;
    }
    generateSitemapXml(storeId) {
        const store = this.resolvePublicStore({ storeId });
        const baseUrl = `https://${store.subdomain}.matjary.com`;
        const urls = [`<url><loc>${baseUrl}/</loc></url>`];
        for (const p of this.database.db.filterByTenant(store.id, this.database.db.products.values())) {
            if (p.status === 'active') {
                urls.push(`<url><loc>${baseUrl}/products/${p.slug}</loc></url>`);
            }
        }
        for (const pg of this.database.db.filterByTenant(store.id, this.database.db.pages.values())) {
            if (pg.published) {
                urls.push(`<url><loc>${baseUrl}/pages/${pg.slug}</loc></url>`);
            }
        }
        return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
    }
    generateRobotsTxt(storeId) {
        const store = this.resolvePublicStore({ storeId });
        return `User-agent: *\nAllow: /\nDisallow: /checkout\nSitemap: https://${store.subdomain}.matjary.com/sitemap.xml\n`;
    }
    // ==========================================================
    // Store Builder, Themes, Pages, Navigation & Custom Domains
    // ==========================================================
    listAvailableThemes() {
        return themes_1.CORE_THEMES;
    }
    updateThemeAndSections(storeId, actorId, input) {
        const store = this.database.getStoreOrThrow(storeId);
        // Snapshot current theme state before modifying (keep up to 10 versions - FR-STB-010)
        const existingVersions = this.database.db.filterByTenant(storeId, this.database.db.themeVersions.values())
            .sort((a, b) => b.versionNumber - a.versionNumber);
        const nextVersionNumber = (existingVersions[0]?.versionNumber ?? 0) + 1;
        const versionSnapshot = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            versionNumber: nextVersionNumber,
            name: `Snapshot v${nextVersionNumber}`,
            themeConfig: structuredClone(store.themeConfig),
            createdBy: actorId,
            createdAt: new Date().toISOString(),
        };
        this.database.db.themeVersions.set(versionSnapshot.id, versionSnapshot);
        if (existingVersions.length >= 10) {
            const excess = existingVersions.slice(9);
            for (const oldVer of excess) {
                this.database.db.themeVersions.delete(oldVer.id);
            }
        }
        if (input.themeId) {
            const theme = (0, themes_1.getThemeById)(input.themeId);
            if (!theme) {
                throw new common_1.NotFoundException(`Theme '${input.themeId}' does not exist`);
            }
            const themeChanged = store.themeConfig.themeId !== theme.id;
            store.themeConfig.themeId = theme.id;
            if (!input.sections && (themeChanged || !store.themeConfig.sections?.length)) {
                const nameAr = (store.nameAr || store.name).trim();
                const nameEn = (store.nameEn || store.name).trim();
                store.themeConfig.sections = theme.sections.map((s) => {
                    const sSettings = structuredClone(s.settings);
                    if (s.type === 'hero_banner') {
                        if (store.category === 'grocery') {
                            sSettings.titleAr = `أشهى المأكولات والمنتجات الطازجة من ${nameAr}`;
                            sSettings.titleEn = `Fresh Products and Delicious Foods by ${nameEn}`;
                        }
                        else {
                            sSettings.titleAr = `أحدث تشكيلات ${nameAr}`;
                            sSettings.titleEn = `Latest Collections from ${nameEn}`;
                        }
                    }
                    return {
                        id: s.id,
                        type: s.type,
                        visible: s.visible ?? true,
                        settings: sSettings,
                    };
                });
            }
        }
        if (input.sections) {
            store.themeConfig.sections = structuredClone(input.sections);
        }
        store.checklist.themeCustomized = true;
        store.updatedAt = new Date().toISOString();
        const purgeResult = this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'storefront.theme_published',
            entity: 'store',
            entityId: storeId,
            after: { themeId: store.themeConfig.themeId, sectionsCount: store.themeConfig.sections.length },
        });
        return {
            themeConfig: store.themeConfig,
            edgeCache: purgeResult,
        };
    }
    listThemeVersions(storeId) {
        return this.database.db.filterByTenant(storeId, this.database.db.themeVersions.values())
            .sort((a, b) => b.versionNumber - a.versionNumber);
    }
    rollbackThemeVersion(storeId, actorId, versionId) {
        const store = this.database.getStoreOrThrow(storeId);
        const version = this.database.db.assertTenant(storeId, this.database.db.themeVersions.get(versionId));
        // Save current as a version before rolling back
        const existingVersions = this.listThemeVersions(storeId);
        const nextVersionNumber = (existingVersions[0]?.versionNumber ?? 0) + 1;
        const currentSnapshot = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            versionNumber: nextVersionNumber,
            name: `Pre-rollback snapshot v${nextVersionNumber}`,
            themeConfig: structuredClone(store.themeConfig),
            createdBy: actorId,
            createdAt: new Date().toISOString(),
        };
        this.database.db.themeVersions.set(currentSnapshot.id, currentSnapshot);
        store.themeConfig = structuredClone(version.themeConfig);
        store.updatedAt = new Date().toISOString();
        const purgeResult = this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'storefront.theme_rollback',
            entity: 'store',
            entityId: storeId,
            after: { restoredVersion: version.versionNumber, themeId: store.themeConfig.themeId },
        });
        return {
            restoredVersion: version.versionNumber,
            themeConfig: store.themeConfig,
            edgeCache: purgeResult,
        };
    }
    updateAnnouncementsAndPopups(storeId, actorId, config) {
        const store = this.database.getStoreOrThrow(storeId);
        store.announcements = structuredClone(config);
        store.updatedAt = new Date().toISOString();
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'storefront.announcements_updated',
            entity: 'store',
            entityId: storeId,
            after: config,
        });
        return store.announcements;
    }
    getAnnouncementsAndPopups(storeId) {
        const store = this.database.getStoreOrThrow(storeId);
        return store.announcements ?? {
            bar: { enabled: false, textAr: '' },
            popup: { enabled: false, titleAr: '', bodyAr: '', type: 'promotion' },
        };
    }
    updateBranding(storeId, actorId, branding) {
        const store = this.database.getStoreOrThrow(storeId);
        if (branding.logoUrl !== undefined)
            store.logoUrl = branding.logoUrl;
        if (branding.faviconUrl !== undefined)
            store.faviconUrl = branding.faviconUrl;
        if (branding.primaryColor !== undefined)
            store.themeConfig.primaryColor = branding.primaryColor;
        if (branding.accentColor !== undefined)
            store.themeConfig.accentColor = branding.accentColor;
        if (branding.arabicFont !== undefined)
            store.themeConfig.arabicFont = branding.arabicFont;
        if (branding.buttonStyle !== undefined)
            store.themeConfig.buttonStyle = branding.buttonStyle;
        store.checklist.themeCustomized = true;
        store.updatedAt = new Date().toISOString();
        const purgeResult = this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'storefront.branding_updated',
            entity: 'store',
            entityId: storeId,
        });
        return {
            logoUrl: store.logoUrl,
            faviconUrl: store.faviconUrl,
            themeConfig: store.themeConfig,
            edgeCache: purgeResult,
        };
    }
    upsertPage(storeId, actorId, rawInput) {
        const store = this.database.getStoreOrThrow(storeId);
        const input = (0, types_js_1.validateWithZod)(schemas_1.StorePageSchema, rawInput);
        // Sanitize script tags against XSS (NFR-SEC-005)
        const sanitizeHtml = (html) => html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
        const existing = this.database.db
            .filterByTenant(storeId, this.database.db.pages.values())
            .find((p) => p.slug === input.slug);
        const now = new Date().toISOString();
        if (existing) {
            existing.titleAr = input.titleAr;
            existing.titleEn = input.titleEn;
            existing.contentAr = sanitizeHtml(input.contentAr);
            existing.contentEn = input.contentEn ? sanitizeHtml(input.contentEn) : undefined;
            existing.published = input.published;
            existing.updatedAt = now;
            this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
            return existing;
        }
        const page = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            slug: input.slug,
            titleAr: input.titleAr,
            titleEn: input.titleEn,
            contentAr: sanitizeHtml(input.contentAr),
            contentEn: input.contentEn ? sanitizeHtml(input.contentEn) : undefined,
            published: input.published,
            updatedAt: now,
        };
        this.database.db.pages.set(page.id, page);
        this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'storefront.page_saved',
            entity: 'page',
            entityId: page.id,
            after: { slug: page.slug, published: page.published },
        });
        return page;
    }
    listPages(storeId) {
        return this.database.db.filterByTenant(storeId, this.database.db.pages.values());
    }
    deletePage(storeId, actorId, pageId) {
        const store = this.database.getStoreOrThrow(storeId);
        const page = this.database.db.assertTenant(storeId, this.database.db.pages.get(pageId));
        this.database.db.pages.delete(page.id);
        this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'storefront.page_deleted',
            entity: 'page',
            entityId: pageId,
        });
        return { deleted: true, pageId };
    }
    getLegalTemplates() {
        return themes_1.LEGAL_PAGE_TEMPLATES;
    }
    updateNavigationMenus(storeId, actorId, menus) {
        const store = this.database.getStoreOrThrow(storeId);
        if (menus.header) {
            store.navigationMenus.header = menus.header.map((item) => (0, types_js_1.validateWithZod)(schemas_1.NavMenuItemSchema, item));
        }
        if (menus.footer) {
            for (const f of menus.footer) {
                if (!f.labelAr || !f.url) {
                    throw new common_1.BadRequestException('Footer menu items require labelAr and url');
                }
            }
            store.navigationMenus.footer = structuredClone(menus.footer);
        }
        store.updatedAt = new Date().toISOString();
        this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'storefront.menus_updated',
            entity: 'store',
            entityId: storeId,
        });
        return store.navigationMenus;
    }
    /**
     * Connects custom domain with Cloudflare DNS CNAME & TXT verification instructions (FR-STB-008).
     */
    connectCustomDomain(storeId, actorId, rawInput) {
        this.database.getStoreOrThrow(storeId);
        this.entitlements.assertCustomDomainAllowed(storeId);
        const input = (0, types_js_1.validateWithZod)(schemas_1.ConnectCustomDomainSchema, rawInput);
        for (const d of this.database.db.domains.values()) {
            if (d.hostname === input.hostname) {
                throw new common_1.ConflictException(`Domain '${input.hostname}' is already registered`);
            }
        }
        const cfInstructions = this.database.adapters.cloudflare.provisionCustomHostname(storeId, input.hostname);
        const domain = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            hostname: input.hostname,
            cnameTarget: cfInstructions.cnameTarget,
            txtVerificationName: cfInstructions.txtVerificationName,
            txtVerificationValue: cfInstructions.txtVerificationValue,
            dnsStatus: 'pending',
            sslStatus: 'pending',
            createdAt: new Date().toISOString(),
        };
        this.database.db.domains.set(domain.id, domain);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'storefront.domain_connected',
            entity: 'custom_domain',
            entityId: domain.id,
            after: { hostname: domain.hostname },
        });
        return domain;
    }
    /**
     * Verifies DNS CNAME / TXT records and automatically activates SSL certificate (FR-STB-008).
     */
    verifyCustomDomainDns(storeId, actorId, domainId, dnsRecords) {
        const store = this.database.getStoreOrThrow(storeId);
        const domain = this.database.db.assertTenant(storeId, this.database.db.domains.get(domainId));
        const cnameValid = !dnsRecords?.cname || dnsRecords.cname === domain.cnameTarget;
        const txtValid = !dnsRecords?.txt || dnsRecords.txt === domain.txtVerificationValue;
        if (!cnameValid || !txtValid) {
            domain.dnsStatus = 'failed';
            return domain;
        }
        domain.dnsStatus = 'verified';
        domain.sslStatus = 'active';
        domain.verifiedAt = new Date().toISOString();
        this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'storefront.domain_verified',
            entity: 'custom_domain',
            entityId: domain.id,
            after: { hostname: domain.hostname, dnsStatus: 'verified', sslStatus: 'active' },
        });
        return domain;
    }
    getDomain(storeId, domainId) {
        return this.database.db.assertTenant(storeId, this.database.db.domains.get(domainId));
    }
    listCustomDomains(storeId) {
        return this.database.db.filterByTenant(storeId, this.database.db.domains.values());
    }
    toPublicProduct(store, product) {
        const waDigits = store.whatsappNumber.replace(/\D/g, '');
        const primaryVariant = product.variants[0];
        const priceLabel = primaryVariant ? (0, money_1.formatEgp)(primaryVariant.pricePiasters, 'ar') : '';
        const waOrderMessage = `مرحباً ${store.name}، أرغب في طلب المنتج: ${product.titleAr} (${priceLabel}) - https://${store.subdomain}.matjary.com/products/${product.slug}`;
        return {
            id: product.id,
            titleAr: product.titleAr,
            titleEn: product.titleEn,
            descriptionAr: product.descriptionAr,
            descriptionEn: product.descriptionEn,
            slug: product.slug,
            tags: product.tags,
            categoryId: product.categoryId,
            industry: store.category,
            createdAt: product.createdAt,
            optionDefinitions: product.optionDefinitions,
            images: product.images,
            seoTitle: product.seoTitle,
            seoDescription: product.seoDescription,
            inStock: this.isProductInStock(product),
            orderViaWhatsappUrl: `https://wa.me/${waDigits}?text=${encodeURIComponent(waOrderMessage)}`,
            variants: product.variants.map((v) => ({
                id: v.id,
                sku: v.sku,
                pricePiasters: v.pricePiasters,
                compareAtPricePiasters: v.compareAtPricePiasters,
                weightGrams: v.weightGrams,
                inStock: !v.trackInventory || v.allowBackorder || v.stockQty > 0,
                stockQty: v.trackInventory ? v.stockQty : undefined,
                imageUrl: v.imageUrl,
                options: v.options,
            })),
        };
    }
    isProductInStock(product) {
        return product.variants.some((v) => !v.trackInventory || v.allowBackorder || v.stockQty > 0);
    }
    minVariantPrice(product) {
        if (product.variants.length === 0)
            return 0;
        return Math.min(...product.variants.map((v) => v.pricePiasters));
    }
    collectDescendantCategoryIds(storeId, rootCategoryId) {
        const categories = this.database.db.filterByTenant(storeId, this.database.db.categories.values());
        const result = new Set([rootCategoryId]);
        let added = true;
        while (added) {
            added = false;
            for (const cat of categories) {
                if (cat.parentId && result.has(cat.parentId) && !result.has(cat.id)) {
                    result.add(cat.id);
                    added = true;
                }
            }
        }
        return result;
    }
    computeProductSoldCounts(storeId) {
        const counts = new Map();
        for (const order of this.database.db.orders.values()) {
            if (order.storeId !== storeId || order.status === 'cancelled')
                continue;
            for (const item of order.items) {
                counts.set(item.productId, (counts.get(item.productId) ?? 0) + item.quantity);
            }
        }
        return counts;
    }
    // ========================================================
    // Phase 3: Custom CSS/Scripts, Blog & Domain Purchase (Milestone M8)
    // ========================================================
    /**
     * Pro-plan gated Custom CSS and verified header/footer scripts (FR-STB-012).
     */
    updateCustomCode(storeId, actorId, input) {
        const store = this.database.getStoreOrThrow(storeId);
        const sub = this.database.db.subscriptions.get(storeId);
        if (!sub || (sub.planCode !== 'pro' && sub.planCode !== 'growth')) {
            throw new common_1.ForbiddenException('Custom CSS and scripts injection requires Pro or Enterprise subscription plan');
        }
        store.customCodeConfig = {
            customCss: input.customCss?.trim(),
            headerScripts: input.headerScripts?.trim(),
            footerScripts: input.footerScripts?.trim(),
            active: input.active,
        };
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'update_custom_code',
            entity: 'store',
            entityType: 'store',
            entityId: storeId,
            metadata: { active: input.active },
        });
        return store.customCodeConfig;
    }
    /**
     * Blog Module: Post Management (FR-STB-013)
     */
    createBlogPost(storeId, actorId, input) {
        this.database.getStoreOrThrow(storeId);
        if (!input.titleAr?.trim())
            throw new common_1.BadRequestException('Blog post Arabic title is required');
        if (!input.slug?.trim())
            throw new common_1.BadRequestException('Blog post slug is required');
        const cleanSlug = input.slug.toLowerCase().replace(/[^a-z0-9\u0621-\u064A-]/g, '-').replace(/-+/g, '-');
        const existing = Array.from(this.database.db.blogPosts.values()).find((p) => p.storeId === storeId && p.slug === cleanSlug);
        if (existing) {
            throw new common_1.ConflictException(`Blog post slug '${cleanSlug}' already exists`);
        }
        const post = {
            id: `post_${(0, node_crypto_1.randomUUID)()}`,
            storeId,
            titleAr: input.titleAr.trim(),
            titleEn: input.titleEn?.trim(),
            slug: cleanSlug,
            excerptAr: input.excerptAr?.trim(),
            excerptEn: input.excerptEn?.trim(),
            contentAr: input.contentAr,
            contentEn: input.contentEn,
            featuredImageUrl: input.featuredImageUrl,
            tags: input.tags || [],
            published: input.published ?? true,
            publishedAt: input.published ? new Date().toISOString() : undefined,
            authorName: input.authorName || 'فريق المتجر',
            seoTitle: input.seoTitle || input.titleAr,
            seoDescription: input.seoDescription || input.excerptAr,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        this.database.db.blogPosts.set(post.id, post);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'create_blog_post',
            entity: 'blog_post',
            entityType: 'blog_post',
            entityId: post.id,
            metadata: { titleAr: post.titleAr, slug: post.slug },
        });
        return post;
    }
    listBlogPosts(storeId, publicOnly = true) {
        return Array.from(this.database.db.blogPosts.values())
            .filter((p) => p.storeId === storeId && (!publicOnly || p.published))
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    getBlogPostBySlug(storeId, slug) {
        const post = Array.from(this.database.db.blogPosts.values()).find((p) => p.storeId === storeId && p.slug === slug);
        if (!post) {
            throw new common_1.NotFoundException(`Blog post '${slug}' not found`);
        }
        return post;
    }
    deleteBlogPost(storeId, actorId, postId) {
        const post = this.database.db.blogPosts.get(postId);
        if (!post || post.storeId !== storeId) {
            throw new common_1.NotFoundException(`Blog post '${postId}' not found`);
        }
        this.database.db.blogPosts.delete(postId);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'delete_blog_post',
            entity: 'blog_post',
            entityType: 'blog_post',
            entityId: postId,
        });
        return true;
    }
    /**
     * Domain Purchase via Registrar Integration (FR-STB-009)
     */
    checkDomainAvailability(domainName) {
        return this.database.adapters.registrar.checkAvailability(domainName);
    }
    purchaseDomain(storeId, actorId, input) {
        const store = this.database.getStoreOrThrow(storeId);
        const availability = this.checkDomainAvailability(input.domainName);
        if (!availability.available) {
            throw new common_1.ConflictException(`Domain '${input.domainName}' is not available for registration`);
        }
        const regResult = this.database.adapters.registrar.registerDomain({
            domainName: input.domainName,
            years: input.years || 1,
            registrantEmail: store.contactEmail || 'admin@matjary.com',
        });
        const domainOrder = {
            id: `dord_${(0, node_crypto_1.randomUUID)()}`,
            storeId,
            domainName: input.domainName.toLowerCase(),
            years: input.years || 1,
            pricePiasters: availability.priceEgp * 100,
            status: 'active',
            registrarRef: regResult.registrarRef,
            autoRenew: true,
            createdAt: new Date().toISOString(),
        };
        this.database.db.domainOrders.set(domainOrder.id, domainOrder);
        // Automatically provision custom domain connection with Cloudflare DNS
        const customDomain = this.connectCustomDomain(storeId, actorId, {
            hostname: input.domainName,
        });
        return { domainOrder, customDomain };
    }
};
exports.StorefrontService = StorefrontService;
exports.StorefrontService = StorefrontService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService,
        entitlements_service_js_1.EntitlementsService,
        catalog_service_js_1.CatalogService])
], StorefrontService);
//# sourceMappingURL=storefront.service.js.map