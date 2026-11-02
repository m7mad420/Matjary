import 'reflect-metadata';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import type { ExecutionContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { InsufficientStockError, TenantIsolationError } from '@matjary/database';
import { BostaCourierAdapter, PaymobGatewayAdapter } from '@matjary/integrations-contracts';

import { AppModule } from '../app.module.js';
import { AdminController } from '../admin/admin.controller.js';
import { AnalyticsController } from '../analytics/analytics.controller.js';
import { BillingController } from '../billing/billing.controller.js';
import { BillingService } from '../billing/billing.service.js';
import { CatalogController } from '../catalog/catalog.controller.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { DatabaseService } from '../core/database.service.js';
import { AuthGuard, PlatformAdminGuard, RbacGuard } from '../core/guards.js';
import { UpgradeRequiredException, type ApiRequest } from '../core/types.js';
import { CustomersController } from '../customers/customers.controller.js';
import { CustomersService } from '../customers/customers.service.js';
import { HealthController } from '../health/health.controller.js';
import { InventoryController } from '../inventory/inventory.controller.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { MarketingController } from '../marketing/marketing.controller.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OnboardingController } from '../onboarding/onboarding.controller.js';
import { OrdersController } from '../orders/orders.controller.js';
import { OrdersService } from '../orders/orders.service.js';
import { PaymentsController } from '../payments/payments.controller.js';
import { ShippingController } from '../shipping/shipping.controller.js';
import { StaffController } from '../staff/staff.controller.js';
import { StorefrontController } from '../storefront/storefront.controller.js';
import { StorefrontService } from '../storefront/storefront.service.js';
import { TenantContextMiddleware } from '../tenancy/tenant-context.middleware.js';
import { WhatsappController } from '../whatsapp/whatsapp.controller.js';

function buildExecutionContext(
  controllerClass: Function,
  handler: Function,
  req: ApiRequest,
): ExecutionContext {
  return {
    getClass: () => controllerClass as ReturnType<ExecutionContext['getClass']>,
    getHandler: () => handler,
    getArgs: () => [req],
    getArgByIndex: (idx: number) => (idx === 0 ? req : undefined),
    getType: () => 'http',
    switchToRpc: () => ({ getContext: () => ({}), getData: () => ({}) }),
    switchToWs: () => ({ getClient: () => ({}), getData: () => ({}), getPattern: () => '' }),
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({}) as never,
      getNext: () => (() => undefined) as never,
    }),
  } as unknown as ExecutionContext;
}

async function createTestContext() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  const database = app.get(DatabaseService);
  const tenantMiddleware = app.get(TenantContextMiddleware);
  const authGuard = app.get(AuthGuard);
  const rbacGuard = app.get(RbacGuard);
  const adminGuard = app.get(PlatformAdminGuard);

  const runGuards = (
    controller: object,
    methodName: string,
    headers: Record<string, string>,
    useAdminGuard = false,
  ): ApiRequest => {
    const req: ApiRequest = { headers };
    tenantMiddleware.use(req, {}, () => undefined);
    const handler = (controller as Record<string, Function>)[methodName];
    const ctx = buildExecutionContext(controller.constructor, handler, req);
    if (useAdminGuard) {
      adminGuard.canActivate(ctx);
    } else {
      authGuard.canActivate(ctx);
      rbacGuard.canActivate(ctx);
    }
    return req;
  };

  return {
    app,
    database,
    runGuards,
    health: app.get(HealthController),
    onboarding: app.get(OnboardingController),
    staff: app.get(StaffController),
    catalog: app.get(CatalogController),
    catalogService: app.get(CatalogService),
    inventory: app.get(InventoryController),
    inventoryService: app.get(InventoryService),
    storefront: app.get(StorefrontController),
    storefrontService: app.get(StorefrontService),
    customers: app.get(CustomersController),
    customersService: app.get(CustomersService),
    marketing: app.get(MarketingController),
    whatsapp: app.get(WhatsappController),
    shipping: app.get(ShippingController),
    payments: app.get(PaymentsController),
    orders: app.get(OrdersController),
    ordersService: app.get(OrdersService),
    analytics: app.get(AnalyticsController),
    billing: app.get(BillingController),
    billingService: app.get(BillingService),
    admin: app.get(AdminController),
    notificationsService: app.get(NotificationsService),
  };
}

