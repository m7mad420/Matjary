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
import { AdminService } from '../admin/admin.service.js';
import type { DbProduct, DbProductVariant } from '@matjary/database';

test('Matjary Phase 2 Growth Release — Sprint 17 & Cross-Cutting S Items Test Suite', async (t) => {
  const dbService = new DatabaseService();
  const entitlements = new EntitlementsService(dbService);
  const notifications = new NotificationsService(dbService);
  const inventory = new InventoryService(dbService, notifications);
  const catalog = new CatalogService(dbService, entitlements);
  const storefront = new StorefrontService(dbService, entitlements, catalog);
  const marketing = new MarketingService(dbService);
  const billing = new BillingService(dbService, entitlements, notifications);
  const onboarding = new OnboardingService(dbService);
  const admin = new AdminService(dbService, entitlements);

  const demoStore = Array.from(dbService.db.stores.values())[0];
  const storeId = demoStore.id;
  const actorId = 'usr_merchant_sp17';

  // Setup sample product with variant for catalog & inventory tests
  const sampleProduct: DbProduct = {
    id: 'prod_sp17_sneakers',
    storeId,
    titleAr: 'حذاء رياضي أنيق',
    titleEn: 'Sport Running Sneakers',
    slug: 'sport-running-sneakers',
    descriptionAr: 'حذاء مريح وخفيف للجري والأنشطة اليومية',
    status: 'active',
    categoryId: 'cat-fashion',
    tags: ['sports', 'footwear', 'new'],
    images: [{ url: 'https://cdn.matjary.com/sneakers.jpg', altText: 'Sneakers' }],
    optionDefinitions: [{ name: 'Size', values: ['42', '43'] }],
    variants: [],
    seoTitle: 'حذاء رياضي - متجر القاهرة',
    seoDescription: 'تسوق أفضل الأحذية الرياضية',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const sampleVariant: DbProductVariant = {
    id: 'var_sp17_snk_42',
    storeId,
    productId: sampleProduct.id,
    sku: 'SNK-42-BLK',
    barcode: '6221234567890',
    pricePiasters: 75000, // 750.00 EGP
    costPricePiasters: 40000, // 400.00 EGP
    weightGrams: 500,
    stockQty: 0, // initially out of stock for back-in-stock test
    trackInventory: true,
    allowBackorder: false,
    lowStockThreshold: 5,
    options: { Size: '42' },
  };

  sampleProduct.variants.push(sampleVariant);
  dbService.db.products.set(sampleProduct.id, sampleProduct);
  dbService.db.variants.set(sampleVariant.id, sampleVariant);

  await t.test('1. FR-CAT-017: Product Feeds (Meta Catalog & Google Merchant Center XML)', () => {
    // Meta Catalog Feed (CSV)
    const metaFeed = catalog.generateProductFeed(storeId, 'meta');
    assert.equal(metaFeed.mimeType, 'text/csv; charset=utf-8');
    assert.ok(metaFeed.content.includes('id,title,description,availability,condition,price,link,image_link,brand'));
    assert.ok(metaFeed.content.includes('SNK-42-BLK'));
    assert.ok(metaFeed.content.includes('750.00 EGP'));
    assert.ok(metaFeed.content.includes('out of stock'));

    // Google Merchant Center Feed (RSS 2.0 XML)
    const googleFeed = catalog.generateProductFeed(storeId, 'google');
    assert.equal(googleFeed.mimeType, 'application/xml; charset=utf-8');
    assert.ok(googleFeed.content.includes('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.ok(googleFeed.content.includes('<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">'));
    assert.ok(googleFeed.content.includes('<g:id>SNK-42-BLK</g:id>'));
    assert.ok(googleFeed.content.includes('<g:availability>out_of_stock</g:availability>'));
    assert.ok(googleFeed.content.includes('<g:price>750.00 EGP</g:price>'));
  });

  await t.test('2. FR-INV-011: Back-in-Stock Notifications ("Notify me when available")', async () => {
    // Customer registers alert
    const alert = inventory.registerBackInStockAlert(storeId, {
      productId: sampleProduct.id,
      variantId: sampleVariant.id,
      customerPhone: '01012345678',
      channel: 'whatsapp',
    });

    assert.ok(alert.id);
    assert.equal(alert.status, 'pending');
    assert.equal(alert.customerPhone, '+201012345678');
    assert.equal(alert.channel, 'whatsapp');

    // List alerts
    const alerts = inventory.listBackInStockAlerts(storeId, 'pending');
    assert.ok(alerts.some((a) => a.id === alert.id));

    // Replenish stock -> triggers notification
    await inventory.adjustStockManual(storeId, actorId, {
      variantId: sampleVariant.id,
      delta: 15,
      reason: 'received',
      notes: 'New supplier batch shipment',
    });

    assert.equal(sampleVariant.stockQty, 15);
    const updatedAlert = dbService.db.backInStockAlerts.get(alert.id);
    assert.equal(updatedAlert?.status, 'notified');
    assert.ok(updatedAlert?.notifiedAt);
  });

  await t.test('3. FR-INV-010 & HW-002: Inventory Valuation & Barcode Scanner Lookup', () => {
    const valuation = inventory.getValuationReport(storeId);
    assert.ok(valuation.totalUnits >= 15);
    assert.ok(valuation.totalCostValuationPiasters > 0);
    assert.ok(valuation.totalRetailValuationPiasters > 0);
    assert.ok(valuation.potentialGrossMarginPiasters > 0);

    // HW-002: Hardware Barcode Scanner Lookup
    const lookup = inventory.lookupByBarcode(storeId, '6221234567890');
    assert.equal(lookup.variant.id, sampleVariant.id);
    assert.equal(lookup.variant.sku, 'SNK-42-BLK');
    assert.equal(lookup.variant.stockQty, 15);
  });

  await t.test('4. FR-STB-010: Theme Version History & Rollback (Last 10 Versions)', () => {
    const initialThemeId = demoStore.themeConfig.themeId;

    // Apply multiple updates to create snapshots
    storefront.updateThemeAndSections(storeId, actorId, {
      sections: [{ id: 'hero_1', type: 'hero_banner', visible: true, settings: { headline: 'Summer Collection' } }],
    });
    storefront.updateThemeAndSections(storeId, actorId, {
      sections: [{ id: 'hero_2', type: 'hero_banner', visible: true, settings: { headline: 'Winter Collection' } }],
    });

    const versions = storefront.listThemeVersions(storeId);
    assert.ok(versions.length >= 2);
    assert.ok(versions.length <= 10);

    // Rollback to earlier version
    const targetVersion = versions[versions.length - 1];
    const rollback = storefront.rollbackThemeVersion(storeId, actorId, targetVersion.id);
    assert.equal(rollback.restoredVersion, targetVersion.versionNumber);
  });

  await t.test('5. FR-STB-011: Announcement Bars & Promotion Pop-ups', () => {
    const announcementConfig = {
      bar: {
        enabled: true,
        textAr: 'شحن مجاني لجميع محافظات مصر للطلبات فوق 500 جنيه!',
        textEn: 'Free shipping on orders above 500 EGP!',
        backgroundColor: '#008060',
        textColor: '#ffffff',
      },
      popup: {
        enabled: true,
        titleAr: 'خصم خاص 15% على أول طلب',
        bodyAr: 'اشترك في النشرة الإخبارية واحصل على كود خصم فوري',
        type: 'promotion' as const,
        delaySeconds: 5,
        discountCode: 'WELCOME15',
      },
    };

    const saved = storefront.updateAnnouncementsAndPopups(storeId, actorId, announcementConfig);
    assert.equal(saved.bar?.enabled, true);
    assert.equal(saved.popup?.discountCode, 'WELCOME15');

    const fetched = storefront.getAnnouncementsAndPopups(storeId);
    assert.equal(fetched.bar?.textAr, announcementConfig.bar.textAr);
  });

  await t.test('6. FR-MKT-002: Automatic Discounts (Buy X Get Y & Tiered Quantity)', () => {
    // 1. Create Buy 2 Get 1 Free (100% discount on 1)
    const bxgy = marketing.createAutomaticDiscount(storeId, actorId, {
      title: 'اشتري 2 واحصل على 1 مجاناً',
      type: 'bxgy',
      bxgyConfig: {
        buyQuantity: 2,
        buyProductId: sampleProduct.id,
        getQuantity: 1,
        getProductId: sampleProduct.id,
        discountPercentage: 100,
      },
    });
    assert.ok(bxgy.id);

    // Cart with 3 items of sample product (unit price 750 EGP = 75000 piasters)
    const cartItems = [
      { productId: sampleProduct.id, variantId: sampleVariant.id, quantity: 3, unitPricePiasters: 75000 },
    ];

    const result = marketing.evaluateAutomaticDiscounts(storeId, cartItems);
    assert.equal(result.discountPiasters, 75000); // 1 free sneaker = 75000 piasters
    assert.equal(result.appliedDiscounts.length, 1);

    // 2. Create Tiered Quantity Discount: 5+ items -> 20% discount
    const tiered = marketing.createAutomaticDiscount(storeId, actorId, {
      title: 'خصم الجملة',
      type: 'tiered',
      tieredTiers: [
        { minQuantity: 5, discountPercentage: 20 },
      ],
    });

    const bulkCart = [
      { productId: 'prod_other', variantId: 'var_other', quantity: 5, unitPricePiasters: 10000 }, // 50000 piasters
    ];
    const bulkResult = marketing.evaluateAutomaticDiscounts(storeId, bulkCart);
    assert.equal(bulkResult.discountPiasters, 10000); // 20% of 50000 = 10000 piasters
  });

  await t.test('7. FR-MKT-005 & FR-MKT-007: Newsletter Subscriber Capture & Social Share Metadata', () => {
    // Newsletter capture
    const sub = marketing.subscribeNewsletter(storeId, {
      email: 'subscriber@example.com',
      phone: '01234567890',
      source: 'popup',
    });
    assert.ok(sub.id);
    assert.equal(sub.email, 'subscriber@example.com');
    assert.equal(sub.status, 'subscribed');

    // CSV export
    const csv = marketing.exportNewsletterSubscribersCsv(storeId);
    assert.ok(csv.includes('subscriber@example.com'));
    assert.ok(csv.includes('popup'));

    // Social share links
    const share = marketing.getSocialShareLinks(storeId, sampleProduct.id);
    assert.ok(share.channels.whatsapp.includes('api.whatsapp.com'));
    assert.ok(share.channels.facebook.includes('facebook.com/sharer'));
    assert.ok(share.channels.twitter.includes('twitter.com/intent'));
    assert.ok(share.channels.telegram.includes('t.me/share'));
    assert.ok(share.channels.pinterest.includes('pinterest.com/pin'));
  });

  await t.test('8. FR-SUB-010: Subscription Coupons & Merchant Referral Credits', () => {
    // 1. Subscription coupon
    billing.createSubscriptionCoupon({
      code: 'GROWTH50',
      discountPercentage: 50,
    });

    const couponResult = billing.applySubscriptionCoupon('GROWTH50', 50000); // 500 EGP
    assert.equal(couponResult.discountPiasters, 25000);
    assert.equal(couponResult.netAfterDiscountPiasters, 25000);

    // 2. Merchant referral
    const otherStore = Array.from(dbService.db.stores.values())[1];
    if (otherStore) {
      const refResult = billing.applyReferralCode(storeId, otherStore.subdomain);
      assert.equal(refResult.bonusCreditsPiasters, 10000); // 100 EGP credit
    }
  });

  await t.test('9. FR-SUB-011: Paid Add-Ons (WhatsApp Bundles, Staff Seats, Themes)', () => {
    const addon = billing.purchaseAddon(storeId, actorId, {
      type: 'whatsapp_bundle',
      quantity: 2, // 2x 1,000 extra messages
    });

    assert.ok(addon.id);
    assert.equal(addon.type, 'whatsapp_bundle');
    assert.equal(addon.quantity, 2);
    assert.equal(addon.monthlyPiasters, 50000); // 2 x 250 EGP = 500 EGP

    const addons = billing.listStoreAddons(storeId);
    assert.ok(addons.some((a) => a.id === addon.id));
  });

  await t.test('10. FR-SUB-012: Egyptian Tax Authority (ETA) E-Invoice Submission', async () => {
    // Ensure invoice exists
    const invoice = await billing.changePlan(storeId, actorId, {
      targetPlanCode: 'growth',
      billingCycle: 'monthly',
      paymentMethod: 'card',
    });

    const etaResult = billing.submitInvoiceToEta(storeId, invoice.invoice!.id);
    assert.equal(etaResult.success, true);
    assert.equal(etaResult.status, 'valid');
    assert.ok(etaResult.etaUuid.startsWith('ETA-EINV-'));
    assert.ok(etaResult.etaPayload.issuer.name.includes('Matjary Egypt LLC'));
    assert.equal(etaResult.etaPayload.documentType, 'I');
    assert.equal(etaResult.etaPayload.taxpayerActivityCode, '6201');
  });

  await t.test('11. Cross-Cutting S Items (2FA, Verification, Transfer, Settings, Impersonation, Tickets, Announcements)', () => {
    const demoUser = Array.from(dbService.db.users.values())[0];

    // FR-ONB-011: Merchant 2FA
    const setup2fa = onboarding.enable2FA(demoUser.id);
    assert.ok(setup2fa.secret.startsWith('MTR2FA_'));
    const activate2fa = onboarding.verifyAndActivate2FA(demoUser.id, '123456');
    assert.equal(activate2fa.enabled, true);

    // FR-ONB-009: Business Verification
    const verification = onboarding.submitBusinessVerification(storeId, actorId, {
      commercialRegistrationUrl: 'https://cdn.matjary.com/cr_doc.pdf',
      taxCardUrl: 'https://cdn.matjary.com/tax_card.pdf',
    });
    assert.equal(verification.status, 'pending');

    // FR-SET-004 & FR-SET-005: Checkout Settings & Numerals
    const checkoutSettings = onboarding.updateCheckoutSettings(storeId, actorId, {
      orderNumberPrefix: 'EGY-',
      fields: {
        email: 'required',
        lastName: 'required',
        addressLine2: 'optional',
        postalCode: 'hidden',
        notes: 'optional',
      },
      numerals: 'eastern',
    });
    assert.equal(checkoutSettings.orderNumberPrefix, 'EGY-');
    assert.equal(checkoutSettings.numerals, 'eastern');

    // FR-ADM-005: Support Impersonation Session
    const impSession = admin.createImpersonationSession('admin_staff_1', 'support@matjary.com', {
      storeId,
      reason: 'Merchant reported issue with payment gateway webhooks',
      durationMinutes: 30,
    });
    assert.ok(impSession.session.id.startsWith('imp_'));
    assert.ok(impSession.dashboardUrl.includes('readonly=true'));

    // FR-ADM-008: Support Ticketing
    const ticket = admin.createSupportTicket(storeId, demoUser.id, demoUser.phone, {
      subject: 'استفسار بخصوص الربط مع شركة بوسطة',
      message: 'نحتاج لمساعدة في ضبط مواعيد استلام الطرود من المخزن الرئيسي',
      priority: 'high',
    });
    assert.ok(ticket.id.startsWith('tkt_'));
    const tickets = admin.listSupportTickets();
    assert.ok(tickets.some((t) => t.id === ticket.id && t.merchantContext.storeName === demoStore.name));

    // FR-ADM-009: Platform Announcements
    const announcement = admin.createPlatformAnnouncement('admin_staff_1', {
      titleAr: 'تحديث أوقات العمل في إجازة عيد الفطر المبارك',
      bodyAr: 'يرجى مراجعة مواعيد تسليم شركات الشحن خلال الإجازة الرسمية',
      target: 'all',
      type: 'banner',
    });
    assert.ok(announcement.id);
    const announcements = admin.listPlatformAnnouncements(true);
    assert.ok(announcements.some((a) => a.id === announcement.id));
  });
});
