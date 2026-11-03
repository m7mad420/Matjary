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
import type { DbOrder, DbProduct, DbProductVariant } from '@matjary/database';

test('Matjary Phase 2 Growth Release — Sprints 14–15 Test Suite', async (t) => {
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

  const demoStore = Array.from(dbService.db.stores.values())[0];
  const storeId = demoStore.id;

  // Setup catalog items for testing
  const productId = 'prod_sprint14_1';
  const testProduct: DbProduct = {
    id: productId,
    storeId,
    titleAr: 'تيشيرت قطن مصري فاخر',
    titleEn: 'Luxury Egyptian Cotton T-Shirt',
    slug: 'luxury-egyptian-cotton-tshirt',
    descriptionAr: 'مصنوع من أجود خيوط القطن المصري 100%',
    status: 'active',
    categoryId: 'cat-fashion',
    images: [{ url: 'https://media-cdn.matjary.com/test-tshirt.webp' }],
    optionDefinitions: [{ name: 'Size', values: ['M', 'L'] }],
    variants: [],
    tags: ['summer', 'cotton'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  dbService.db.products.set(productId, testProduct);

  const var1Id = 'var_tshirt_m';
  const var2Id = 'var_tshirt_l';

  const variantM: DbProductVariant = {
    id: var1Id,
    storeId,
    productId,
    sku: 'TSHIRT-COT-M',
    pricePiasters: 35000, // 350 EGP
    costPricePiasters: 18000,
    stockQty: 30,
    weightGrams: 300,
    trackInventory: true,
    allowBackorder: false,
    lowStockThreshold: 5,
    options: { Size: 'M' },
  };

  const variantL: DbProductVariant = {
    id: var2Id,
    storeId,
    productId,
    sku: 'TSHIRT-COT-L',
    pricePiasters: 35000,
    costPricePiasters: 18000,
    stockQty: 25,
    weightGrams: 320,
    trackInventory: true,
    allowBackorder: false,
    lowStockThreshold: 5,
    options: { Size: 'L' },
  };

  dbService.db.variants.set(var1Id, variantM);
  dbService.db.variants.set(var2Id, variantL);

  // 1. Multi-courier Adapters & Courier Pickup Scheduling (FR-SHP-005 ext., FR-SHP-010)
  await t.test('1. Multi-courier Adapters (Mylerz, Aramex, J&T) and Pickup Scheduling (FR-SHP-005, FR-SHP-010)', async () => {
    // Connect Mylerz, Aramex, and J&T Express credentials
    for (const carrier of ['mylerz', 'aramex', 'jtexpress']) {
      const conn = await shipping.connectCourier(storeId, 'user-admin', `secret_key_${carrier}_test`, carrier);
      assert.equal(conn.connected, true);
      assert.equal(conn.carrier, carrier);
    }

    // Schedule courier pickup with warehouse details
    const pickup = await shipping.schedulePickupRequest(storeId, 'user-admin', {
      carrier: 'mylerz',
      pickupDate: '2026-11-05',
      timeWindow: 'afternoon',
      packageCount: 8,
      warehouseAddress: {
        governorateCode: 'CAI',
        city: 'Nasr City',
        streetAddress: '40 Abbas El Akkad St',
        contactPhone: '+201012345678',
      },
      notes: 'Please bring thermal barcode scanner',
    });

    assert.ok(pickup.id);
    assert.equal(pickup.carrier, 'mylerz');
    assert.equal(pickup.status, 'confirmed');
    assert.ok(pickup.pickupReference.startsWith('PKP-'));
    assert.equal(pickup.packageCount, 8);

    const pickups = shipping.listPickupRequests(storeId);
    assert.equal(pickups.length >= 1, true);
    assert.equal(pickups[0].carrier, 'mylerz');
  });

  // 2. Partial Order Fulfillment (FR-SHP-012)
  await t.test('2. Partial Order Fulfilment: split order items into multiple shipments (FR-SHP-012)', async () => {
    // Create multi-item order: 2x Medium, 3x Large
    const orderId = 'order_partial_test_1';
    const multiItemOrder: DbOrder = {
      id: orderId,
      storeId,
      orderNumber: 2001,
      customerId: 'cust_part_1',
      customerName: 'طارق حسام',
      customerPhone: '+201099887766',
      status: 'confirmed',
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      fulfilmentStatus: 'unfulfilled',
      shippingMethod: 'courier',
      source: 'storefront',
      subtotalPiasters: 175000,
      shippingPiasters: 5000,
      discountPiasters: 0,
      codFeePiasters: 0,
      taxPiasters: 0,
      totalPiasters: 180000,
      unconfirmedFlagged: false,
      stockReserved: true,
      shippingAddress: {
        governorateId: 'eg-cai',
        cityId: 'cairo',
        streetAddress: '12 Ramses St',
      },
      items: [
        {
          id: 'item_1',
          variantId: var1Id,
          productId,
          titleSnapshot: 'تيشيرت قطن مصري فاخر (M)',
          skuSnapshot: 'TSHIRT-COT-M',
          optionsSnapshot: { Size: 'M' },
          unitPricePiasters: 35000,
          costPricePiasters: 18000,
          quantity: 2,
          totalPiasters: 70000,
        },
        {
          id: 'item_2',
          variantId: var2Id,
          productId,
          titleSnapshot: 'تيشيرت قطن مصري فاخر (L)',
          skuSnapshot: 'TSHIRT-COT-L',
          optionsSnapshot: { Size: 'L' },
          unitPricePiasters: 35000,
          costPricePiasters: 18000,
          quantity: 3,
          totalPiasters: 105000,
        },
      ],
      events: [],
      tags: [],
      language: 'ar',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    dbService.db.orders.set(orderId, multiItemOrder);

    // Fulfill partially: Ship only 2x Medium items first via Mylerz
    const part1 = await shipping.fulfillOrderPartial(storeId, 'user-admin', orderId, {
      carrier: 'mylerz',
      items: [{ sku: 'TSHIRT-COT-M', quantity: 2 }],
    });

    assert.equal(part1.order.fulfilmentStatus, 'partially_fulfilled');
    assert.equal(part1.order.status, 'processing');
    assert.ok(part1.shipment.awbNumber.startsWith('MYZ-'));
    assert.deepEqual(part1.shipment.itemsFulfilled, [{ sku: 'TSHIRT-COT-M', quantity: 2 }]);

    // Attempt to over-fulfill Medium items should fail
    await assert.rejects(
      () =>
        shipping.fulfillOrderPartial(storeId, 'user-admin', orderId, {
          carrier: 'mylerz',
          items: [{ sku: 'TSHIRT-COT-M', quantity: 1 }],
        }),
      /Remaining unfulfilled: 0/,
    );

    // Fulfill remaining 3x Large items via Aramex
    const part2 = await shipping.fulfillOrderPartial(storeId, 'user-admin', orderId, {
      carrier: 'aramex',
      items: [{ sku: 'TSHIRT-COT-L', quantity: 3 }],
    });

    assert.equal(part2.order.fulfilmentStatus, 'fulfilled');
    assert.equal(part2.order.status, 'shipped');
    assert.ok(part2.shipment.awbNumber.startsWith('ARX-'));
  });

  // 3. Customer Segments (FR-CRM-004)
  await t.test('3. Customer Segments: new, repeat, VIP, inactive, refused-delivery (FR-CRM-004)', () => {
    const now = Date.now();
    const eightyDaysAgo = new Date(now - 80 * 24 * 3600 * 1000).toISOString();

    // 1. New Customer (1 order)
    customers.upsertFromOrder({
      storeId,
      name: 'عميل جديد',
      phone: '+201011110001',
      address: { city: 'Cairo' },
      orderTotalPiasters: 25000,
      marketingConsent: true,
    });

    // 2. Repeat Customer (2 orders)
    const repeatCust = customers.upsertFromOrder({
      storeId,
      name: 'عميل متكرر',
      phone: '+201011110002',
      address: { city: 'Giza' },
      orderTotalPiasters: 30000,
      marketingConsent: true,
    });
    customers.upsertFromOrder({
      storeId,
      name: 'عميل متكرر',
      phone: '+201011110002',
      address: { city: 'Giza' },
      orderTotalPiasters: 35000,
      marketingConsent: true,
    });

    // 3. VIP Customer (>= 3 orders or high spend)
    for (let i = 0; i < 3; i++) {
      customers.upsertFromOrder({
        storeId,
        name: 'عميل مميز VIP',
        phone: '+201011110003',
        address: { city: 'Alexandria' },
        orderTotalPiasters: 120000,
        marketingConsent: true,
      });
    }

    // 4. Inactive Customer (>60 days since last order)
    const inactiveCust = customers.upsertFromOrder({
      storeId,
      name: 'عميل خامل',
      phone: '+201011110004',
      address: { city: 'Mansoura' },
      orderTotalPiasters: 15000,
      marketingConsent: true,
    });
    inactiveCust.lastOrderAt = eightyDaysAgo;

    // 5. Refused Delivery Customer
    const refusedCust = customers.upsertFromOrder({
      storeId,
      name: 'عميل رفض استلام',
      phone: '+201011110005',
      address: { city: 'Tanta' },
      orderTotalPiasters: 10000,
      marketingConsent: false,
    });
    refusedCust.refusedDeliveriesCount = 2;
    refusedCust.tags.push('refused_delivery');

    // Query segments
    const newSeg = customers.listCustomers(storeId, { segment: 'new' });
    assert.ok(newSeg.some((c) => c.phone === '+201011110001'));

    const repeatSeg = customers.listCustomers(storeId, { segment: 'repeat' });
    assert.ok(repeatSeg.some((c) => c.phone === '+201011110002'));

    const vipSeg = customers.listCustomers(storeId, { segment: 'vip' });
    assert.ok(vipSeg.some((c) => c.phone === '+201011110003'));

    const inactiveSeg = customers.listCustomers(storeId, { segment: 'inactive' });
    assert.ok(inactiveSeg.some((c) => c.phone === '+201011110004'));

    const refusedSeg = customers.listCustomers(storeId, { segment: 'refused_delivery' });
    assert.ok(refusedSeg.some((c) => c.phone === '+201011110005'));
  });

  // 4. Customer CSV Import with Mandatory PDPL Consent Attestation (FR-CRM-006)
  await t.test('4. Customer CSV Import: enforces PDPL consent attestation & validates phone numbers (FR-CRM-006)', () => {
    const csvData = [
      'name,phone,email,tags',
      'كريم عبد العزيز,01091234567,karim@example.com,vip|cairo',
      'منى زكي,01187654321,mona@example.com,alex',
      'رقم غير صالح,12345,bad@example.com,error_row',
    ].join('\n');

    // Attempt import without consent attestation must throw
    assert.throws(
      () => customers.importCustomersCsv(storeId, 'user-admin', csvData, { consentAttested: false }),
      /PDPL compliance.*requires explicit consent attestation/,
    );

    // Import with consent attestation
    const result = customers.importCustomersCsv(storeId, 'user-admin', csvData, { consentAttested: true });
    assert.equal(result.imported, 2);
    assert.equal(result.skipped, 1);
    assert.equal(result.errors.length, 1);
    assert.ok(result.errors[0].includes('Invalid Egyptian mobile number'));

    const importedCust = customers.findByPhone(storeId, '+201091234567');
    assert.ok(importedCust);
    assert.equal(importedCust.name, 'كريم عبد العزيز');
    assert.equal(importedCust.marketingConsent, true);
    assert.ok(importedCust.tags.includes('vip'));
  });

  // 5. WhatsApp Broadcast Campaigns (FR-WAP-011)
  await t.test('5. WhatsApp Broadcast Campaigns: create, segment targeting, and metric reporting (FR-WAP-011)', async () => {
    // Create campaign targeted to VIP segment
    const campaign = whatsapp.createBroadcastCampaign(storeId, 'user-admin', {
      name: 'عرض الصيف الخاص لعملاء VIP',
      segment: 'vip',
      templateName: 'vip_summer_promo_2026',
      templateLanguage: 'ar',
      variables: { discount_code: 'VIP50' },
    });

    assert.ok(campaign.id);
    assert.equal(campaign.segment, 'vip');
    assert.ok(campaign.totalRecipients >= 1);
    assert.equal(campaign.status, 'draft');

    // Execute campaign
    const executed = await whatsapp.executeBroadcastCampaign(storeId, campaign.id);
    assert.equal(executed.status, 'completed');
    assert.ok(executed.sentCount >= 1);
    assert.ok(executed.deliveredCount >= 1);
    assert.ok(executed.readCount >= 0);
    assert.ok(executed.clickCount >= 0);

    const campaigns = whatsapp.listBroadcastCampaigns(storeId);
    assert.ok(campaigns.some((c) => c.id === campaign.id));
  });

  // 6. WhatsApp Checkout Mode (FR-WAP-003)
  await t.test('6. WhatsApp Checkout Mode: creates pending order, reserves stock, and generates deep link (FR-WAP-003)', async () => {
    const stockBeforeM = dbService.db.variants.get(var1Id)!.stockQty;

    const res = await whatsapp.createWhatsAppCheckoutOrder(storeId, {
      customerName: 'عمر شريف',
      customerPhone: '01055554433',
      shippingAddress: {
        governorateId: 'eg-cai',
        cityId: 'cairo',
        streetAddress: '25 شارع المعز',
        building: 'عمارة 4',
        apartment: 'شقة 12',
      },
      items: [{ variantId: var1Id, quantity: 2 }],
      notes: 'برجاء الاتصال قبل التوصيل',
    });

    // Check Order
    assert.ok(res.order.id);
    assert.ok(res.order.orderNumber > 0);
    assert.equal(res.order.status, 'pending_confirmation');
    assert.equal(res.order.paymentMethod, 'whatsapp_pending');
    assert.equal(res.order.paymentStatus, 'pending');
    assert.equal(res.order.totalPiasters, 70000); // 700 EGP
    assert.ok(res.order.tags && res.order.tags.includes('whatsapp_checkout'));

    // Check Inventory Reservation
    const stockAfterM = dbService.db.variants.get(var1Id)!.stockQty;
    assert.equal(stockAfterM, stockBeforeM - 2);

    // Check Formatted WhatsApp Arabic Text & Deep Link
    assert.ok(res.formattedMessage.includes('طلب جديد من متجر'));
    assert.ok(res.formattedMessage.includes('عمر شريف'));
    assert.ok(res.formattedMessage.includes('TSHIRT-COT-M'));
    assert.ok(res.formattedMessage.includes('٧٠٠') || res.formattedMessage.includes('700'));
    assert.ok(res.whatsappDeepLink.startsWith('https://wa.me/'));
    assert.ok(res.whatsappDeepLink.includes(encodeURIComponent('عمر شريف')));
  });
});