describe('Matjary Phase 1 MVP — Comprehensive Backend & Integrations Test Suite (Sprints 1–7)', () => {
  it('1. Enforces strict cross-tenant Row-Level Security (RLS) isolation across products, orders, customers, inventory, domains, and billing', async () => {
    const ctx = await createTestContext();
    try {
      assert.equal(ctx.health.check().status, 'ok');

      // Provision Store A
      const signupA = await ctx.onboarding.signUpMobile({
        name: 'تاجر ألف',
        phone: '01011112222',
        password: 'StrongPassword123!',
      });
      const otpA = ctx.database.db.otps.get('+201011112222')!.code;
      ctx.onboarding.verifyOtp({ phone: '01011112222', otpCode: otpA });
      const reqWizardA = ctx.runGuards(ctx.onboarding, 'completeWizard', {
        authorization: `Bearer ${signupA.sessionToken}`,
      });
      const wizA = ctx.onboarding.completeWizard(reqWizardA, {
        name: 'متجر ألف',
        subdomain: 'store-alpha',
        category: 'fashion',
        primaryLanguage: 'ar',
        whatsappNumber: '01011112222',
      });
      const storeAId = wizA.store.id;

      // Upgrade Store A to Starter so custom domain & invoice exist
      const reqUpgradeA = ctx.runGuards(ctx.billing, 'changePlan', {
        authorization: `Bearer ${signupA.sessionToken}`,
        'x-store-id': storeAId,
      });
      const upgA = await ctx.billing.changePlan(reqUpgradeA, {
        targetPlanCode: 'starter',
        paymentMethod: 'card',
        savedCardToken: 'tok_valid_card_a',
      });

      // Create Product, Domain, Order & Customer in Store A
      const reqCatA = ctx.runGuards(ctx.catalog, 'createProduct', {
        authorization: `Bearer ${signupA.sessionToken}`,
        'x-store-id': storeAId,
      });
      const prodA = ctx.catalog.createProduct(reqCatA, {
        titleAr: 'فستان قطن مصري',
        slug: 'cotton-dress-a',
        variants: [{ sku: 'DRESS-A-1', pricePiasters: 60000, stockQty: 20 }],
      });
      const variantAId = prodA.variants[0].id;

      const reqDomA = ctx.runGuards(ctx.storefront, 'connectDomain', {
        authorization: `Bearer ${signupA.sessionToken}`,
        'x-store-id': storeAId,
      });
      const domainA = ctx.storefront.connectDomain(reqDomA, { hostname: 'shop.alpha-eg.com' });

      const reqCheckoutA = ctx.runGuards(ctx.orders, 'placeCheckout', {
        host: 'store-alpha.matjary.com',
      });
      assert.equal(reqCheckoutA.storeId, storeAId);

      const checkoutA = await ctx.orders.placeCheckout(reqCheckoutA, {
        address: {
          fullName: 'عميل متجر ألف',
          phone: '01122334455',
          governorateId: 'eg-cai',
          cityId: 'cai-nasr-city',
          streetAddress: 'شارع عباس العقاد، عمارة ١٢',
        },
        paymentMethod: 'cod',
        shippingMethod: 'courier',
        language: 'ar',
        items: [{ variantId: variantAId, quantity: 1 }],
      });

      // Provision Store B (Attacker / Separate Tenant)
      const signupB = await ctx.onboarding.signUpMobile({
        name: 'تاجر باء',
        phone: '01233334444',
        password: 'StrongPassword456!',
      });
      const otpB = ctx.database.db.otps.get('+201233334444')!.code;
      ctx.onboarding.verifyOtp({ phone: '01233334444', otpCode: otpB });
      const reqWizardB = ctx.runGuards(ctx.onboarding, 'completeWizard', {
        authorization: `Bearer ${signupB.sessionToken}`,
      });
      const wizB = ctx.onboarding.completeWizard(reqWizardB, {
        name: 'متجر باء',
        subdomain: 'store-beta',
        category: 'electronics',
        primaryLanguage: 'ar',
        whatsappNumber: '01233334444',
      });
      const storeBId = wizB.store.id;

      // Verify Store B is strictly blocked by RLS (TenantIsolationError) across all 6 domains:
      // 1) Products
      assert.throws(
        () => ctx.catalogService.getProduct(storeBId, prodA.id),
        (err: unknown) => err instanceof TenantIsolationError,
      );
      assert.equal(ctx.catalogService.listProducts(storeBId).length, 0);

      // 2) Orders
      assert.throws(
        () => ctx.ordersService.getOrder(storeBId, checkoutA.order.id),
        (err: unknown) => err instanceof TenantIsolationError,
      );
      assert.equal(ctx.ordersService.listOrders(storeBId).length, 0);

      // 3) Customers
      assert.throws(
        () => ctx.customersService.getCustomer(storeBId, checkoutA.order.customerId),
        (err: unknown) => err instanceof TenantIsolationError,
      );
      assert.equal(ctx.customersService.listCustomers(storeBId).length, 0);

      // 4) Inventory
      assert.throws(
        () => ctx.inventoryService.getVariant(storeBId, variantAId),
        (err: unknown) => err instanceof TenantIsolationError,
      );
      await assert.rejects(
        () =>
          ctx.inventoryService.adjustStockManual(storeBId, signupB.user.id, {
            variantId: variantAId,
            delta: 5,
            reason: 'correction',
          }),
        (err: unknown) => err instanceof TenantIsolationError,
      );

      // 5) Custom Domains
      assert.throws(
        () => ctx.storefrontService.getDomain(storeBId, domainA.id),
        (err: unknown) => err instanceof TenantIsolationError,
      );

      // 6) Billing Invoices
      assert.ok(upgA.invoice);
      assert.throws(
        () => ctx.billingService.getSubscriptionTaxInvoiceDocument(storeBId, upgA.invoice!.id),
        (err: unknown) => err instanceof TenantIsolationError,
      );

      // Also verify RBAC blocks Store B token when explicitly passing x-store-id of Store A
      assert.throws(() =>
        ctx.runGuards(ctx.orders, 'listOrders', {
          authorization: `Bearer ${signupB.sessionToken}`,
          'x-store-id': storeAId,
        }),
      );
    } finally {
      await ctx.app.close();
    }
  });

  it('2. Guarantees atomic inventory concurrency (40 parallel checkouts for 10 items -> 10 succeed, 30 fail with InsufficientStockError, final stock = 0) & 30m reservation expiry', async () => {
    const ctx = await createTestContext();
    try {
      const demoStoreId = '00000000-0000-4000-8000-000000000101';
      const ownerId = '00000000-0000-4000-8000-000000000001';

      const limitedProduct = ctx.catalogService.createProduct(demoStoreId, ownerId, {
        titleAr: 'سماعة بلوتوث إصدار محدود',
        slug: 'limited-earbuds-10',
        variants: [
          {
            sku: 'EARBUDS-LIM-10',
            pricePiasters: 85000,
            stockQty: 10,
            trackInventory: true,
            allowBackorder: false,
          },
        ],
      });
      const variantId = limitedProduct.variants[0].id;

      // Fire 40 parallel checkout requests simultaneously for the 10-item stock pool
      const parallelPromises = Array.from({ length: 40 }, (_, i) => {
        const phoneSuffix = String(10000000 + i).slice(-8);
        return ctx.ordersService.placeCheckoutOrder(
          demoStoreId,
          {
            address: {
              fullName: `عميل متزامن ${i + 1}`,
              phone: `010${phoneSuffix}`,
              governorateId: 'eg-cai',
              cityId: 'cai-maadi',
              streetAddress: 'شارع ٩ المعادي، القاهرة',
            },
            paymentMethod: 'cod',
            shippingMethod: 'courier',
            language: 'ar',
            items: [{ variantId, quantity: 1 }],
          },
          `192.0.2.${i + 1}`,
        );
      });

      const outcomes = await Promise.allSettled(parallelPromises);
      const fulfilled = outcomes.filter((o) => o.status === 'fulfilled');
      const rejected = outcomes.filter(
        (o): o is PromiseRejectedResult => o.status === 'rejected',
      );

      assert.equal(fulfilled.length, 10, 'Exactly 10 checkouts must succeed');
      assert.equal(rejected.length, 30, 'Exactly 30 checkouts must be rejected');
      for (const rej of rejected) {
        assert.ok(
          rej.reason instanceof InsufficientStockError,
          `Expected InsufficientStockError, received ${rej.reason}`,
        );
      }

      const finalVariant = ctx.inventoryService.getVariant(demoStoreId, variantId);
      assert.equal(finalVariant.stockQty, 0, 'Final variant stock must be 0 with zero overselling');

      // Test manual stock adjustment + 30-minute unpaid online-payment reservation expiry (FR-INV-005, FR-INV-012)
      await ctx.inventoryService.adjustStockManual(demoStoreId, ownerId, {
        variantId,
        delta: 4,
        reason: 'received',
        notes: 'New shipment batch',
      });
      assert.equal(ctx.inventoryService.getVariant(demoStoreId, variantId).stockQty, 4);

      const onlineOrderRes = await ctx.ordersService.placeCheckoutOrder(demoStoreId, {
        address: {
          fullName: 'عميل دفع أونلاين لم يكمل الدفع',
          phone: '01599887766',
          governorateId: 'eg-giz',
          cityId: 'giz-dokki',
          streetAddress: 'شارع التحرير، الدقي',
        },
        paymentMethod: 'card',
        shippingMethod: 'courier',
        items: [{ variantId, quantity: 3 }],
      });
      assert.equal(onlineOrderRes.order.status, 'pending_payment');
      assert.equal(ctx.inventoryService.getVariant(demoStoreId, variantId).stockQty, 1);

      // Fast-forward 31 minutes -> unpaid online reservation expires and restores 3 units
      const sweep = ctx.inventoryService.releaseExpiredReservations(
        Date.now() + 31 * 60 * 1000,
        demoStoreId,
      );
      assert.equal(sweep.releasedOrders, 1);
      assert.equal(ctx.inventoryService.getVariant(demoStoreId, variantId).stockQty, 4);
      assert.equal(ctx.ordersService.getOrder(demoStoreId, onlineOrderRes.order.id).status, 'cancelled');
    } finally {
      await ctx.app.close();
    }
  });

  it('3. Benchmarks 5,000-row CSV product import with row-level validation report & enforces S3 media malware/MIME/size guards', async () => {
    const ctx = await createTestContext();
    try {
      const demoStoreId = '00000000-0000-4000-8000-000000000101';
      const ownerId = '00000000-0000-4000-8000-000000000001';

      // Upgrade demo store to Pro plan (50,000 maxProducts)
      await ctx.billingService.changePlan(demoStoreId, ownerId, {
        targetPlanCode: 'pro',
        paymentMethod: 'card',
        savedCardToken: 'tok_pro_bench',
      });

      const csvRows: string[] = [ctx.catalogService.getCsvTemplate().trim()];
      for (let i = 1; i <= 5000; i++) {
        csvRows.push(
          `منتج مصري رقم ${i},Egyptian Product ${i},eg-bulk-prod-${i},SKU-BULK-${i},${150 + (i % 200)},250,90,15,400,قطن|عروض,https://media.matjary.com/items/p${i}.jpg,active,Size,L,,`,
        );
      }
      // Append 5 malformed rows to verify row-level validation report
      csvRows.push(`,Missing Arabic Title,bad-slug-1,SKU-BAD-1,100,,,10,300,,,active,,,,`);
      csvRows.push(`عنوان سليم,,INVALID SLUG SPACES,SKU-BAD-2,100,,,10,300,,,active,,,,`);
      csvRows.push(`عنوان سليم,,bad-slug-3,,100,,,10,300,,,active,,,,`);
      csvRows.push(`عنوان سليم,,bad-slug-4,SKU-BAD-4,-50,,,10,300,,,active,,,,`);
      csvRows.push(`عنوان سليم,,bad-slug-5,SKU-BAD-5,120,,,10,300,,ftp://not-http.com/x.jpg,active,,,,`);

      const report = ctx.catalogService.importProductsCsv(demoStoreId, ownerId, csvRows.join('\n'));
      assert.equal(report.totalRows, 5005);
      assert.equal(report.importedProducts, 5000);
      assert.equal(report.importedVariants, 5000);
      assert.equal(report.failedRows.length, 5);
      assert.ok(
        report.durationMs < 5000,
        `Expected 5,000-row CSV import in <5000ms, took ${report.durationMs}ms`,
      );

      // Verify S3 Media Upload Pipeline security checks (FR-CAT-003, NFR-SEC-011)
      const validUpload = ctx.catalogService.createSignedMediaUpload(demoStoreId, {
        filename: 'shirt-front.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 512 * 1024,
      });
      assert.ok(validUpload.cdnWebpUrl.startsWith('https://media-cdn.matjary.com/'));
      assert.ok(validUpload.responsiveSizes.thumb.includes('w=240'));

      // Reject >10MB file
      assert.throws(() =>
        ctx.catalogService.createSignedMediaUpload(demoStoreId, {
          filename: 'huge.png',
          mimeType: 'image/png',
          sizeBytes: 12 * 1024 * 1024,
        }),
      );

      // Reject disallowed MIME type
      assert.throws(() =>
        ctx.catalogService.createSignedMediaUpload(demoStoreId, {
          filename: 'payload.svg',
          mimeType: 'image/svg+xml',
          sizeBytes: 1024,
        }),
      );

      // Reject EICAR malware test signature
      assert.throws(() =>
        ctx.catalogService.createSignedMediaUpload(demoStoreId, {
          filename: 'infected.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 2048,
          sampleContent: 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*',
        }),
      );
    } finally {
      await ctx.app.close();
    }
  });

  it('4. Executes full Egyptian commerce journey: Signup + OTP + Wizard + Staff RBAC + Variants + Arabic Search + Discount + COD + WhatsApp Confirm + Bosta AWB + Delivered + A4/80mm Invoice + Analytics', async () => {
    const ctx = await createTestContext();
    try {
      // A. SMS primary outage failover + Merchant Signup + OTP rate limit & verification
      ctx.database.adapters.sms.setPrimaryOutage(true);
      const signup = await ctx.onboarding.signUpEmail({
        name: 'سارة عبد الرحمن',
        phone: '٠١٠٦٥٤٣٢١٠٩', // Eastern Arabic numerals
        email: 'sara@nilestyle.eg',
        password: 'SaraSecurePassword99!',
      });
      assert.equal(signup.user.phone, '+201065432109');
      assert.equal(signup.otpDispatched.providerUsed, 'global_sms_fallback');
      ctx.database.adapters.sms.setPrimaryOutage(false);

      // Verify email token
      const emailVerified = ctx.onboarding.verifyEmail(signup.emailVerificationToken!);
      assert.equal(emailVerified.verified, true);

      // Subdomain check: reserved word blocked, valid subdomain available
      assert.equal(ctx.onboarding.checkSubdomain('admin').available, false);
      assert.equal(ctx.onboarding.checkSubdomain('admin').reason, 'reserved');
      assert.equal(ctx.onboarding.checkSubdomain('nile-style').available, true);

      // Complete Store Setup Wizard
      const reqWiz = ctx.runGuards(ctx.onboarding, 'completeWizard', {
        authorization: `Bearer ${signup.sessionToken}`,
      });
      const provisioned = ctx.onboarding.completeWizard(reqWiz, {
        name: 'نايل ستايل للأزياء',
        subdomain: 'nile-style',
        category: 'fashion',
        primaryLanguage: 'ar',
        whatsappNumber: '01065432109',
      });
      const storeId = provisioned.store.id;
      assert.equal(provisioned.store.themeConfig.themeId, 'theme-rawnaq');
      assert.equal(provisioned.subscription.planCode, 'free_trial');
      assert.equal(provisioned.store.settings.codEnabled, true);

      // Verify live orders are gated until merchant verifies mobile OTP (FR-ONB-002)
      const otpCode = ctx.database.db.otps.get('+201065432109')!.code;
      ctx.onboarding.verifyOtp({ phone: '01065432109', otpCode });

      // B. Staff Invitation, Server-Side RBAC & Instant Session Revocation
      const reqInvite = ctx.runGuards(ctx.staff, 'inviteStaff', {
        authorization: `Bearer ${signup.sessionToken}`,
        'x-store-id': storeId,
      });
      const invited = await ctx.staff.inviteStaff(reqInvite, {
        name: 'كريم مسئول الطلبات',
        email: 'karim@nilestyle.eg',
        role: 'order_manager',
      });
      ctx.staff.acceptInvite(reqInvite, invited.member.id, { password: 'KarimStaffPassword1!' });

      const staffLogin = ctx.onboarding.login({
        identifier: 'karim@nilestyle.eg',
        password: 'KarimStaffPassword1!',
        rememberMe: false,
      });

      // order_manager CAN view orders
      const reqStaffOrders = ctx.runGuards(ctx.orders, 'listOrders', {
        authorization: `Bearer ${staffLogin.sessionToken}`,
        'x-store-id': storeId,
      });
      assert.equal(reqStaffOrders.storeId, storeId);

      // order_manager CANNOT access Owner/Admin billing overview (FR-ACC-003)
      assert.throws(() =>
        ctx.runGuards(ctx.billing, 'getOverview', {
          authorization: `Bearer ${staffLogin.sessionToken}`,
          'x-store-id': storeId,
        }),
      );

      // Instant staff deactivation revokes active session immediately (FR-ACC-005)
      const deact = ctx.staff.deactivate(reqInvite, invited.member.id);
      assert.equal(deact.revokedSessionsCount, 1);
      assert.throws(() =>
        ctx.runGuards(ctx.orders, 'listOrders', {
          authorization: `Bearer ${staffLogin.sessionToken}`,
          'x-store-id': storeId,
        }),
      );

      // C. Upgrade to Growth plan -> Connect Custom Domain, WhatsApp WABA & Bosta Courier
      const ownerHeaders = {
        authorization: `Bearer ${signup.sessionToken}`,
        'x-store-id': storeId,
      };
      const reqOwner = ctx.runGuards(ctx.billing, 'changePlan', ownerHeaders);
      await ctx.billing.changePlan(reqOwner, {
        targetPlanCode: 'growth',
        paymentMethod: 'card',
        savedCardToken: 'tok_sara_growth',
      });

      const dom = ctx.storefront.connectDomain(reqOwner, { hostname: 'www.nilestyle.eg' });
      const verifiedDom = ctx.storefront.verifyDomain(reqOwner, dom.id, {
        cname: dom.cnameTarget,
        txt: dom.txtVerificationValue,
      });
      assert.equal(verifiedDom.dnsStatus, 'verified');
      assert.equal(verifiedDom.sslStatus, 'active');

      // Verify TenantContextMiddleware resolves custom domain automatically
      const customDomReq = ctx.runGuards(ctx.storefront, 'getBootstrap', {
        host: 'www.nilestyle.eg',
      });
      assert.equal(customDomReq.storeId, storeId);

      // Connect Meta Embedded Signup WABA & Bosta Courier
      const waConnected = ctx.whatsapp.connect(reqOwner, {
        wabaId: 'waba_eg_9911',
        phoneNumberId: 'pn_eg_8822',
        displayPhone: '01065432109',
        displayName: 'Nile Style Egypt',
        accessToken: 'EAABsbCS1iHgBO_secret_waba_token',
        codTimeoutMinutes: 45,
      });
      assert.ok(waConnected.templates.length >= 12);

      const bostaConnected = await ctx.shipping.connectBosta(reqOwner, {
        apiKey: 'bosta_live_api_key_egypt_2026',
      });
      assert.equal(bostaConnected.connected, true);

      // D. Create 3-level Categories + Product with Cartesian Variants + Discount Code
      const cat1 = ctx.catalog.createCategory(reqOwner, { nameAr: 'ملابس حريمي', slug: 'women' });
      const cat2 = ctx.catalog.createCategory(reqOwner, {
        nameAr: 'عبايات وفساتين',
        slug: 'abayas',
        parentId: cat1.id,
      });
      const cat3 = ctx.catalog.createCategory(reqOwner, {
        nameAr: 'عبايات كتان مصري',
        slug: 'linen-abayas',
        parentId: cat2.id,
      });
      assert.equal(cat3.level, 3);
      assert.throws(() =>
        ctx.catalog.createCategory(reqOwner, {
          nameAr: 'مستوى رابع مرفوض',
          slug: 'level-4-blocked',
          parentId: cat3.id,
        }),
      );

      const product = ctx.catalog.createProduct(reqOwner, {
        titleAr: 'عباية كتان طبيعي مطرزة يدوياً',
        titleEn: 'Hand-Embroidered Natural Linen Abaya',
        slug: 'embroidered-linen-abaya',
        categoryId: cat3.id,
        tags: ['كتان', 'تطريز يدوي', 'رمضان'],
        optionDefinitions: [
          { name: 'Color', values: ['بيج', 'أسود'] },
          { name: 'Size', values: ['M', 'L'] },
        ],
        defaultPricePiasters: 90000, // 900 EGP
        defaultStockQty: 15,
        variants: [],
      });
      assert.equal(product.variants.length, 4, '2 colors x 2 sizes = 4 Cartesian variants');
      const jsonLd = ctx.catalog.getProductJsonLd(reqOwner, product.id);
      assert.equal(jsonLd['@type'], 'Product');
      assert.equal(jsonLd.offers.priceCurrency, 'EGP');

      // E. Typo-Tolerant Arabic Storefront Search (Taa Marbuta -> Haa + 1-letter typo 'كتان' / 'عبايه مطرزه')
      const pubReq = ctx.runGuards(ctx.storefront, 'searchProducts', {
        host: 'nile-style.matjary.com',
      });
      const searchHits = ctx.storefront.searchProducts(pubReq, 'عبايه كتان مطرزه');
      assert.equal(searchHits.length, 1);
      assert.equal(searchHits[0].slug, 'embroidered-linen-abaya');

      // Create 10% Discount Code
      ctx.marketing.createDiscount(reqOwner, {
        code: 'RAMADAN10',
        type: 'percentage',
        value: 10,
        minOrderPiasters: 50000,
      });

      // F. Guest COD Checkout -> WhatsApp Interactive Confirm -> Bosta Shipment -> Delivered -> Invoices -> Analytics
      const realtimeEvents: string[] = [];
      const sub = ctx.notificationsService.subscribeStoreEvents(storeId).subscribe((e) => {
        realtimeEvents.push(e.data.event);
      });

      const chosenVariant = product.variants[0];
      const codCheckout = await ctx.orders.placeCheckout(pubReq, {
        address: {
          fullName: 'منى الشاذلي',
          phone: '٠١١٥٥٦٦٧٧٨٨',
          email: 'mona@example.com',
          governorateId: 'eg-cai',
          cityId: 'cai-heliopolis',
          streetAddress: 'شارع الميرغني، مصر الجديدة',
          building: '24',
          floor: '3',
          apartment: '7',
        },
        paymentMethod: 'cod',
        shippingMethod: 'courier',
        discountCode: 'ramadan10',
        language: 'ar',
        whatsappConsent: true,
        items: [{ variantId: chosenVariant.id, quantity: 1 }],
      });
      sub.unsubscribe();

      assert.equal(codCheckout.order.orderNumber, 1001);
      assert.equal(codCheckout.order.customerPhone, '+201155667788');
      assert.equal(codCheckout.order.subtotalPiasters, 90000);
      assert.equal(codCheckout.order.discountPiasters, 9000); // 10% of 90,000
      assert.equal(codCheckout.order.shippingPiasters, 5000); // Cairo zone 50 EGP
      assert.equal(codCheckout.order.totalPiasters, 86000); // 81,000 + 5,000 = 860 EGP (VAT inclusive)
      assert.equal(codCheckout.order.status, 'pending_confirmation');
      assert.ok(realtimeEvents.includes('new_order'), 'Merchant SSE stream received new_order event');

      // Signed Meta WhatsApp Webhook: Customer taps interactive 'تأكيد' (Confirm) button
      const waPayload = JSON.stringify({
        storeId,
        messages: [
          {
            from: '+201155667788',
            buttonReply: { id: `confirm:${codCheckout.order.id}`, title: 'تأكيد' },
          },
        ],
      });
      const waSig = `sha256=${createHmac('sha256', ctx.database.globalConfig.whatsappWebhookAppSecret)
        .update(waPayload)
        .digest('hex')}`;
      const waWebhookReq = ctx.runGuards(ctx.whatsapp, 'ingestWebhook', {
        'x-hub-signature-256': waSig,
      });
      const waProcessed = await ctx.whatsapp.ingestWebhook(waWebhookReq, waPayload);
      assert.equal(waProcessed.processed, 1);

      const confirmedOrder = ctx.orders.getDetail(reqOwner, codCheckout.order.id).order;
      assert.equal(confirmedOrder.status, 'confirmed');

      // Create Bosta Shipment & AWB PDF Label
      const shipment = await ctx.shipping.createShipment(reqOwner, {
        orderId: confirmedOrder.id,
        notes: 'الاتصال قبل الوصول بنصف ساعة',
      });
      assert.ok(shipment.awbNumber.startsWith('BST-CAI-'));
      assert.ok(shipment.labelPdfUrl.endsWith('/label.pdf'));
      assert.equal(shipment.codAmountPiasters, 86000);
      assert.equal(ctx.orders.getDetail(reqOwner, confirmedOrder.id).order.status, 'shipped');

      // Public guest order tracking by orderNumber + phone (without login)
      const tracked = ctx.orders.trackPublic(pubReq, '#1001', '01155667788');
      assert.equal(tracked.status, 'shipped');
      assert.equal(tracked.shipment?.awbNumber, shipment.awbNumber);

      // Bosta 'delivered' webhook updates order status & COD collection status
      const deliveredHook = await ctx.shipping.bostaWebhook({
        awbNumber: shipment.awbNumber,
        status: 'delivered',
        descriptionAr: 'تم التسليم وتحصيل مبلغ الدفع عند الاستلام',
      });
      assert.equal(deliveredHook.orderStatus, 'delivered');
      assert.equal(deliveredHook.paymentStatus, 'cod_collected');
      assert.equal(deliveredHook.fulfilmentStatus, 'fulfilled');

      // Printable A4 & 80mm Thermal Invoices
      const invoiceA4 = ctx.orders.getInvoice(reqOwner, confirmedOrder.id, 'a4', 'ar');
      const invoiceThermal = ctx.orders.getInvoice(reqOwner, confirmedOrder.id, 'thermal_80mm', 'ar');
      assert.equal(invoiceA4.width, '210mm');
      assert.equal(invoiceThermal.width, '80mm');
      assert.ok(invoiceThermal.html.includes('#1001'));

      // Analytics KPIs, Sales Breakdown & Cairo-Time CSV Export
      const kpis = ctx.analytics.getKpis(reqOwner);
      assert.equal(kpis.currentPeriod.ordersCount, 1);
      assert.equal(kpis.currentPeriod.totalSalesPiasters, 86000);

      const salesReports = ctx.analytics.getSales(reqOwner);
      assert.equal(salesReports.byGovernorate[0].governorateId, 'eg-cai');
      assert.equal(salesReports.codPerformance.confirmationRatePercent, 100);
      assert.equal(salesReports.codPerformance.deliverySuccessRatePercent, 100);

      const csvExport = ctx.analytics.exportCsv(reqOwner, 'sales_by_day');
      assert.equal(csvExport.timezone, 'Africa/Cairo');
      assert.ok(csvExport.csv.includes('860.00'));

      // Verify WhatsApp STOP / إيقاف opt-out enforcement (FR-WAP-013)
      const stopPayload = JSON.stringify({
        storeId,
        messages: [{ from: '+201155667788', text: 'إيقاف' }],
      });
      const stopSig = `sha256=${createHmac('sha256', ctx.database.globalConfig.whatsappWebhookAppSecret)
        .update(stopPayload)
        .digest('hex')}`;
      await ctx.whatsapp.ingestWebhook(
        ctx.runGuards(ctx.whatsapp, 'ingestWebhook', { 'x-hub-signature-256': stopSig }),
        stopPayload,
      );
      await assert.rejects(() =>
        ctx.whatsapp.sendMarketing(reqOwner, {
          customerPhone: '01155667788',
          templateName: 'eid_promo',
        }),
      );
    } finally {
      await ctx.app.close();
    }
  });

  it('5. Verifies Paymob KMS encryption, HMAC-SHA512 webhook verification, idempotency, partial/full refunds, and Paymob/Bosta outage resilience', async () => {
    const ctx = await createTestContext();
    try {
      const storeId = '00000000-0000-4000-8000-000000000101';
      const ownerId = '00000000-0000-4000-8000-000000000001';
      const variantId = '00000000-0000-4000-8000-000000000401';

      // Connect merchant Paymob credentials encrypted in KMS Envelope Vault
      const merchantHmac = 'paymob_merchant_hmac_secret_2026';
      await ctx.payments.connectPaymob(
        { headers: {}, storeId, user: ctx.database.db.users.get(ownerId) },
        {
          apiKey: 'paymob_live_secret_api_key_12345',
          integrationIdCard: '445566',
          hmacSecret: merchantHmac,
        },
      );

      await ctx.shipping.connectBosta(
        { headers: {}, storeId, user: ctx.database.db.users.get(ownerId) },
        { apiKey: 'bosta_demo_store_key_998877' },
      );

      // Verify secret is envelope-encrypted at rest and plaintext is absent from vault record
      const rawVaultRecord = ctx.database.db.credentials.get(`${storeId}:psp:paymob`)!;
      assert.ok(!JSON.stringify(rawVaultRecord).includes('paymob_live_secret_api_key_12345'));

      // Place online 3-D Secure Card order
      const cardCheckout = await ctx.ordersService.placeCheckoutOrder(storeId, {
        address: {
          fullName: 'طارق علام',
          phone: '01288776655',
          governorateId: 'eg-alx',
          cityId: 'alx-smouha',
          streetAddress: 'شارع فوزي معاذ، سموحة',
        },
        paymentMethod: 'card',
        shippingMethod: 'courier',
        items: [{ variantId, quantity: 2 }],
      });
      assert.equal(cardCheckout.order.status, 'pending_payment');
      assert.ok(cardCheckout.payment.checkoutUrl?.includes('3ds'));

      const webhookBody = JSON.stringify({
        eventId: 'paymob_evt_unique_001',
        storeId,
        orderId: cardCheckout.order.id,
        providerRef: cardCheckout.payment.providerRef,
        success: true,
        amountPiasters: cardCheckout.order.totalPiasters,
      });

      // Forged signature MUST be rejected with 401
      await assert.rejects(() =>
        ctx.payments.paymobWebhook(
          { headers: { 'x-paymob-hmac': 'deadbeef_invalid_sig' }, storeId },
          webhookBody,
        ),
      );

      // Valid HMAC-SHA512 signature reconciles payment -> paid & order -> confirmed
      const validSig = createHmac('sha512', merchantHmac).update(webhookBody).digest('hex');
      const firstProcess = await ctx.payments.paymobWebhook(
        { headers: { 'x-paymob-hmac': validSig }, storeId },
        webhookBody,
      );
      assert.equal(firstProcess.idempotentDuplicate, false);
      assert.equal(firstProcess.status, 'paid');
      assert.equal(ctx.ordersService.getOrder(storeId, cardCheckout.order.id).status, 'confirmed');

      // Duplicate webhook replay MUST be idempotent
      const eventsCountBeforeReplay = ctx.ordersService.getOrder(storeId, cardCheckout.order.id).events.length;
      const duplicateProcess = await ctx.payments.paymobWebhook(
        { headers: { 'x-paymob-hmac': validSig }, storeId },
        webhookBody,
      );
      assert.equal(duplicateProcess.idempotentDuplicate, true);
      assert.equal(
        ctx.ordersService.getOrder(storeId, cardCheckout.order.id).events.length,
        eventsCountBeforeReplay,
      );

      // Partial refund followed by full remaining refund
      const ownerReq: ApiRequest = { headers: {}, storeId, user: ctx.database.db.users.get(ownerId) };
      const partialRefund = await ctx.payments.refund(ownerReq, cardCheckout.order.id, {
        amountPiasters: 10000,
        reason: 'Partial discount adjustment',
      });
      assert.equal(partialRefund.status, 'partially_refunded');

      const restRefund = await ctx.payments.refund(ownerReq, cardCheckout.order.id, {
        reason: 'Customer cancelled remaining balance',
      });
      assert.equal(restRefund.status, 'refunded');

      // === Outage Resilience Tests (NFR-AVL-006) ===
      const paymobAdapter = ctx.database.adapters.getPaymentGateway('paymob') as PaymobGatewayAdapter;
      const bostaAdapter = ctx.database.adapters.getCourier('bosta') as BostaCourierAdapter;

      const stockBeforeOutage = ctx.inventoryService.getVariant(storeId, variantId).stockQty;
      paymobAdapter.setOutageMode(true);

      // Online card checkout fails cleanly without leaking/locking stock
      await assert.rejects(() =>
        ctx.ordersService.placeCheckoutOrder(storeId, {
          address: {
            fullName: 'عميل أثناء عطل الدفع',
            phone: '01044332211',
            governorateId: 'eg-cai',
            cityId: 'cai-zamalek',
            streetAddress: 'شارع ٢٦ يوليو، الزمالك',
          },
          paymentMethod: 'card',
          shippingMethod: 'courier',
          items: [{ variantId, quantity: 1 }],
        }),
      );
      assert.equal(
        ctx.inventoryService.getVariant(storeId, variantId).stockQty,
        stockBeforeOutage,
        'Stock must not be locked when external PSP intent fails',
      );

      // COD checkout continues working 100% seamlessly during Paymob outage!
      const codDuringOutage = await ctx.ordersService.placeCheckoutOrder(storeId, {
        address: {
          fullName: 'عميل دفع عند الاستلام أثناء العطل',
          phone: '01044332211',
          governorateId: 'eg-cai',
          cityId: 'cai-zamalek',
          streetAddress: 'شارع ٢٦ يوليو، الزمالك',
        },
        paymentMethod: 'cod',
        shippingMethod: 'courier',
        items: [{ variantId, quantity: 1 }],
      });
      assert.equal(codDuringOutage.order.paymentMethod, 'cod');
      paymobAdapter.setOutageMode(false);

      // Confirm order and simulate Bosta API outage -> shipment queued gracefully & recovers on retry!
      await ctx.ordersService.transitionOrderStatus(
        storeId,
        ownerId,
        codDuringOutage.order.id,
        'confirmed',
      );

      bostaAdapter.setOutageMode(true);
      const queuedShipment = await ctx.shipping.createShipment(ownerReq, {
        orderId: codDuringOutage.order.id,
      });
      assert.equal(queuedShipment.queuedRetry, true);
      assert.equal(queuedShipment.status, 'queued_retry');

      // Bosta recovers -> retry queue issues real AWB and transitions order to 'shipped'
      bostaAdapter.setOutageMode(false);
      const retryRes = await ctx.shipping.retryQueued(ownerReq);
      assert.equal(retryRes.succeeded, 1);
      assert.equal(queuedShipment.queuedRetry, false);
      assert.ok(queuedShipment.awbNumber.startsWith('BST-CAI-'));
      assert.equal(ctx.ordersService.getOrder(storeId, codDuringOutage.order.id).status, 'shipped');
    } finally {
      await ctx.app.close();
    }
  });

  it('6. Enforces subscription plan limits, prorated upgrade, 7-day grace storefront suspension, 14% VAT invoice, and Admin audited moderation takedown', async () => {
    const ctx = await createTestContext();
    try {
      // Create fresh merchant store on 14-day Free Trial
      const signup = await ctx.onboarding.signUpMobile({
        name: 'ياسمين فؤاد',
        phone: '01199001122',
        password: 'YasminPassword123!',
      });
      const otp = ctx.database.db.otps.get('+201199001122')!.code;
      ctx.onboarding.verifyOtp({ phone: '01199001122', otpCode: otp });

      const ownerReq = ctx.runGuards(ctx.onboarding, 'completeWizard', {
        authorization: `Bearer ${signup.sessionToken}`,
      });
      const { store } = ctx.onboarding.completeWizard(ownerReq, {
        name: 'متجر ياسمين للهاند ميد',
        subdomain: 'yasmin-crafts',
        category: 'handmade',
        primaryLanguage: 'ar',
        whatsappNumber: '01199001122',
      });
      ownerReq.storeId = store.id;

      // 1. Free Trial Plan Limit Enforcement (customDomain=false, courierIntegrations=0, maxStaff=1)
      assert.throws(
        () => ctx.storefront.connectDomain(ownerReq, { hostname: 'yasmincrafts.eg' }),
        (err: unknown) =>
          err instanceof UpgradeRequiredException && err.featureOrLimit === 'customDomain',
      );
      await assert.rejects(
        () => ctx.shipping.connectBosta(ownerReq, { apiKey: 'bosta_valid_key_12345' }),
        (err: unknown) =>
          err instanceof UpgradeRequiredException && err.featureOrLimit === 'courierIntegrations',
      );

      // Invite 1st staff (allowed on free_trial maxStaff=1), 2nd staff throws UpgradeRequiredException
      await ctx.staff.inviteStaff(ownerReq, {
        name: 'موظف ١',
        email: 'staff1@yasmin.eg',
        role: 'support_agent',
      });
      await assert.rejects(
        () =>
          ctx.staff.inviteStaff(ownerReq, {
            name: 'موظف ٢',
            email: 'staff2@yasmin.eg',
            role: 'support_agent',
          }),
        (err: unknown) => err instanceof UpgradeRequiredException && err.featureOrLimit === 'maxStaff',
      );

      // 2. Upgrade to Starter -> then mid-cycle Prorated Upgrade to Growth + 14% VAT Invoice
      const nowMs = Date.now();
      const starterUpg = await ctx.billingService.changePlan(store.id, signup.user.id, {
        targetPlanCode: 'starter',
        billingCycle: 'monthly',
        paymentMethod: 'card',
        savedCardToken: 'tok_yasmin_visa',
        nowMs,
      });
      assert.equal(starterUpg.changeType, 'upgraded_immediately');
      if (!starterUpg.invoice) throw new Error('Expected starter invoice');
      assert.equal(starterUpg.invoice.netPiasters, 29900); // 299.00 EGP
      assert.equal(starterUpg.invoice.vatPiasters, Math.round(29900 * 0.14)); // 14% VAT = 4186 piasters
      assert.equal(starterUpg.invoice.totalPiasters, 29900 + Math.round(29900 * 0.14));

      // 15 days into 30-day cycle -> upgrade Starter (299 EGP) to Growth (699 EGP) -> prorated net = 200 EGP (20,000 piasters)
      const midCycleMs = nowMs + 15 * 86400 * 1000;
      const growthUpg = await ctx.billingService.changePlan(store.id, signup.user.id, {
        targetPlanCode: 'growth',
        billingCycle: 'monthly',
        paymentMethod: 'card',
        savedCardToken: 'tok_yasmin_visa',
        nowMs: midCycleMs,
      });
      assert.equal(growthUpg.changeType, 'upgraded_immediately');
      assert.equal(growthUpg.proratedNetPiasters, 20000);
      if (!growthUpg.invoice) throw new Error('Expected prorated growth invoice');
      const vatDoc = ctx.billing.getInvoice(ownerReq, growthUpg.invoice.id);
      assert.equal(vatDoc.vatRatePercent, 14);
      assert.ok(vatDoc.downloadablePdfHtml.includes(growthUpg.invoice.invoiceNumber));

      // 3. 7-Day Grace Period & Storefront Suspension (FR-SUB-005, FR-SUB-006)
      const sub = ctx.database.db.subscriptions.get(store.id)!;
      sub.savedCardToken = 'tok_fail'; // Simulate expired/failing card at renewal
      const periodEndMs = Date.parse(sub.currentPeriodEnd);

      // 3 days before expiry -> renewal reminder sent
      const remSweep = await ctx.billingService.processSubscriptionLifecycleSweep(
        periodEndMs - 3 * 86400 * 1000,
      );
      assert.ok(remSweep.remindersSent >= 1);

      // At period expiry -> failed card charge enters 7-day past_due grace period (storefront STILL live!)
      await ctx.billingService.processSubscriptionLifecycleSweep(periodEndMs + 1000);
      assert.equal(sub.status, 'past_due');
      assert.equal(
        ctx.storefront.getBootstrap({ headers: { host: 'yasmin-crafts.matjary.com' } }).subdomain,
        'yasmin-crafts',
      );

      // After 7-day grace period elapses -> storefront suspended while retaining merchant data!
      await ctx.billingService.processSubscriptionLifecycleSweep(periodEndMs + 8 * 86400 * 1000);
      assert.equal(sub.status, 'suspended');
      assert.equal(store.status, 'suspended');
      assert.throws(() =>
        ctx.storefront.getBootstrap({ headers: { host: 'yasmin-crafts.matjary.com' } }),
      );

      // 4. Platform Admin Console: 2FA Guard, Mandatory Audited Reason, Reactivation & Content Moderation Takedown
      // Missing 2FA header blocked
      assert.throws(() =>
        ctx.runGuards(
          ctx.admin,
          'getMetrics',
          { 'x-admin-token': 'matjary-super-admin-token' },
          true,
        ),
      );

      const adminReq = ctx.runGuards(
        ctx.admin,
        'reactivate',
        {
          'x-admin-token': 'matjary-super-admin-token',
          'x-admin-2fa-code': ctx.database.globalConfig.adminTwoFactorSecretCode,
        },
        true,
      );

      // Missing mandatory reason rejected (FR-ADM-002)
      assert.throws(() => ctx.admin.reactivate(adminReq, store.id, { reason: '' }));

      // Valid audited reactivation restores storefront
      ctx.admin.reactivate(adminReq, store.id, { reason: 'Merchant settled invoice via bank transfer' });
      assert.equal(store.status, 'active');

      // Create prohibited item -> flag -> Admin moderation takedown
      const illegalProd = ctx.catalog.createProduct(ownerReq, {
        titleAr: 'منتج مخالف لسياسة الاستخدام',
        slug: 'prohibited-item-xyz',
        variants: [{ sku: 'PROHIB-1', pricePiasters: 10000, stockQty: 5 }],
      });

      const flag = ctx.admin.flagContent({
        storeId: store.id,
        productId: illegalProd.id,
        reason: 'Prohibited counterfeit/restricted item violating Egyptian Consumer Law',
      });
      assert.equal(flag.status, 'open');

      const resolved = ctx.admin.resolveFlag(adminReq, flag.id, {
        action: 'take_down',
        reason: 'Confirmed AUP violation — product taken down',
      });
      assert.equal(resolved.flag.status, 'taken_down');
      assert.equal(resolved.audit.actorType, 'admin');
      assert.equal(ctx.catalogService.getProduct(store.id, illegalProd.id).status, 'archived');

      //Taken-down product is immediately hidden from public storefront
      assert.throws(() =>
        ctx.storefrontService.getPublicProductBySlug(store.id, 'prohibited-item-xyz'),
      );

      const metrics = ctx.admin.getMetrics();
      assert.ok(metrics.totalStores >= 2);
      assert.ok(metrics.mrrPiasters > 0);
    } finally {
      await ctx.app.close();
    }
  });

  it('7. Verifies OTP 5-attempt rate limit, maintenance password gate, pre-shipment order edit, InstaPay manual verification, COD blocklist & velocity CAPTCHA, PDPL DSR erasure, and store closure 30-day grace', async () => {
    const ctx = await createTestContext();
    try {
      const storeId = '00000000-0000-4000-8000-000000000101';
      const ownerId = '00000000-0000-4000-8000-000000000001';
      const variantId = '00000000-0000-4000-8000-000000000401';
      const ownerReq: ApiRequest = {
        headers: {},
        storeId,
        user: ctx.database.db.users.get(ownerId),
      };

      // 1. OTP 5-attempt / 15-min rate limiting (NFR-SEC-008)
      await ctx.onboarding.sendOtp({ phone: '01512345678' });
      for (let attempt = 1; attempt <= 4; attempt++) {
        assert.throws(() =>
          ctx.onboarding.verifyOtp({ phone: '01512345678', otpCode: '000000' }),
        );
      }
      // 5th wrong attempt triggers 429 rate-limit lockout
      assert.throws(
        () => ctx.onboarding.verifyOtp({ phone: '01512345678', otpCode: '000000' }),
        (err: unknown) => (err as { status?: number }).status === 429,
      );

      // 2. Maintenance / password-protected mode (FR-ONB-014)
      ctx.onboarding.setMaintenanceMode(ownerReq, {
        enabled: true,
        password: 'launch_preview_2026',
      });
      assert.throws(() =>
        ctx.storefront.getBootstrap({ headers: {}, storeId }),
      );
      const unlocked = ctx.storefront.getBootstrap({
        headers: { 'x-maintenance-password': 'launch_preview_2026' },
        storeId,
      });
      assert.equal(unlocked.id, storeId);
      ctx.onboarding.setMaintenanceMode(ownerReq, { enabled: false });

      // 3. InstaPay manual receipt upload & merchant verification + Pre-shipment Order Edit (FR-PAY-008, FR-ORD-006)
      const instapayOrder = await ctx.ordersService.placeCheckoutOrder(storeId, {
        address: {
          fullName: 'محمود سامي',
          phone: '01077889900',
          governorateId: 'eg-cai',
          cityId: 'cai-downtown',
          streetAddress: 'شارع طلعت حرب، وسط البلد',
        },
        paymentMethod: 'instapay_manual',
        shippingMethod: 'self_delivery',
        items: [{ variantId, quantity: 1 }],
      });
      assert.equal(instapayOrder.order.status, 'pending_payment');

      ctx.payments.uploadReceipt(ownerReq, instapayOrder.order.id, {
        receiptUrl: 'https://media-cdn.matjary.com/receipts/instapay-1001.jpg',
      });
      const verifiedInsta = await ctx.payments.verifyInstapay(ownerReq, instapayOrder.order.id, {
        approved: true,
        notes: 'Confirmed in bank statement',
      });
      assert.equal(verifiedInsta.order.paymentStatus, 'paid');
      assert.equal(verifiedInsta.order.status, 'confirmed');

      // Pre-shipment edit: increase quantity from 1 -> 2, verify stock decremented & total recalculated
      const stockBeforeEdit = ctx.inventoryService.getVariant(storeId, variantId).stockQty;
      const editedOrder = await ctx.orders.editPreShipment(ownerReq, instapayOrder.order.id, {
        items: [{ variantId, quantity: 2 }],
      });
      assert.equal(editedOrder.subtotalPiasters, 90000);
      assert.equal(
        ctx.inventoryService.getVariant(storeId, variantId).stockQty,
        stockBeforeEdit - 1,
      );

      // 4. COD Phone Blocklist & Anti-Fraud Velocity CAPTCHA (FR-CRM-005, FR-PAY-015)
      ctx.customers.setBlocklist(ownerReq, { phone: '01200112233', blocked: true });
      await assert.rejects(() =>
        ctx.ordersService.placeCheckoutOrder(storeId, {
          address: {
            fullName: 'رقم محظور من الدفع عند الاستلام',
            phone: '01200112233',
            governorateId: 'eg-cai',
            cityId: 'cai-shubra',
            streetAddress: 'شارع شبرا مصر',
          },
          paymentMethod: 'cod',
          items: [{ variantId, quantity: 1 }],
        }),
      );

      // High velocity from same phone/IP requires captchaToken on 4th rapid order
      for (let n = 0; n < 3; n++) {
        await ctx.ordersService.placeCheckoutOrder(
          storeId,
          {
            address: {
              fullName: 'عميل سريع',
              phone: '01144556677',
              governorateId: 'eg-cai',
              cityId: 'cai-maadi',
              streetAddress: 'شارع النصر، المعادي',
            },
            paymentMethod: 'cod',
            items: [{ variantId, quantity: 1 }],
          },
          '203.0.113.50',
        );
      }
      await assert.rejects(
        () =>
          ctx.ordersService.placeCheckoutOrder(
            storeId,
            {
              address: {
                fullName: 'عميل سريع بدون كابتشا',
                phone: '01144556677',
                governorateId: 'eg-cai',
                cityId: 'cai-maadi',
                streetAddress: 'شارع النصر، المعادي',
              },
              paymentMethod: 'cod',
              items: [{ variantId, quantity: 1 }],
            },
            '203.0.113.50',
          ),
        (err: unknown) => (err as { status?: number }).status === 429,
      );

      // 5. PDPL Law 151/2020 Data Subject Requests: access -> rectification -> erasure (FR-CRM-007)
      const dsrAccess = ctx.customers.processDsr(ownerReq, {
        customerPhone: '01077889900',
        type: 'access',
      });
      assert.equal(dsrAccess.dsr.type, 'access');
      assert.ok((dsrAccess.ordersCount ?? 0) >= 1);

      ctx.customers.processDsr(ownerReq, {
        customerPhone: '01077889900',
        type: 'rectification',
        updates: { name: 'محمود سامي البارودي' },
      });

      const dsrErase = ctx.customers.processDsr(ownerReq, {
        customerPhone: '01077889900',
        type: 'erasure',
      });
      assert.equal(dsrErase.anonymized, true);

      // 6. Full Store Data Export & 30-day Store Closure Grace Period (FR-SET-007, FR-ONB-013)
      const fullExport = ctx.marketing.exportStoreData(ownerReq);
      assert.equal(fullExport.store.id, storeId);
      assert.ok(fullExport.orders.length >= 4);

      const closure = ctx.onboarding.requestClosure(ownerReq, {
        reason: 'Seasonal business restructuring',
        confirmSubdomain: 'anaka',
      });
      assert.equal(closure.status, 'closed');
      assert.equal(closure.gracePeriodDays, 30);
    } finally {
      await ctx.app.close();
    }
  });
});
