import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { StorefrontService } from '../storefront/storefront.service.js';
import { MarketingService } from '../marketing/marketing.service.js';
import { BillingService } from '../billing/billing.service.js';
import { OnboardingService } from '../onboarding/onboarding.service.js';
import { ShippingService } from '../shipping/shipping.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';
import { CustomersService } from '../customers/customers.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import { IntegrationsService } from '../integrations/integrations.service.js';
import {
  Money,
  REGIONAL_VAT_RATES,
  calculateRegionalVat,
  convertMinorUnits,
} from '@matjary/money';
import {
  SAUDI_REGIONS,
  UAE_EMIRATES,
  normalizeSaudiPhone,
  normalizeUaePhone,
} from '@matjary/eg-geo';
import type { DbProduct, DbProductVariant } from '@matjary/database';

test('Matjary Phase 3 Scale Release — High-Value C Items & Scale Test Suite (Milestone M8)', async (t) => {
  const dbService = new DatabaseService();
  const entitlements = new EntitlementsService(dbService);
  const notifications = new NotificationsService(dbService);
  const inventory = new InventoryService(dbService, notifications);
  const catalog = new CatalogService(dbService, entitlements);
  const storefront = new StorefrontService(dbService, entitlements, catalog);
  const marketing = new MarketingService(dbService);
  const customers = new CustomersService(dbService);
  const whatsapp = new WhatsappService(dbService, entitlements, customers, inventory, notifications);
  const shipping = new ShippingService(dbService, entitlements, whatsapp, notifications);
  const payments = new PaymentsService(dbService, entitlements, whatsapp, notifications, marketing);
  const billing = new BillingService(dbService, entitlements, notifications);
  const onboarding = new OnboardingService(dbService);
  const integrations = new IntegrationsService(dbService);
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

  const demoStore = Array.from(dbService.db.stores.values())[0];
  const storeId = demoStore.id;
  const actorId = 'usr_merchant_scale';

  // ========================================================
  // 1. Platform & Ecosystem: Outgoing Webhooks (FR-INT-002)
  // ========================================================
  await t.test('1. FR-INT-002: Outgoing Webhooks with HMAC-SHA256 signature and delivery tracking', () => {
    const endpoint = integrations.createWebhook(storeId, actorId, {
      url: 'https://api.merchant-erp.com/webhook',
      eventTypes: ['order.created', 'product.updated'],
    });

    assert.ok(endpoint.id.startsWith('whk_'));
    assert.equal(endpoint.url, 'https://api.merchant-erp.com/webhook');
    assert.ok(endpoint.secret.startsWith('whsec_'));

    const webhooks = integrations.listWebhooks(storeId);
    assert.equal(webhooks.length, 1);

    // Trigger webhook event
    const deliveries = integrations.triggerWebhookEvent(storeId, 'order.created', {
      orderId: 'ord_123',
      orderNumber: 1050,
      totalPiasters: 85000,
    });

    assert.equal(deliveries.length, 1);
    assert.equal(deliveries[0].status, 'success');
    assert.equal(deliveries[0].statusCode, 200);

    const history = integrations.listWebhookDeliveries(storeId, endpoint.id);
    assert.equal(history.length, 1);

    // Verify signature helper
    const registry = dbService.adapters;
    const testPayload = { test: true };
    const ts = Date.now();
    const sig = registry.webhooks.generateSignature(endpoint.secret, testPayload, ts);
    assert.ok(sig.startsWith(`t=${ts},v1=`));
    const valid = registry.webhooks.verifySignature(sig, endpoint.secret, testPayload);
    assert.equal(valid, true);

    // Clean delete
    const deleted = integrations.deleteWebhook(storeId, actorId, endpoint.id);
    assert.equal(deleted, true);
    assert.equal(integrations.listWebhooks(storeId).length, 0);
  });

  // ========================================================
  // 2. Platform & Ecosystem: Public REST API & API Keys (FR-INT-003)
  // ========================================================
  await t.test('2. FR-INT-003: Public REST API Developer API Keys with Scopes & Rate Limiting', () => {
    const { plainKey, keyRecord } = integrations.generateApiKey(storeId, actorId, {
      name: 'Mobile App ERP Integration',
      scopes: ['orders:read', 'orders:write', 'products:read'],
      rateLimitPerMin: 120,
    });

    assert.ok(plainKey.startsWith('mtr_live_'));
    assert.equal(keyRecord.name, 'Mobile App ERP Integration');
    assert.equal(keyRecord.rateLimitPerMin, 120);

    // Validate key with allowed scope
    const validated = integrations.validateApiKey(plainKey, 'orders:read');
    assert.equal(validated.id, keyRecord.id);
    assert.equal(validated.storeId, storeId);
    assert.ok(validated.lastUsedAt);

    // Reject unauthorized scope
    assert.throws(
      () => integrations.validateApiKey(plainKey, 'customers:read'),
      /lacks required scope/,
    );

    // Revoke key
    integrations.revokeApiKey(storeId, actorId, keyRecord.id);
    assert.throws(
      () => integrations.validateApiKey(plainKey, 'orders:read'),
      /not found or revoked/,
    );
  });

  // ========================================================
  // 3. Platform & Ecosystem: Google Sheets Orders Sync (FR-INT-004)
  // ========================================================
  await t.test('3. FR-INT-004: Google Sheets Order Export Integration Schema', () => {
    const config = integrations.configureGoogleSheets(storeId, actorId, {
      spreadsheetId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
      sheetName: 'طلبات متجر النخبة 2026',
      autoSyncOnNewOrder: true,
    });

    assert.equal(config.spreadsheetId, '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms');
    assert.equal(config.autoSyncOnNewOrder, true);

    const sheetData = integrations.exportOrdersForGoogleSheets(storeId);
    assert.ok(Array.isArray(sheetData));
    assert.ok(sheetData.length >= 1);
    // Verify first row is Arabic headers
    assert.deepEqual(sheetData[0], [
      'رقم الطلب',
      'التاريخ',
      'اسم العميل',
      'رقم الهاتف',
      'المحافظة',
      'المدينة',
      'العنوان',
      'إجمالي الطلب (ج.م)',
      'طريقة الدفع',
      'حالة الطلب',
      'رقم البوليصة AWB',
    ]);
  });

  // ========================================================
  // 4. WhatsApp Advanced: Meta Catalog Sync (FR-WAP-015)
  // ========================================================
  await t.test('4. FR-WAP-015: WhatsApp / Meta Commerce Manager Product Catalog Feed', () => {
    const xmlFeed = whatsapp.generateMetaCatalogFeed(storeId, 'xml');
    assert.equal(typeof xmlFeed, 'string');
    assert.ok((xmlFeed as string).includes('<?xml version="1.0"'));
    assert.ok((xmlFeed as string).includes('<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">'));

    const jsonFeed = whatsapp.generateMetaCatalogFeed(storeId, 'json') as Record<string, unknown>;
    assert.equal(jsonFeed.storeName, demoStore.name);
    assert.ok(Array.isArray(jsonFeed.products));
  });

  // ========================================================
  // 5. WhatsApp Advanced: Smart Chatbot (FR-WAP-016)
  // ========================================================
  await t.test('5. FR-WAP-016: WhatsApp Chatbot Auto-Replies (Order Lookup, FAQs & Agent Handoff)', () => {
    whatsapp.configureChatbot(storeId, actorId, {
      enabled: true,
      shippingFaqReplyAr: 'التوصيل لجميع المحافظات خلال 1-3 أيام عمل.',
      handoffKeyword: 'خدمة العملاء',
    });

    // 1. Shipping FAQ query
    const resShipping = whatsapp.processInboundChatbotMessage(
      storeId,
      '01012345678',
      'لو سمحت هو الشحن بياخد قد إيه لمصر الجديدة؟',
    );
    assert.equal(resShipping.handled, true);
    assert.equal(resShipping.intent, 'faq_shipping');
    assert.ok(resShipping.replyText?.includes('1-3 أيام عمل'));

    // 2. Live Agent handoff query
    const resHandoff = whatsapp.processInboundChatbotMessage(
      storeId,
      '01012345678',
      'عايز أكلم خدمة العملاء ضروري',
    );
    assert.equal(resHandoff.handled, true);
    assert.equal(resHandoff.intent, 'handoff');
    assert.ok(resHandoff.replyText?.includes('تم تحويل محادثتك'));

    // 3. Return policy query
    const resReturn = whatsapp.processInboundChatbotMessage(
      storeId,
      '01012345678',
      'إيه شروط الاسترجاع عندكم؟',
    );
    assert.equal(resReturn.handled, true);
    assert.equal(resReturn.intent, 'faq_return');
  });

  // ========================================================
  // 6. Catalog: Digital & Service Products (FR-CAT-011)
  // ========================================================
  await t.test('6. FR-CAT-011: Digital Products (License Keys Pool & 0 EGP Shipping Waiver)', () => {
    // 1. Create a digital e-book product
    const digitalProduct = catalog.createProduct(storeId, actorId, {
      titleAr: 'دليل التجارة الإلكترونية في مصر',
      titleEn: 'Egypt E-Commerce Mastery Guide',
      slug: 'egypt-ecommerce-guide',
      status: 'active',
      tags: ['digital', 'ebook'],
      optionDefinitions: [],
      images: [{ url: 'https://cdn.matjary.com/ebook.jpg' }],
      productType: 'digital',
      digitalAssetUrl: 'https://cdn.matjary.com/downloads/egypt-ecommerce-guide.pdf',
      defaultPricePiasters: 19900, // 199.00 EGP
      defaultStockQty: 999,
      variants: [
        {
          sku: 'EBOOK-DIGITAL-01',
          pricePiasters: 19900,
          weightGrams: 0,
          stockQty: 50,
          lowStockThreshold: 5,
          trackInventory: true,
          allowBackorder: false,
          options: {},
        },
      ],
    });

    assert.equal(digitalProduct.productType, 'digital');
    assert.ok(digitalProduct.digitalAssetUrl);

    // 2. Add digital license keys
    const addedCount = catalog.addLicenseKeys(storeId, actorId, digitalProduct.id, [
      'KEY-MTR-1001-ALPHA',
      'KEY-MTR-1002-BETA',
      'KEY-MTR-1003-GAMMA',
    ]);
    assert.equal(addedCount, 3);

    // 3. Dispense license key
    const dispensed = catalog.dispenseLicenseKey(storeId, digitalProduct.id);
    assert.equal(dispensed, 'KEY-MTR-1001-ALPHA');

    // 4. Verify checkout automatically waives shipping fee for digital product
    const summary = orders.calculateCheckoutSummary(storeId, {
      items: [{ variantId: digitalProduct.variants[0].id, quantity: 1 }],
      shippingMethod: 'courier',
      paymentMethod: 'card',
      address: {
        fullName: 'أحمد محمود العطار',
        phone: '01011112222',
        email: 'ahmed@attar.eg',
        governorateId: 'eg-cai',
        cityId: 'cai-nasr-city',
        streetAddress: 'شارع عباس العقاد',
      },
    });

    assert.equal(summary.shippingPiasters, 0, 'Shipping fee must be 0 for digital product');
    assert.equal(summary.orderItems[0].totalPiasters, 19900);
  });

  // ========================================================
  // 7. Catalog: Product Customization Fields (FR-CAT-012)
  // ========================================================
  await t.test('7. FR-CAT-012: Product Customization Fields (Engraving & Options)', () => {
    const customFields = [
      { id: 'engraving_text', labelAr: 'الاسم المراد نقشه', type: 'text' as const, required: true },
      {
        id: 'gift_box',
        labelAr: 'لون علبة الهدية',
        type: 'select' as const,
        required: false,
        options: ['أحمر ملكي', 'أسود كلاسيكي', 'أزرق'],
      },
    ];

    const prod = catalog.createProduct(storeId, actorId, {
      titleAr: 'محفظة جلد طبيعي مخصصة',
      slug: 'custom-leather-wallet',
      status: 'active',
      tags: ['gifts', 'handmade'],
      optionDefinitions: [],
      images: [{ url: 'https://cdn.matjary.com/wallet.jpg' }],
      customizationFields: customFields,
      defaultPricePiasters: 35000,
      defaultStockQty: 20,
      variants: [
        {
          sku: 'WALLET-CUST-01',
          pricePiasters: 35000,
          weightGrams: 150,
          stockQty: 20,
          lowStockThreshold: 2,
          trackInventory: true,
          allowBackorder: false,
          options: {},
        },
      ],
    });

    assert.equal(prod.customizationFields?.length, 2);

    // Validation succeeds when required field is provided
    const valid = catalog.validateCustomizationValues(prod.customizationFields, {
      engraving_text: 'محمود عبد السلام',
      gift_box: 'أسود كلاسيكي',
    });
    assert.equal(valid, true);

    // Validation throws if required field is omitted
    assert.throws(
      () => catalog.validateCustomizationValues(prod.customizationFields, { gift_box: 'أحمر ملكي' }),
      /Missing required customization field/,
    );
  });

  // ========================================================
  // 8. Catalog: AI Product Description Generator (FR-CAT-016)
  // ========================================================
  await t.test('8. FR-CAT-016: AI Product Description Generator across 5 commercial tones', () => {
    const aiCopy = catalog.generateAiDescription({
      title: 'ساعة يد رجالية كلاسيكية مقاومة للماء',
      category: 'إكسسوارات وساعات',
      keywords: ['جلد طبيعي', 'ستانلس ستيل', 'مقاومة للماء 50 متر', 'حركة كوارتز يابانية'],
      tone: 'luxurious',
    });

    assert.ok(aiCopy.descriptionAr.includes('تحفة فنية تجسد الفخامة'));
    assert.ok(aiCopy.descriptionAr.includes('شحن سريع لجميع محافظات مصر'));
    assert.ok(aiCopy.descriptionEn.includes('A masterpiece embodying pure luxury'));
    assert.equal(aiCopy.bulletPointsAr.length, 4);
    assert.ok(aiCopy.seoMetaAr.includes('ساعة يد رجالية كلاسيكية'));
  });

  // ========================================================
  // 9. Storefront: Custom CSS & Scripts Injection (FR-STB-012)
  // ========================================================
  await t.test('9. FR-STB-012: Custom CSS & Scripts Injection (Pro plan gated)', () => {
    // Ensure store is on starter plan first
    const sub = dbService.db.subscriptions.get(storeId)!;
    sub.planCode = 'starter';

    // Starter plan store cannot inject custom code
    assert.throws(
      () =>
        storefront.updateCustomCode(storeId, actorId, {
          customCss: 'body { font-family: Cairo, sans-serif; }',
          active: true,
        }),
      /requires Pro or Enterprise subscription plan/,
    );

    // Upgrade to Pro plan
    sub.planCode = 'pro';

    // Now allowed
    const customCode = storefront.updateCustomCode(storeId, actorId, {
      customCss: '.hero-banner { border-radius: 16px; }',
      headerScripts: '<script>console.log("Custom Head Script");</script>',
      footerScripts: '<script>console.log("Custom Footer Script");</script>',
      active: true,
    });

    assert.equal(customCode.active, true);
    assert.equal(customCode.customCss, '.hero-banner { border-radius: 16px; }');

    // Reflected in public storefront bootstrap payload
    const bootstrap = storefront.getPublicStoreBootstrap({ storeId });
    assert.ok(bootstrap.customCodeConfig);
    assert.equal(bootstrap.customCodeConfig.customCss, '.hero-banner { border-radius: 16px; }');
  });

  // ========================================================
  // 10. Storefront: Blog Engine (FR-STB-013)
  // ========================================================
  await t.test('10. FR-STB-013: Storefront Blog Module (Creation, Publishing & Retrieval)', () => {
    const post = storefront.createBlogPost(storeId, actorId, {
      titleAr: 'أحدث صيحات الموضة لصيف 2026 في مصر',
      titleEn: 'Top Summer 2026 Fashion Trends in Egypt',
      slug: 'summer-2026-fashion-trends-egypt',
      contentAr: '<p>تعرف على أبرز الألوان والتصميمات المريحة لطقس الصيف المصري...</p>',
      contentEn: '<p>Discover the trending breathable styles for the Egyptian summer...</p>',
      excerptAr: 'دليلك الشامل لاختيار ملابس الصيف العملية والمريحة',
      tags: ['fashion', 'summer', 'egypt'],
      published: true,
      authorName: 'نورا خليل',
    });

    assert.ok(post.id.startsWith('post_'));
    assert.equal(post.slug, 'summer-2026-fashion-trends-egypt');

    const posts = storefront.listBlogPosts(storeId);
    assert.ok(posts.length >= 1);
    assert.equal(posts[0].id, post.id);

    const fetched = storefront.getBlogPostBySlug(storeId, 'summer-2026-fashion-trends-egypt');
    assert.equal(fetched.titleAr, 'أحدث صيحات الموضة لصيف 2026 في مصر');

    // Duplicate slug is prevented
    assert.throws(
      () =>
        storefront.createBlogPost(storeId, actorId, {
          titleAr: 'عنوان مكرر',
          slug: 'summer-2026-fashion-trends-egypt',
          contentAr: 'محتوى تجريبي',
        }),
      /already exists/,
    );
  });

  // ========================================================
  // 11. Operations: Multi-Location Inventory (FR-INV-009)
  // ========================================================
  await t.test('11. FR-INV-009: Multi-Location Inventory & Branch Transfers', () => {
    // 1. Create two branch locations
    const cairoBranch = inventory.createLocation(storeId, actorId, {
      nameAr: 'فرع المعادي - القاهرة',
      nameEn: 'Maadi Branch - Cairo',
      governorateId: 'eg-cai',
      isDefault: true,
    });

    const alexBranch = inventory.createLocation(storeId, actorId, {
      nameAr: 'فرع سموحة - الإسكندرية',
      nameEn: 'Smouha Branch - Alexandria',
      governorateId: 'eg-alx',
    });

    assert.ok(cairoBranch.id.startsWith('loc_'));
    assert.ok(alexBranch.id.startsWith('loc_'));

    // 2. Setup product variant
    const variantId = `var_multi_${Date.now()}`;
    const v: DbProductVariant = {
      id: variantId,
      storeId,
      productId: 'prod_test',
      sku: 'LOC-SHIRT-WHT',
      pricePiasters: 25000,
      weightGrams: 300,
      stockQty: 100,
      lowStockThreshold: 10,
      trackInventory: true,
      allowBackorder: false,
      options: {},
    };
    dbService.db.variants.set(v.id, v);

    // Initial stock adjustment in Cairo branch (+50)
    inventory.adjustLocationStock(storeId, actorId, {
      locationId: cairoBranch.id,
      variantId: v.id,
      delta: 50,
      reason: 'initial_stock_cairo',
    });

    assert.equal(inventory.getLocationStock(storeId, cairoBranch.id, v.id), 50);
    assert.equal(inventory.getLocationStock(storeId, alexBranch.id, v.id), 0);

    // 3. Transfer 20 units from Cairo to Alexandria
    const transfer = inventory.transferStock(storeId, actorId, {
      fromLocationId: cairoBranch.id,
      toLocationId: alexBranch.id,
      variantId: v.id,
      quantity: 20,
      note: 'إعادة توزيع المخزون لتلبية طلبات الإسكندرية',
    });

    assert.equal(transfer.status, 'completed');
    assert.equal(inventory.getLocationStock(storeId, cairoBranch.id, v.id), 30);
    assert.equal(inventory.getLocationStock(storeId, alexBranch.id, v.id), 20);
  });

  // ========================================================
  // 12. Operations: Courier Rate Comparison Engine (FR-SHP-011)
  // ========================================================
  await t.test('12. FR-SHP-011: Real-Time Courier Rate & ETA Comparison (Bosta, Mylerz, Aramex, J&T)', () => {
    const comparison = shipping.compareCourierRates({
      storeId,
      destinationGovId: 'eg-cai',
      weightGrams: 1500, // 1.5kg
      codAmountPiasters: 50000,
    });

    assert.equal(comparison.length, 4);
    const bosta = comparison.find((c) => c.carrier === 'bosta')!;
    const mylerz = comparison.find((c) => c.carrier === 'mylerz')!;
    const aramex = comparison.find((c) => c.carrier === 'aramex')!;
    const jnt = comparison.find((c) => c.carrier === 'jnt')!;

    assert.ok(bosta);
    assert.ok(mylerz);
    assert.ok(aramex);
    assert.ok(jnt);

    // Mylerz is cheapest in Cairo/Giza (50.00 EGP for 1.5kg)
    assert.equal(mylerz.isCheapest, true);
    // Aramex is fastest (1 business day)
    assert.equal(aramex.isFastest, true);
  });

  // ========================================================
  // 13. Operations: Domain Purchase & Auto-DNS (FR-STB-009)
  // ========================================================
  await t.test('13. FR-STB-009: Domain Search & Automated Registrar Registration', () => {
    const checkAvailable = storefront.checkDomainAvailability('elite-store-egypt.com');
    assert.equal(checkAvailable.available, true);
    assert.equal(checkAvailable.priceEgp, 599);

    const checkTaken = storefront.checkDomainAvailability('google.com');
    assert.equal(checkTaken.available, false);

    // Purchase domain
    const { domainOrder, customDomain } = storefront.purchaseDomain(storeId, actorId, {
      domainName: 'elite-store-egypt.com',
      years: 1,
    });

    assert.equal(domainOrder.domainName, 'elite-store-egypt.com');
    assert.equal(domainOrder.status, 'active');
    assert.ok(domainOrder.registrarRef?.startsWith('REG-'));
    assert.equal(customDomain.hostname, 'elite-store-egypt.com');
    assert.ok(customDomain.cnameTarget);
  });

  // ========================================================
  // 14. Growth: Customer Loyalty Points & Rewards (FR-CRM-008)
  // ========================================================
  await t.test('14. FR-CRM-008: Customer Loyalty Points Program (Earning & Checkout Redemption)', () => {
    customers.configureLoyalty(storeId, actorId, {
      enabled: true,
      earnRatePerEgp: 1, // 1 point per 10 EGP
      redeemPointsPerEgp: 10, // 10 points = 1 EGP discount
      minPointsToRedeem: 50,
    });

    const customerId = 'cust_loyal_1';

    // Earn points on 1,500 EGP order (150,000 piasters -> 150 points)
    const earned = customers.addLoyaltyPoints(storeId, customerId, 150000, 'ORD-1001');
    assert.equal(earned.points, 150);

    const balanceBefore = customers.getLoyaltyBalance(storeId, customerId);
    assert.equal(balanceBefore, 150);

    // Redeem 100 points -> 10 EGP (1,000 piasters) discount
    const redeemRes = customers.redeemLoyaltyPoints(storeId, customerId, 100, 'ORD-1002');
    assert.equal(redeemRes.discountPiasters, 1000);
    assert.equal(redeemRes.remainingPoints, 50);

    const balanceAfter = customers.getLoyaltyBalance(storeId, customerId);
    assert.equal(balanceAfter, 50);

    // Reject redemption when points below minimum threshold (needs 50)
    assert.throws(
      () => customers.redeemLoyaltyPoints(storeId, customerId, 40),
      /Minimum points required to redeem/,
    );
  });

  // ========================================================
  // 15. Growth: Affiliate & Influencer Tracking (FR-MKT-006)
  // ========================================================
  await t.test('15. FR-MKT-006: Affiliate Referral Links, Commission Tracking & Payouts', () => {
    const affiliate = marketing.createAffiliate(storeId, actorId, {
      name: 'سارة طارق (مؤثرة إنستجرام)',
      code: 'SARA10',
      phone: '01099887766',
      commissionType: 'percentage',
      commissionValue: 10, // 10% commission
    });

    assert.equal(affiliate.code, 'SARA10');

    // Record click
    const clicked = marketing.recordAffiliateClick(storeId, 'SARA10');
    assert.equal(clicked, true);
    assert.equal(affiliate.totalClicks, 1);

    // Attribute 1,000 EGP order (100,000 piasters -> 100 EGP commission)
    const attributed = marketing.attributeOrderToAffiliate(storeId, 'ord_aff_1', 'SARA10', 100000);
    assert.ok(attributed);
    assert.equal(attributed.commissionPiasters, 10000); // 100.00 EGP
    assert.equal(affiliate.totalOrders, 1);
    assert.equal(affiliate.totalCommissionPiasters, 10000);

    // Record partial commission payout (60 EGP)
    const updated = marketing.recordAffiliatePayout(storeId, actorId, affiliate.id, 6000);
    assert.equal(updated.paidCommissionPiasters, 6000);
    assert.equal(updated.totalCommissionPiasters - updated.paidCommissionPiasters, 4000);
  });

  // ========================================================
  // 16. Growth: Email Marketing Campaigns (FR-MKT-008)
  // ========================================================
  await t.test('16. FR-MKT-008: Email Marketing Campaigns & Audience Targeting', () => {
    marketing.subscribeNewsletter(storeId, {
      email: 'customer1@example.com',
      source: 'popup',
    });
    marketing.subscribeNewsletter(storeId, {
      email: 'customer2@example.com',
      source: 'footer',
    });

    const campaign = marketing.createEmailCampaign(storeId, actorId, {
      title: 'عروض الجمعة البيضاء الحصرية',
      subject: 'خصومات تصل إلى 50% على جميع التشكيلات الصيفية!',
      bodyHtml: '<h1>خصم خاص لك بمناسبة الجمعة البيضاء</h1><p>استخدم كود WHITE50</p>',
      targetSegment: 'subscribers',
    });

    assert.equal(campaign.status, 'draft');

    // Send campaign
    const sent = marketing.sendEmailCampaign(storeId, actorId, campaign.id);
    assert.equal(sent.status, 'sent');
    assert.ok(sent.totalDelivered >= 2);
    assert.ok(sent.totalOpened >= 1);
  });

  // ========================================================
  // 17. Compliance: ETA E-Receipt / E-Invoice for Merchants (FR-SET-006)
  // ========================================================
  await t.test('17. FR-SET-006: Egyptian Tax Authority (ETA) E-Invoice Submission for Merchant Orders', () => {
    // Setup test order in database
    const orderId = `ord_eta_${Date.now()}`;
    dbService.db.orders.set(orderId, {
      id: orderId,
      storeId,
      orderNumber: 1088,
      customerId: 'cust_b2b_1',
      customerPhone: '01022334455',
      customerName: 'شركة النيل للتوزيع والتجارة',
      source: 'storefront',
      language: 'ar',
      status: 'confirmed',
      paymentMethod: 'card',
      paymentStatus: 'paid',
      fulfilmentStatus: 'unfulfilled',
      shippingMethod: 'standard',
      subtotalPiasters: 114000, // 1,140.00 EGP (1,000 net + 140 VAT)
      discountPiasters: 0,
      shippingPiasters: 0,
      codFeePiasters: 0,
      taxPiasters: 14000,
      totalPiasters: 114000,
      shippingAddress: {},
      unconfirmedFlagged: false,
      stockReserved: true,
      items: [
        {
          id: 'item_1',
          variantId: 'var_1',
          productId: 'prod_1',
          titleSnapshot: 'طابعة فواتير حرارية 80 مم',
          skuSnapshot: 'PRN-80MM',
          optionsSnapshot: {},
          unitPricePiasters: 114000,
          costPricePiasters: 70000,
          quantity: 1,
          totalPiasters: 114000,
        },
      ],
      events: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const etaInvoice = billing.submitMerchantOrderToEta(storeId, orderId, {
      issuerTaxRegistrationNumber: '123-456-789',
      clientId: 'eta_client_id_live',
      clientSecret: 'eta_client_secret_live',
      tokenPin: '887766',
      receiverType: 'B',
      receiverTaxOrNationalId: '987-654-321',
    });

    assert.equal(etaInvoice.status, 'valid');
    assert.ok(etaInvoice.etaUuid?.startsWith('ETA-'));
    assert.equal(etaInvoice.totalAmountPiasters, 114000);
    assert.equal(etaInvoice.totalVatPiasters, 14000);

    const lookup = billing.getMerchantOrderEtaInvoice(storeId, orderId);
    assert.equal(lookup?.id, etaInvoice.id);
  });

  // ========================================================
  // 18. Multi-Store Accounts: Multiple Stores & Switcher (FR-ONB-012)
  // ========================================================
  await t.test('18. FR-ONB-012: Merchant Multiple Stores Ownership & Fast Switcher', () => {
    const demoUser = Array.from(dbService.db.users.values())[0];

    // Provision a second store for the same merchant user
    const secondStoreResult = onboarding.createAdditionalStoreForMerchant(demoUser.id, {
      name: 'متجر خير زمان للحلويات',
      subdomain: `khair-zaman-${Date.now().toString().slice(-4)}`,
      category: 'grocery',
      primaryLanguage: 'ar',
      whatsappNumber: '01099881122',
    });

    assert.ok(secondStoreResult.store.id);
    assert.notEqual(secondStoreResult.store.id, storeId);

    // List all merchant stores
    const userStores = onboarding.listMerchantStores(demoUser.id);
    assert.ok(userStores.length >= 2);
    assert.ok(userStores.some((s) => s.store.id === storeId));
    assert.ok(userStores.some((s) => s.store.id === secondStoreResult.store.id));

    // Fast switch active store context
    const switchSession = onboarding.switchActiveStore(demoUser.id, secondStoreResult.store.id);
    assert.equal(switchSession.store.id, secondStoreResult.store.id);
    assert.equal(switchSession.session.storeId, secondStoreResult.store.id);
    assert.equal(switchSession.session.userId, demoUser.id);
  });

  // ========================================================
  // 19. Regional Expansion & Multi-Currency (NFR-L10N-003, NFR-SCAL-001)
  // ========================================================
  await t.test('19. NFR-L10N-003 & NFR-SCAL-001: Multi-Currency, Regional Geo (KSA & UAE) & Read Replicas', () => {
    // 1. Multi-currency Money operations (EGP, SAR, AED, USD)
    const sarMoney = Money.fromMajorUnits(150, 'SAR');
    assert.equal(sarMoney.currency, 'SAR');
    assert.equal(sarMoney.format('ar'), '١٥٠٫٠٠ ر.س');
    assert.equal(sarMoney.format('en'), 'SAR 150.00');

    const aedMoney = Money.fromMajorUnits(250, 'AED');
    assert.equal(aedMoney.currency, 'AED');
    assert.equal(aedMoney.format('ar'), '٢٥٠٫٠٠ د.إ');

    // 2. Regional VAT rates (Egypt 14%, KSA 15%, UAE 5%)
    assert.equal(REGIONAL_VAT_RATES.EGP, 14);
    assert.equal(REGIONAL_VAT_RATES.SAR, 15);
    assert.equal(REGIONAL_VAT_RATES.AED, 5);

    const ksaVat = calculateRegionalVat(11500, 'SAR', true);
    assert.equal(ksaVat.vatMinorUnits, 1500); // 15% inclusive VAT
    assert.equal(ksaVat.vatRatePercent, 15);

    const uaeVat = calculateRegionalVat(10500, 'AED', true);
    assert.equal(uaeVat.vatMinorUnits, 500); // 5% inclusive VAT
    assert.equal(uaeVat.vatRatePercent, 5);

    // 3. Currency conversion
    const convertedEgpToSar = convertMinorUnits(13000, 'EGP', 'SAR');
    assert.equal(convertedEgpToSar, 1000); // 130 EGP ~ 10 SAR

    // 4. Regional Geo: KSA Regions & UAE Emirates
    assert.ok(SAUDI_REGIONS.length >= 4);
    assert.ok(SAUDI_REGIONS.some((r) => r.code === 'RUH' && r.nameAr === 'منطقة الرياض'));
    assert.ok(UAE_EMIRATES.length >= 3);
    assert.ok(UAE_EMIRATES.some((e) => e.code === 'DXB' && e.nameAr === 'إمارة دبي'));

    // 5. Regional Phone Normalization (KSA & UAE)
    assert.equal(normalizeSaudiPhone('0501234567'), '+966501234567');
    assert.equal(normalizeSaudiPhone('+966 51 234 5678'), '+966512345678');
    assert.equal(normalizeUaePhone('0509876543'), '+971509876543');
    assert.equal(normalizeUaePhone('+971 55 123 4567'), '+971551234567');

    // 6. Database Read Replica routing (NFR-SCAL-001)
    const readReplica = dbService.db.getReadReplica();
    assert.ok(readReplica);
    assert.equal(readReplica.stores.has(storeId), true);
  });
});
