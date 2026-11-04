import 'reflect-metadata';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { OnboardingService } from '../onboarding/onboarding.service.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { StorefrontService } from '../storefront/storefront.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { BillingService } from '../billing/billing.service.js';
import { DatabaseService } from '../core/database.service.js';

describe('Matjary End-to-End System Integration — Merchant Onboarding, Catalog, Checkout, Orders & SaaS Billing', () => {
  it('executes full merchant lifecycle: signup, store creation, catalog sync, customer order, status update & plan upgrade', async () => {
    const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
    const onboarding = app.get(OnboardingService);
    const catalog = app.get(CatalogService);
    const storefront = app.get(StorefrontService);
    const orders = app.get(OrdersService);
    const billing = app.get(BillingService);
    const database = app.get(DatabaseService);

    // 1. Merchant Sign-up
    const uniqueEmail = `merchant_${Date.now()}@test-anaka.eg`;
    const signupRes = await onboarding.signUpEmail({
      name: 'أحمد محمود التاجر',
      email: uniqueEmail,
      password: 'StrongPassword@2026',
      phone: '01099887766',
    });

    assert.ok(signupRes.sessionToken, 'Must issue a valid session token on signup');
    assert.ok(signupRes.user.id, 'User record must be created');

    // Verify phone for merchant owner to allow launching
    const user = database.db.users.get(signupRes.user.id);
    if (user) user.isPhoneVerified = true;

    // 2. 7-Step Onboarding Wizard Completion & Store Provisioning
    const storeSlug = `anaka-${Date.now().toString().slice(-5)}`;
    const wizardRes = await onboarding.completeStoreWizard(signupRes.user.id, {
      name: 'متجر الأناقة المصري',
      subdomain: storeSlug,
      category: 'fashion',
      primaryLanguage: 'ar',
      whatsappNumber: '01099887766',
    });

    assert.ok(wizardRes.store.id, 'Store must be provisioned automatically');
    const storeId = wizardRes.store.id;

    // Launch store
    const launchRes = await onboarding.launchStore(storeId, signupRes.user.id);
    assert.ok(launchRes.checklist.storeLaunched, 'Store launched checklist step must be true');

    // 3. Multi-Tenant Isolation Verification
    const storeData = database.getStoreOrThrow(storeId);
    assert.equal(storeData.subdomain, storeSlug, 'Store subdomain must match');
    assert.equal(storeData.whatsappNumber, '+201099887766', 'WhatsApp phone must match');

    // Verify initial subscription is Free Trial
    const subOverview = billing.getSubscriptionOverview(storeId);
    assert.equal(subOverview.subscription.planCode, 'free_trial', 'Default plan must be free_trial');
    assert.equal(subOverview.plan.limits.maxProducts, 25, 'Free trial must limit to 25 products');

    // 4. Merchant Adds a Product to Catalog
    const createdProduct = await catalog.createProduct(storeId, signupRes.user.id, {
      titleAr: 'قميص كتان مصري فاخر',
      titleEn: 'Luxury Egyptian Linen Shirt',
      descriptionAr: 'قميص صيفي مريح مصنوع من أجود أنواع الكتان الطبيعي',
      descriptionEn: 'Breathable summer shirt made from premium natural linen',
      slug: `luxury-linen-shirt-${Date.now().toString().slice(-4)}`,
      status: 'active',
      variants: [
        {
          sku: `LNN-WHT-L-${Date.now().toString().slice(-4)}`,
          pricePiasters: 45000, // 450.00 EGP
          stockQty: 20,
          weightGrams: 500,
          options: { Size: 'L', Color: 'White' },
          trackInventory: true,
          allowBackorder: false,
        },
      ],
    });

    assert.ok(createdProduct.id, 'Product must be created with ID');
    assert.equal(createdProduct.titleAr, 'قميص كتان مصري فاخر');

    // 5. Storefront Dynamic Loading Verification
    // A) Bootstrap
    const bootstrap = storefront.getPublicStoreBootstrap({ subdomain: storeSlug });
    assert.equal(bootstrap.name, 'متجر الأناقة المصري', 'Storefront bootstrap must return store name');
    assert.ok(bootstrap.whatsappChatUrl.includes('201099887766'), 'WhatsApp chat URL must include merchant phone');

    // B) Public Catalog Search
    const searchRes = storefront.searchPublicProducts(storeId, { q: 'كتان' });
    assert.equal(searchRes.length, 1, 'Product must appear in storefront search');
    assert.equal(searchRes[0].id, createdProduct.id, 'Product ID must match');
    const variantId = searchRes[0].variants[0].id;

    // 6. Customer Places Checkout Order from Storefront
    const checkoutRes = await orders.placeCheckoutOrder(storeId, {
      address: {
        fullName: 'سارة عبد الله العميلة',
        phone: '01012345678',
        governorateId: 'eg-cai',
        cityId: 'cai-nasr-city',
        streetAddress: 'شارع عباس العقاد، عمارة ٤',
      },
      paymentMethod: 'cod',
      shippingMethod: 'courier',
      language: 'ar',
      items: [
        {
          variantId,
          quantity: 2,
        },
      ],
    });

    assert.ok(checkoutRes.order, 'Checkout order must be placed successfully');
    const orderNumber = checkoutRes.order.orderNumber;
    assert.equal(checkoutRes.order.status, 'new', 'COD order starts as new');

    // Stock must be decremented by 2 (20 - 2 = 18)
    const updatedProd = await catalog.getProduct(storeId, createdProduct.id);
    assert.equal(updatedProd.variants[0].stockQty, 18, 'Stock must atomically decrement on checkout');

    // 7. Merchant Sees Order in Dashboard
    const merchantOrders = await orders.listOrders(storeId, {});
    const foundOrder = merchantOrders.find((o) => o.orderNumber === orderNumber);
    assert.ok(foundOrder, 'Customer order must appear in merchant orders list');
    assert.equal(foundOrder.items[0].quantity, 2);

    // 8. Merchant Updates Order Status to Confirmed & Shipped
    const confirmedOrder = await orders.transitionOrderStatus(
      storeId,
      signupRes.user.id,
      foundOrder.id,
      'confirmed',
      'تم تأكيد الطلب هاتفياً مع العميل',
    );
    assert.equal(confirmedOrder.status, 'confirmed', 'Order status must transition to confirmed');

    const shippedOrder = await orders.transitionOrderStatus(
      storeId,
      signupRes.user.id,
      foundOrder.id,
      'shipped',
      'تم تسليم الشحنة لمندوب شركة الشحن',
    );
    assert.equal(shippedOrder.status, 'shipped', 'Order status must transition to shipped');

    // Customer can track order publicly
    const tracking = await orders.trackOrderPublic(storeId, String(orderNumber), '01012345678');
    assert.equal(tracking.status, 'shipped', 'Customer public tracking must reflect shipped status');

    // 9. SaaS Subscription Plan Upgrade
    // Upgrade from free_trial to Starter
    const starterUpgrade = await billing.changePlan(storeId, signupRes.user.id, {
      targetPlanCode: 'starter',
      billingCycle: 'monthly',
      paymentMethod: 'card',
    });
    assert.equal(starterUpgrade.subscription.planCode, 'starter', 'Store plan must be upgraded to starter');
    const starterOverview = billing.getSubscriptionOverview(storeId);
    assert.equal(starterOverview.plan.limits.maxProducts, 100, 'Starter limit must be 100 products');

    // Upgrade from Starter to Pro
    const proUpgrade = await billing.changePlan(storeId, signupRes.user.id, {
      targetPlanCode: 'pro',
      billingCycle: 'annual',
      paymentMethod: 'card',
    });
    assert.equal(proUpgrade.subscription.planCode, 'pro', 'Store plan must be upgraded to pro');
    const proOverview = billing.getSubscriptionOverview(storeId);
    assert.equal(proOverview.plan.limits.maxProducts, 50000, 'Pro limit must be 50,000 products');
    assert.ok(proUpgrade.invoice, 'A 14% Egyptian VAT invoice must be generated');
    assert.equal(proUpgrade.invoice.planCode, 'pro');

    await app.close();
  });
});
