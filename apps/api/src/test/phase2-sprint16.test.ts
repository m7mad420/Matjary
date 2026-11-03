import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { ShippingService } from '../shipping/shipping.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import { CustomersService } from '../customers/customers.service.js';
import { MarketingService } from '../marketing/marketing.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { AnalyticsService } from '../analytics/analytics.service.js';
import type { DbOrder, DbProduct, DbProductVariant } from '@matjary/database';

test('Matjary Phase 2 Growth Release — Sprint 16 Test Suite', async (t) => {
  const dbService = new DatabaseService();
  const entitlements = new EntitlementsService(dbService);
  const notifications = new NotificationsService(dbService);
  const inventory = new InventoryService(dbService, notifications);
  const customers = new CustomersService(dbService);
  const marketing = new MarketingService(dbService);
  const whatsapp = new WhatsappService(dbService, entitlements, customers, inventory, notifications);
  const payments = new PaymentsService(dbService, entitlements, whatsapp, notifications, marketing);
  const shipping = new ShippingService(dbService, entitlements, whatsapp, notifications);
  const orders = new OrdersService(
    dbService,
    entitlements,
    inventory,
    shipping,
    payments,
    customers,
    marketing,
    whatsapp,
    notifications,
  );
  const catalog = new CatalogService(dbService, entitlements);
  const analytics = new AnalyticsService(dbService, inventory);

  const demoStore = Array.from(dbService.db.stores.values())[0];
  const storeId = demoStore.id;

  // Setup catalog items
  const p1Id = 'prod_sp16_hoodie';
  const p2Id = 'prod_sp16_cap';
  const p3Id = 'prod_sp16_jacket';

  const hoodie: DbProduct = {
    id: p1Id,
    storeId,
    titleAr: 'سويت شيرت شتوي فاخر',
    titleEn: 'Luxury Winter Hoodie',
    slug: 'luxury-winter-hoodie',
    status: 'active',
    categoryId: 'cat-fashion',
    tags: ['winter', 'hoodie', 'featured'],
    videoUrl: 'https://www.youtube.com/watch?v=demo1234',
    badge: 'featured',
    relatedProductIds: [p2Id],
    crossSellProductIds: [p3Id],
    optionDefinitions: [{ name: 'Size', values: ['L'] }],
    images: [{ url: 'https://media-cdn.matjary.com/hoodie.webp' }],
    variants: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const cap: DbProduct = {
    id: p2Id,
    storeId,
    titleAr: 'كاب صوف شتوي',
    titleEn: 'Winter Wool Cap',
    slug: 'winter-wool-cap',
    status: 'active',
    categoryId: 'cat-fashion',
    tags: ['winter', 'accessory'],
    badge: 'new',
    optionDefinitions: [],
    images: [{ url: 'https://media-cdn.matjary.com/cap.webp' }],
    variants: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const jacket: DbProduct = {
    id: p3Id,
    storeId,
    titleAr: 'جاكيت جلد طبيعي',
    titleEn: 'Genuine Leather Jacket',
    slug: 'genuine-leather-jacket',
    status: 'active',
    categoryId: 'cat-fashion',
    tags: ['leather', 'luxury', 'bestseller'],
    badge: 'best_seller',
    optionDefinitions: [],
    images: [{ url: 'https://media-cdn.matjary.com/jacket.webp' }],
    variants: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  dbService.db.products.set(p1Id, hoodie);
  dbService.db.products.set(p2Id, cap);
  dbService.db.products.set(p3Id, jacket);

  const varHoodie: DbProductVariant = {
    id: 'var_hoodie_1',
    storeId,
    productId: p1Id,
    sku: 'HOD-BLK-L',
    pricePiasters: 75000, // 750 EGP
    costPricePiasters: 40000,
    stockQty: 15,
    weightGrams: 700,
    trackInventory: true,
    allowBackorder: false,
    lowStockThreshold: 3,
    options: { Size: 'L' },
  };

  const varCap: DbProductVariant = {
    id: 'var_cap_1',
    storeId,
    productId: p2Id,
    sku: 'CAP-WOL-1',
    pricePiasters: 20000, // 200 EGP
    costPricePiasters: 9000,
    stockQty: 40,
    weightGrams: 150,
    trackInventory: true,
    allowBackorder: false,
    lowStockThreshold: 5,
    options: {},
  };

  const varJacket: DbProductVariant = {
    id: 'var_jkt_1',
    storeId,
    productId: p3Id,
    sku: 'JKT-LTH-1',
    pricePiasters: 250000, // 2,500 EGP
    costPricePiasters: 130000,
    stockQty: 8,
    weightGrams: 1200,
    trackInventory: true,
    allowBackorder: false,
    lowStockThreshold: 2,
    options: {},
  };

  hoodie.variants = [varHoodie];
  cap.variants = [varCap];
  jacket.variants = [varJacket];

  dbService.db.variants.set(varHoodie.id, varHoodie);
  dbService.db.variants.set(varCap.id, varCap);
  dbService.db.variants.set(varJacket.id, varJacket);

  // 1. Product Video, Badges & Recommendations (FR-CAT-004, FR-CAT-013, FR-CAT-014)
  await t.test('1. Product Video, Badges and Recommendations (FR-CAT-004, FR-CAT-013, FR-CAT-014)', () => {
    const prod = catalog.getProduct(storeId, p1Id);
    assert.equal(prod.videoUrl, 'https://www.youtube.com/watch?v=demo1234');
    assert.equal(prod.badge, 'featured');

    const recs = catalog.getProductRecommendations(storeId, p1Id);
    assert.equal(recs.related.length, 1);
    assert.equal(recs.related[0].id, p2Id);
    assert.equal(recs.crossSells.length, 1);
    assert.equal(recs.crossSells[0].id, p3Id);
    assert.ok(recs.upsells.some((u) => u.id === p3Id)); // Jacket costs more than hoodie
  });

  // 2. Smart Collections by Rules (FR-CAT-006)
  await t.test('2. Smart Collections: dynamic evaluation by tag, category, price and stock (FR-CAT-006)', () => {
    // Smart collection for winter products priced <= 1000 EGP (100,000 piasters)
    const smartCol = catalog.createCollection(storeId, 'user-admin', {
      titleAr: 'عروض الشتاء الاقتصادية',
      slug: 'winter-budget-deals',
      type: 'smart',
      rules: [
        { field: 'tag', operator: 'equals', value: 'winter' },
        { field: 'price', operator: 'less_than', value: 100000 },
        { field: 'stock', operator: 'equals', value: 'in_stock' },
      ],
    });

    assert.equal(smartCol.type, 'smart');
    assert.equal(smartCol.rules?.length, 3);

    const productsInCol = catalog.getCollectionProducts(storeId, smartCol.id);
    assert.equal(productsInCol.length, 2); // Hoodie (750 EGP) and Cap (200 EGP), but not Jacket (2500 EGP)
    assert.ok(productsInCol.some((p) => p.id === p1Id));
    assert.ok(productsInCol.some((p) => p.id === p2Id));
    assert.equal(productsInCol.some((p) => p.id === p3Id), false);
  });

  // 3. Product Reviews & Moderation (FR-CAT-015)
  await t.test('3. Product Reviews: submit, verified purchase detection, and merchant moderation (FR-CAT-015)', () => {
    // Add delivered order for customer to verify purchase
    const orderDelivered: DbOrder = {
      id: 'ord_rev_deliv_1',
      storeId,
      orderNumber: 3001,
      customerId: 'cust_rev_1',
      customerName: 'رانيا مصطفى',
      customerPhone: '+201022334455',
      status: 'delivered',
      paymentMethod: 'card',
      paymentStatus: 'paid',
      fulfilmentStatus: 'fulfilled',
      shippingMethod: 'courier',
      source: 'storefront',
      subtotalPiasters: 75000,
      shippingPiasters: 0,
      discountPiasters: 0,
      codFeePiasters: 0,
      taxPiasters: 0,
      totalPiasters: 75000,
      unconfirmedFlagged: false,
      stockReserved: true,
      shippingAddress: { city: 'Cairo' },
      items: [
        {
          id: 'item_rev_1',
          variantId: varHoodie.id,
          productId: p1Id,
          titleSnapshot: hoodie.titleAr,
          skuSnapshot: varHoodie.sku,
          optionsSnapshot: {},
          unitPricePiasters: 75000,
          costPricePiasters: 40000,
          quantity: 1,
          totalPiasters: 75000,
        },
      ],
      events: [],
      tags: [],
      language: 'ar',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    dbService.db.orders.set(orderDelivered.id, orderDelivered);

    // Customer submits review
    const review = catalog.submitProductReview(storeId, {
      productId: p1Id,
      customerName: 'رانيا مصطفى',
      customerPhone: '01022334455',
      rating: 5,
      reviewText: 'خامة ممتازة جداً وتدفئة رائعة والتوصيل كان سريع',
    });

    assert.equal(review.status, 'pending');
    assert.equal(review.verifiedPurchase, true);
    assert.equal(review.rating, 5);

    // Public list should not show pending review yet
    const publicReviews = catalog.listProductReviews(storeId, p1Id);
    assert.equal(publicReviews.length, 0);

    // Admin approves review
    const moderated = catalog.moderateProductReview(storeId, 'user-admin', review.id, 'approved');
    assert.equal(moderated.status, 'approved');

    // Public list now shows approved review
    const approvedReviews = catalog.listProductReviews(storeId, p1Id);
    assert.equal(approvedReviews.length, 1);
    assert.equal(approvedReviews[0].id, review.id);
  });

  // 4. Customer Accounts: OTP Login, Wishlist & Saved Addresses (FR-STF-009)
  await t.test('4. Customer Accounts: OTP login, wishlist and saved addresses (FR-STF-009)', async () => {
    const rawPhone = '01033445566';
    const otpRes = await customers.requestCustomerOtp(storeId, rawPhone);
    assert.equal(otpRes.sent, true);

    const otpKey = `${storeId}:customer:${otpRes.phone}`;
    const code = dbService.db.otps.get(otpKey)!.code;

    // Verify OTP
    const session = customers.verifyCustomerOtp(storeId, rawPhone, code);
    assert.ok(session.token.startsWith('cust_'));
    assert.ok(session.customer.id);
    assert.equal(session.customer.phone, '+201033445566');

    // Wishlist operations
    const wishlist1 = customers.addToWishlist(storeId, session.customer.id, p1Id);
    assert.deepEqual(wishlist1, [p1Id]);

    const wishlist2 = customers.addToWishlist(storeId, session.customer.id, p3Id);
    assert.deepEqual(wishlist2, [p1Id, p3Id]);

    const wishlistAfterRemove = customers.removeFromWishlist(storeId, session.customer.id, p1Id);
    assert.deepEqual(wishlistAfterRemove, [p3Id]);

    // Saved Addresses
    const addresses = customers.addSavedAddress(storeId, session.customer.id, {
      city: 'Alexandria',
      street: '22 Corniche Rd',
      building: 'Seaview Tower',
    });
    assert.equal(addresses.length, 1);
    assert.equal(addresses[0].city, 'Alexandria');
  });

  // 5. Storefront Quick View (FR-STF-012)
  await t.test('5. Storefront Quick View: modal payload and sticky mobile cart data (FR-STF-012)', () => {
    const qv = catalog.getQuickView(storeId, 'luxury-winter-hoodie');
    assert.equal(qv.id, p1Id);
    assert.equal(qv.badge, 'featured');
    assert.equal(qv.inStock, true);
    assert.equal(qv.minPricePiasters, 75000);
    assert.equal(qv.videoUrl, 'https://www.youtube.com/watch?v=demo1234');
    assert.equal(qv.variants.length, 1);
    assert.equal(qv.variants[0].sku, 'HOD-BLK-L');
  });

  // 6. Advanced Analytics: Funnel, COD, Customer Retention, Profit & Traffic Attribution (FR-ANL-003..009)
  await t.test('6. Advanced Analytics: conversion funnel, COD performance, profit & UTM traffic (FR-ANL-003..009)', () => {
    // Create diverse orders for analytics calculations
    const ord1: DbOrder = {
      id: 'ord_anl_1',
      storeId,
      orderNumber: 4001,
      customerId: 'cust_anl_1',
      customerName: 'أحمد محمود',
      customerPhone: '+201000000001',
      status: 'delivered',
      paymentMethod: 'cod',
      paymentStatus: 'cod_collected',
      fulfilmentStatus: 'fulfilled',
      shippingMethod: 'courier',
      source: 'storefront',
      utmSource: 'facebook_ads',
      utmCampaign: 'winter_sale',
      subtotalPiasters: 75000,
      shippingPiasters: 5000,
      discountPiasters: 0,
      codFeePiasters: 0,
      taxPiasters: 0,
      totalPiasters: 80000,
      unconfirmedFlagged: false,
      stockReserved: true,
      shippingAddress: { governorateId: 'cairo' },
      items: [
        {
          id: 'it_1',
          variantId: varHoodie.id,
          productId: p1Id,
          titleSnapshot: hoodie.titleAr,
          skuSnapshot: varHoodie.sku,
          optionsSnapshot: {},
          unitPricePiasters: 75000,
          costPricePiasters: 40000,
          quantity: 1,
          totalPiasters: 75000,
        },
      ],
      events: [],
      tags: [],
      language: 'ar',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const ord2: DbOrder = {
      id: 'ord_anl_2',
      storeId,
      orderNumber: 4002,
      customerId: 'cust_anl_2',
      customerName: 'سارة طارق',
      customerPhone: '+201000000002',
      status: 'delivered',
      paymentMethod: 'card',
      paymentStatus: 'paid',
      fulfilmentStatus: 'fulfilled',
      shippingMethod: 'courier',
      source: 'storefront',
      utmSource: 'google_search',
      subtotalPiasters: 250000,
      shippingPiasters: 0,
      discountPiasters: 0,
      codFeePiasters: 0,
      taxPiasters: 0,
      totalPiasters: 250000,
      unconfirmedFlagged: false,
      stockReserved: true,
      shippingAddress: { governorateId: 'giza' },
      items: [
        {
          id: 'it_2',
          variantId: varJacket.id,
          productId: p3Id,
          titleSnapshot: jacket.titleAr,
          skuSnapshot: varJacket.sku,
          optionsSnapshot: {},
          unitPricePiasters: 250000,
          costPricePiasters: 130000,
          quantity: 1,
          totalPiasters: 250000,
        },
      ],
      events: [],
      tags: [],
      language: 'ar',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    dbService.db.orders.set(ord1.id, ord1);
    dbService.db.orders.set(ord2.id, ord2);

    // 1. Conversion Funnel (FR-ANL-003)
    const funnel = analytics.getConversionFunnel(storeId);
    assert.equal(funnel.stages.length, 5);
    assert.ok(funnel.stages[0].count >= funnel.stages[4].count);
    assert.ok(funnel.overallConversionPercent >= 0);

    // 2. COD Performance Report (FR-ANL-004)
    const codReport = analytics.getDetailedCodPerformanceReport(storeId);
    assert.ok(codReport.totalCodOrders >= 1);
    assert.ok(codReport.totalCollectedPiasters > 0);
    assert.ok(codReport.byGovernorate.length >= 1);

    // 3. Customer Retention Report (FR-ANL-006)
    const custReport = analytics.getCustomerAnalyticsReport(storeId);
    assert.ok(custReport.totalCustomers >= 1);
    assert.ok(custReport.breakdown.new.count >= 0);

    // 4. Profit & Gross Margin Report (FR-ANL-007)
    const profitReport = analytics.getProfitAndMarginReport(storeId);
    assert.ok(profitReport.grossSalesPiasters > 0);
    assert.ok(profitReport.totalCogsPiasters > 0);
    assert.ok(profitReport.grossProfitPiasters > 0);
    assert.ok(profitReport.grossMarginPercent > 0 && profitReport.grossMarginPercent <= 100);

    // 5. Traffic Sources & UTM Attribution (FR-ANL-009)
    const traffic = analytics.getTrafficSourceAnalytics(storeId);
    assert.ok(traffic.totalAttributedOrders >= 2);
    assert.ok(traffic.sources.some((s) => s.source === 'facebook_ads'));
    assert.ok(traffic.sources.some((s) => s.source === 'google_search'));
  });
});
