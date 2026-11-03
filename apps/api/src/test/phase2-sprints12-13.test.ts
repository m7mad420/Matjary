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
import type { DbOrder, DbProductVariant } from '@matjary/database';

test('Matjary Phase 2 Growth Release — Sprints 12–13 Test Suite', async (t) => {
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

  // Setup test variant in catalog
  const variantId = 'var_test_sprint12';
  const testVariant: DbProductVariant = {
    id: variantId,
    storeId,
    productId: 'prod_test_1',
    sku: 'SKU-HOODIE-BLK-L',
    pricePiasters: 60000, // 600 EGP
    costPricePiasters: 35000,
    stockQty: 20,
    weightGrams: 500,
    trackInventory: true,
    allowBackorder: false,
    lowStockThreshold: 5,
    options: { Size: 'L', Color: 'Black' },
  };
  dbService.db.variants.set(variantId, testVariant);

  // Setup test order
  const orderId = 'order_sprint12_test_1';
  const testOrder: DbOrder = {
    id: orderId,
    storeId,
    orderNumber: 3001,
    customerId: 'cust_sprint12',
    customerPhone: '+201011223344',
    customerName: 'سارة فهمي',
    source: 'storefront',
    language: 'ar',
    status: 'delivered',
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    fulfilmentStatus: 'fulfilled',
    shippingMethod: 'standard',
    subtotalPiasters: 120000, // 2 items = 1,200 EGP
    discountPiasters: 0,
    shippingPiasters: 5000,
    codFeePiasters: 2000,
    taxPiasters: 0,
    totalPiasters: 127000,
    shippingAddress: { city: 'مدينة نصر', governorate: 'cairo' },
    unconfirmedFlagged: false,
    stockReserved: false,
    items: [
      {
        id: 'item_1',
        variantId,
        productId: 'prod_test_1',
        titleSnapshot: 'هودي شتوي قطن أسود',
        skuSnapshot: 'SKU-HOODIE-BLK-L',
        optionsSnapshot: { Size: 'L' },
        unitPricePiasters: 60000,
        costPricePiasters: 35000,
        quantity: 2,
        totalPiasters: 120000,
      },
    ],
    events: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  dbService.db.orders.set(orderId, testOrder);

  await t.test('1. Returns & Exchanges: request, approve, receive and restock inventory (FR-ORD-010)', async () => {
    // Initial inventory is 20
    assert.equal(testVariant.stockQty, 20);

    // 1. Customer requests return of 1 item
    const ret = await orders.requestReturn(storeId, orderId, {
      type: 'return',
      items: [{ variantId, quantity: 1 }],
      reason: 'المقاس طلع كبير قليلاً',
    });
    assert.equal(ret.status, 'requested');
    assert.equal(ret.refundPiasters, 60000); // 600 EGP
    assert.equal(testOrder.returnRequest?.status, 'requested');

    // 2. Staff approves return
    const approved = await orders.resolveReturn(storeId, ret.id, 'staff_1', 'approve', 'Approved return');
    assert.equal(approved.status, 'approved');

    // 3. Receive and restock
    const completed = await orders.resolveReturn(
      storeId,
      ret.id,
      'staff_1',
      'receive_and_restock',
      'Inspected and restocked',
    );
    assert.equal(completed.status, 'completed');
    assert.equal(completed.restocked, true);

    // Verify inventory restored from 20 -> 21
    assert.equal(testVariant.stockQty, 21);
  });

  await t.test('2. COD Collection & Settlement Tracking: status tracking and courier payout batch (FR-ORD-012)', async () => {
    // 1. Update collection status
    const statusUpdate = orders.updateCodCollectionStatus(
      storeId,
      orderId,
      'collected_by_courier',
      'Driver received 1,270 EGP',
    );
    assert.equal(statusUpdate.codCollectionStatus, 'collected_by_courier');

    // 2. Create courier settlement batch
    const settlement = orders.createCodSettlementBatch(
      storeId,
      'bosta',
      [orderId],
      7000, // 70 EGP courier shipping fee
      'IBAN-EG1234567890',
    );
    assert.equal(settlement.status, 'settled_to_merchant');
    assert.equal(settlement.totalCodPiasters, 127000);
    assert.equal(settlement.courierFeesPiasters, 7000);
    assert.equal(settlement.netPayoutPiasters, 120000); // 1,200 EGP net
    assert.equal(testOrder.paymentStatus, 'paid');

    const settlementsList = orders.listCodSettlements(storeId);
    assert.ok(settlementsList.length >= 1);
  });

  await t.test('3. High-Risk Order Flagging & Risk Score Engine (FR-ORD-013)', async () => {
    // Low-risk order test
    const lowRisk = orders.computeOrderRiskScore(storeId, {
      phone: '+201011223344',
      totalPiasters: 40000, // 400 EGP
    });
    assert.equal(lowRisk.riskTier, 'low');
    assert.ok(lowRisk.riskScore < 40);

    // High-risk order test (high value > 2,000 EGP + new unverified + high velocity)
    const highRisk = orders.computeOrderRiskScore(storeId, {
      phone: '+201099998888',
      totalPiasters: 350000, // 3,500 EGP
    });
    assert.ok(highRisk.riskScore >= 40);
    assert.ok(highRisk.riskFlags.includes('high_value_order'));
    assert.ok(highRisk.riskFlags.includes('new_unverified_customer'));
  });

  await t.test('4. Order Tags & Staff Assignment (FR-ORD-015)', async () => {
    // 1. Update tags
    const tagged = orders.updateOrderTags(storeId, orderId, ['VIP', 'Urgent']);
    assert.deepEqual(tagged.tags, ['VIP', 'Urgent']);

    // 2. Assign staff member
    const assigned = orders.assignOrderStaff(storeId, orderId, 'staff_101', 'مريم خالد');
    assert.equal(assigned.assignedStaffId, 'staff_101');
    assert.equal(assigned.assignedStaffName, 'مريم خالد');
    assert.ok(assigned.events.some((e) => e.notes?.includes('مريم خالد')));
  });

  await t.test('5. Customer Cancellation Request from Tracking Page (FR-ORD-016)', async () => {
    // Create pre-shipment order with reserved stock
    const preShipmentOrderId = 'order_cancel_track_1';
    testVariant.stockQty = 10;
    const cancelOrder: DbOrder = {
      id: preShipmentOrderId,
      storeId,
      orderNumber: 3002,
      customerId: 'cust_cancel_1',
      customerPhone: '+201066778899',
      customerName: 'عمر خالد',
      source: 'storefront',
      language: 'ar',
      status: 'confirmed',
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      fulfilmentStatus: 'unfulfilled',
      shippingMethod: 'standard',
      subtotalPiasters: 60000,
      discountPiasters: 0,
      shippingPiasters: 5000,
      codFeePiasters: 0,
      taxPiasters: 0,
      totalPiasters: 65000,
      shippingAddress: {},
      unconfirmedFlagged: false,
      stockReserved: true,
      items: [
        {
          id: 'item_2',
          variantId,
          productId: 'prod_test_1',
          titleSnapshot: 'هودي شتوي قطن أسود',
          skuSnapshot: 'SKU-HOODIE-BLK-L',
          optionsSnapshot: { Size: 'L' },
          unitPricePiasters: 60000,
          costPricePiasters: 35000,
          quantity: 2,
          totalPiasters: 60000,
        },
      ],
      events: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    dbService.db.orders.set(preShipmentOrderId, cancelOrder);

    // Cancel from tracking page
    const cancelResult = await orders.requestCustomerCancellation(
      storeId,
      preShipmentOrderId,
      '+201066778899',
      'طلب خاطئ أريد تغيير المقاس',
    );
    assert.equal(cancelResult.cancelled, true);
    assert.equal(cancelOrder.status, 'cancelled');
    assert.equal(cancelOrder.stockReserved, false);
    // Stock restored 10 -> 12
    assert.equal(testVariant.stockQty, 12);
  });

  await t.test('6. Custom WhatsApp Templates Submission (FR-WAP-008)', async () => {
    const tpl = await whatsapp.submitCustomTemplate(storeId, 'user_merchant_1', {
      name: 'flash_sale_eid_offer',
      category: 'MARKETING',
      language: 'ar',
      bodyText: 'عروض العيد بدأت في متجرنا! احصل على خصم {{1}} باستخدام الكود: {{2}}.',
      buttons: ['تسوق الآن', 'إلغاء الاشتراك'],
    });
    assert.equal(tpl.name, 'flash_sale_eid_offer');
    assert.equal(tpl.category, 'MARKETING');
    assert.equal(tpl.metaStatus, 'pending');
  });

  await t.test('7. Abandoned Checkout Tracking & Recovery via WhatsApp (FR-MKT-003, FR-WAP-010)', async () => {
    // 1. Record abandoned checkout
    const abandoned = marketing.recordAbandonedCheckout(storeId, {
      customerPhone: '+201055443322',
      customerName: 'ياسمين علي',
      marketingConsent: true,
      items: [
        {
          productId: 'prod_test_1',
          variantId,
          title: 'هودي شتوي قطن أسود',
          pricePiasters: 60000,
          quantity: 1,
        },
      ],
      subtotalPiasters: 60000,
      recoveryDiscountCode: 'COMEBACK10',
    });
    assert.equal(abandoned.recoveryStatus, 'abandoned');
    assert.ok(abandoned.recoveryUrl.includes('recover='));

    // 2. Trigger recovery
    const recovery = await marketing.triggerAbandonedCartRecovery(storeId, abandoned.id, 'whatsapp');
    assert.equal(recovery.sent, true);
    assert.equal(abandoned.recoveryStatus, 'recovery_sent');

    // 3. Mark recovered upon order placement
    const recovered = marketing.markAbandonedCartRecovered(storeId, abandoned.id, 'order_rec_999');
    assert.equal(recovered.recoveryStatus, 'recovered');
    assert.equal(recovered.recoveredOrderId, 'order_rec_999');
  });

  await t.test('8. Customizable Notification Content & SMS Fallback (FR-NTF-003, FR-NTF-005)', async () => {
    // 1. Set custom notification template
    const tpl = notifications.setCustomTemplate(storeId, {
      event: 'order_shipped',
      channel: 'sms',
      titleAr: 'متجري',
      bodyAr: 'طلبك رقم #{{order_number}} في الطريق إليك عبر {{store_name}}! يمكنك التتبع هنا: {{tracking_url}}',
    });
    assert.equal(tpl.event, 'order_shipped');

    // 2. Render interpolated content
    const rendered = notifications.renderContent(
      storeId,
      'order_shipped',
      'sms',
      { order_number: '1099', store_name: 'بوتيك القاهرة', tracking_url: 'https://bosta.co/track' },
      'Default Title',
      'Default Body',
    );
    assert.ok(rendered.body.includes('#1099'));
    assert.ok(rendered.body.includes('بوتيك القاهرة'));
    assert.ok(rendered.body.includes('https://bosta.co/track'));

    // 3. Send notification with SMS Fallback (FR-NTF-005)
    const fallbackRes = await notifications.sendWithSmsFallback(
      storeId,
      '+201011223344',
      'تنبيه شحن الطلب',
      { forceSms: true },
    );
    assert.equal(fallbackRes.delivered, true);
    assert.equal(fallbackRes.channelUsed, 'sms');
    assert.equal(fallbackRes.fallbackTriggered, true);
  });
});
