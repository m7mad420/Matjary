import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { calculateDiscountPiasters } from '@matjary/money';
import {
  DiscountCodeSchema,
  StoreTaxSettingsSchema,
  TrackingPixelsConfigSchema,
} from '@matjary/schemas';
import { normalizeEgyptianPhone } from '@matjary/eg-geo';
import type { DbAbandonedCheckout, DbAffiliate, DbAffiliateOrder, DbAutomaticDiscount, DbDiscountCode, DbEmailCampaign, DbNewsletterSubscriber, DbStore } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
import { validateWithZod } from '../core/types.js';

@Injectable()
export class MarketingService {
  constructor(private readonly database: DatabaseService) {}

  // ========================================================
  // 1. Discount Codes Engine (FR-MKT-001)
  // ========================================================

  createDiscountCode(storeId: string, actorId: string, rawInput: unknown): DbDiscountCode {
    this.database.getStoreOrThrow(storeId);
    const input = validateWithZod(DiscountCodeSchema, rawInput);

    if (input.type === 'percentage' && (input.value <= 0 || input.value > 100)) {
      throw new BadRequestException('Percentage discount value must be between 1 and 100');
    }

    const dup = this.database.db
      .filterByTenant(storeId, this.database.db.discountCodes.values())
      .find((d) => d.code === input.code);
    if (dup) {
      throw new ConflictException(`Discount code '${input.code}' already exists`);
    }

    const discount: DbDiscountCode = {
      id: randomUUID(),
      storeId,
      code: input.code,
      type: input.type,
      value: input.value,
      minOrderPiasters: input.minOrderPiasters,
      applicableProductIds: input.applicableProductIds,
      applicableCategoryIds: input.applicableCategoryIds,
      maxTotalUses: input.maxTotalUses,
      maxUsesPerCustomer: input.maxUsesPerCustomer,
      usedCount: 0,
      usedByCustomerPhones: {},
      startsAt: input.startsAt,
      expiresAt: input.expiresAt,
      active: input.active,
    };
    this.database.db.discountCodes.set(discount.id, discount);

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'marketing.discount_created',
      entity: 'discount_code',
      entityId: discount.id,
      after: { code: discount.code, type: discount.type, value: discount.value },
    });

    return discount;
  }

  listDiscountCodes(storeId: string): DbDiscountCode[] {
    return this.database.db.filterByTenant(storeId, this.database.db.discountCodes.values());
  }

  toggleDiscountCode(storeId: string, actorId: string, discountId: string, active: boolean): DbDiscountCode {
    const discount = this.database.db.assertTenant(
      storeId,
      this.database.db.discountCodes.get(discountId),
    );
    discount.active = active;
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'marketing.discount_toggled',
      entity: 'discount_code',
      entityId: discount.id,
      after: { active },
    });
    return discount;
  }

  validateAndCalculateDiscount(params: {
    storeId: string;
    code: string;
    customerPhone: string;
    subtotalPiasters: number;
    shippingPiasters: number;
    items: Array<{ productId: string; categoryId?: string; lineTotalPiasters: number }>;
    nowMs?: number;
  }): {
    discount: DbDiscountCode;
    itemDiscountPiasters: number;
    shippingDiscountPiasters: number;
  } {
    const cleanCode = params.code.trim().toUpperCase();
    const discount = this.database.db
      .filterByTenant(params.storeId, this.database.db.discountCodes.values())
      .find((d) => d.code === cleanCode);

    if (!discount || !discount.active) {
      throw new BadRequestException(`Discount code '${cleanCode}' is invalid or inactive`);
    }

    const nowMs = params.nowMs ?? Date.now();
    if (discount.startsAt && Date.parse(discount.startsAt) > nowMs) {
      throw new BadRequestException(`Discount code '${cleanCode}' is not active yet`);
    }
    if (discount.expiresAt && Date.parse(discount.expiresAt) < nowMs) {
      throw new BadRequestException(`Discount code '${cleanCode}' has expired`);
    }
    if (params.subtotalPiasters < discount.minOrderPiasters) {
      throw new BadRequestException(
        `Order subtotal does not meet minimum requirement for discount '${cleanCode}'`,
      );
    }
    if (discount.maxTotalUses !== undefined && discount.usedCount >= discount.maxTotalUses) {
      throw new BadRequestException(`Discount code '${cleanCode}' usage limit reached`);
    }

    const normPhone = normalizeEgyptianPhone(params.customerPhone) ?? params.customerPhone;
    const customerUses = discount.usedByCustomerPhones[normPhone] ?? 0;
    if (customerUses >= discount.maxUsesPerCustomer) {
      throw new BadRequestException(
        `You have already used discount code '${cleanCode}' the maximum allowed times`,
      );
    }

    let eligibleSubtotal = params.subtotalPiasters;
    const hasScoping =
      discount.applicableProductIds.length > 0 || discount.applicableCategoryIds.length > 0;
    if (hasScoping) {
      const prodSet = new Set(discount.applicableProductIds);
      const catSet = new Set(discount.applicableCategoryIds);
      eligibleSubtotal = params.items
        .filter((i) => prodSet.has(i.productId) || (i.categoryId && catSet.has(i.categoryId)))
        .reduce((acc, i) => acc + i.lineTotalPiasters, 0);
      if (eligibleSubtotal <= 0) {
        throw new BadRequestException(`Discount code '${cleanCode}' is not applicable to cart items`);
      }
    }

    const calc = calculateDiscountPiasters(
      eligibleSubtotal,
      params.shippingPiasters,
      discount.type,
      discount.value,
    );

    return {
      discount,
      itemDiscountPiasters: calc.itemDiscountPiasters,
      shippingDiscountPiasters: calc.shippingDiscountPiasters,
    };
  }

  recordDiscountRedemption(discount: DbDiscountCode, customerPhone: string): void {
    const normPhone = normalizeEgyptianPhone(customerPhone) ?? customerPhone;
    discount.usedCount += 1;
    discount.usedByCustomerPhones[normPhone] = (discount.usedByCustomerPhones[normPhone] ?? 0) + 1;
  }

  // ========================================================
  // 2. Tracking Pixels & Meta CAPI Queue (FR-MKT-004)
  // ========================================================

  updatePixelsConfig(storeId: string, actorId: string, rawInput: unknown) {
    const store = this.database.getStoreOrThrow(storeId);
    const input = validateWithZod(TrackingPixelsConfigSchema, rawInput);
    store.pixelsConfig = { ...store.pixelsConfig, ...input };
    store.updatedAt = new Date().toISOString();

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'marketing.pixels_updated',
      entity: 'store',
      entityId: storeId,
    });

    return {
      metaPixelId: store.pixelsConfig.metaPixelId,
      metaCapiConfigured: Boolean(store.pixelsConfig.metaCapiAccessToken),
      ga4MeasurementId: store.pixelsConfig.ga4MeasurementId,
      googleAdsId: store.pixelsConfig.googleAdsId,
      tiktokPixelId: store.pixelsConfig.tiktokPixelId,
      snapchatPixelId: store.pixelsConfig.snapchatPixelId,
    };
  }

  enqueueMetaCapiEvent(
    storeId: string,
    eventName: 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase',
    data: {
      eventId?: string;
      customerPhone?: string;
      customerEmail?: string;
      valuePiasters?: number;
      contentIds?: string[];
    },
  ) {
    const store = this.database.getStoreOrThrow(storeId);
    if (!store.pixelsConfig.metaPixelId || !store.pixelsConfig.metaCapiAccessToken) {
      return { queued: false, reason: 'meta_capi_not_configured' };
    }

    const sha256 = (v: string) => createHash('sha256').update(v.trim().toLowerCase()).digest('hex');

    const evt = this.database.enqueueOutbox(storeId, 'marketing.meta_capi.event', {
      pixelId: store.pixelsConfig.metaPixelId,
      eventName,
      eventId: data.eventId ?? randomUUID(),
      eventTime: Math.floor(Date.now() / 1000),
      userData: {
        ph: data.customerPhone ? sha256(data.customerPhone.replace(/\D/g, '')) : undefined,
        em: data.customerEmail ? sha256(data.customerEmail) : undefined,
      },
      customData: {
        currency: 'EGP',
        value: data.valuePiasters !== undefined ? data.valuePiasters / 100 : undefined,
        content_ids: data.contentIds,
      },
    });

    return { queued: true, outboxEventId: evt.id };
  }

  // ========================================================
  // 3. Store Settings, 14% VAT & Full Data Export (FR-SET-*)
  // ========================================================

  getStoreSettings(storeId: string) {
    const store = this.database.getStoreOrThrow(storeId);
    return {
      id: store.id,
      name: store.name,
      subdomain: store.subdomain,
      defaultLanguage: store.defaultLanguage,
      enabledLanguages: store.enabledLanguages,
      currency: store.currency,
      timezone: store.timezone,
      whatsappNumber: store.whatsappNumber,
      contactEmail: store.contactEmail,
      contactPhone: store.contactPhone,
      address: store.address,
      settings: structuredClone(store.settings),
      taxSettings: structuredClone(store.taxSettings),
    };
  }

  updateStoreSettings(
    storeId: string,
    actorId: string,
    patch: {
      name?: string;
      defaultLanguage?: 'ar' | 'en';
      enabledLanguages?: Array<'ar' | 'en'>;
      whatsappNumber?: string;
      contactEmail?: string;
      contactPhone?: string;
      address?: string;
      settings?: Partial<DbStore['settings']>;
    },
  ) {
    const store = this.database.getStoreOrThrow(storeId);
    const before = { settings: structuredClone(store.settings) };

    if (patch.name) store.name = patch.name.trim();
    if (patch.defaultLanguage) store.defaultLanguage = patch.defaultLanguage;
    if (patch.enabledLanguages && patch.enabledLanguages.length > 0) {
      store.enabledLanguages = patch.enabledLanguages;
    }
    if (patch.whatsappNumber) {
      const norm = normalizeEgyptianPhone(patch.whatsappNumber);
      if (!norm) throw new BadRequestException('Invalid WhatsApp number');
      store.whatsappNumber = norm;
    }
    if (patch.contactEmail !== undefined) store.contactEmail = patch.contactEmail;
    if (patch.contactPhone !== undefined) store.contactPhone = patch.contactPhone;
    if (patch.address !== undefined) store.address = patch.address;
    if (patch.settings) {
      store.settings = { ...store.settings, ...patch.settings };
    }
    store.updatedAt = new Date().toISOString();

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'settings.store_updated',
      entity: 'store',
      entityId: storeId,
      before,
      after: { settings: store.settings },
    });

    return this.getStoreSettings(storeId);
  }

  updateTaxSettings(storeId: string, actorId: string, rawInput: unknown) {
    const store = this.database.getStoreOrThrow(storeId);
    const input = validateWithZod(StoreTaxSettingsSchema, rawInput);
    const before = structuredClone(store.taxSettings);
    store.taxSettings = input;
    store.updatedAt = new Date().toISOString();

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'settings.tax_updated',
      entity: 'store',
      entityId: storeId,
      before,
      after: store.taxSettings,
    });

    return store.taxSettings;
  }

  /**
   * Full store data portability export in open JSON/CSV format (FR-SET-007, NFR-POR-002).
   */
  exportFullStoreData(storeId: string, actorId: string) {
    const store = this.database.getStoreOrThrow(storeId);
    const products = this.database.db.filterByTenant(storeId, this.database.db.products.values());
    const categories = this.database.db.filterByTenant(storeId, this.database.db.categories.values());
    const customers = this.database.db.filterByTenant(storeId, this.database.db.customers.values());
    const orders = this.database.db.filterByTenant(storeId, this.database.db.orders.values());
    const shippingZones = this.database.db.filterByTenant(
      storeId,
      this.database.db.shippingZones.values(),
    );
    const discountCodes = this.database.db.filterByTenant(
      storeId,
      this.database.db.discountCodes.values(),
    );
    const pages = this.database.db.filterByTenant(storeId, this.database.db.pages.values());

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'settings.full_data_exported',
      entity: 'store',
      entityId: storeId,
      after: {
        productsCount: products.length,
        ordersCount: orders.length,
        customersCount: customers.length,
      },
    });

    return {
      exportedAt: new Date().toISOString(),
      store: this.getStoreSettings(store.id),
      categories,
      products,
      customers,
      orders,
      shippingZones,
      discountCodes,
      pages,
    };
  }

  getDiscount(storeId: string, discountId: string): DbDiscountCode {
    const d = this.database.db.discountCodes.get(discountId);
    if (!d) throw new NotFoundException('Discount not found');
    return this.database.db.assertTenant(storeId, d);
  }

  // ============================================================================
  // Phase 2 — Growth Release: Abandoned Checkout Tracking & Recovery (FR-MKT-003, FR-WAP-010)
  // ============================================================================

  /**
   * Records an abandoned checkout session (FR-MKT-003).
   */
  recordAbandonedCheckout(
    storeId: string,
    input: {
      customerPhone: string;
      customerName?: string;
      customerEmail?: string;
      marketingConsent?: boolean;
      items: Array<{ productId: string; variantId: string; title: string; pricePiasters: number; quantity: number }>;
      subtotalPiasters: number;
      recoveryDiscountCode?: string;
    },
  ): DbAbandonedCheckout {
    const cleanPhone = normalizeEgyptianPhone(input.customerPhone) ?? input.customerPhone;
    const store = this.database.getStoreOrThrow(storeId);

    const record: DbAbandonedCheckout = {
      id: randomUUID(),
      storeId,
      customerPhone: cleanPhone,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      marketingConsent: input.marketingConsent ?? true,
      items: input.items,
      subtotalPiasters: input.subtotalPiasters,
      recoveryUrl: `https://${store.subdomain}.matjary.com/cart?recover=${randomUUID().slice(0, 8)}`,
      recoveryDiscountCode: input.recoveryDiscountCode,
      recoveryStatus: 'abandoned',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.database.db.abandonedCheckouts.set(record.id, record);
    return record;
  }

  /**
   * Lists abandoned checkouts for a store with optional status filtering.
   */
  listAbandonedCheckouts(storeId: string, status?: string): DbAbandonedCheckout[] {
    const list = this.database.db.filterByTenant(storeId, this.database.db.abandonedCheckouts.values());
    return status ? list.filter((a) => a.recoveryStatus === status) : list;
  }

  /**
   * Dispatches automated, consent-based abandoned cart recovery message via WhatsApp or Email (FR-WAP-010).
   */
  async triggerAbandonedCartRecovery(
    storeId: string,
    abandonedId: string,
    channel: 'whatsapp' | 'email' = 'whatsapp',
    discountCode?: string,
  ): Promise<{ sent: boolean; channel: string; recoveryUrl: string }> {
    const record = this.database.db.assertTenant(storeId, this.database.db.abandonedCheckouts.get(abandonedId));
    if (!record.marketingConsent) {
      throw new BadRequestException('Cannot send recovery message: customer has not provided marketing consent (PDPL)');
    }

    const store = this.database.getStoreOrThrow(storeId);
    const code = discountCode ?? record.recoveryDiscountCode;
    const discountText = code ? ` واستخدم كود الخصم: ${code}` : '';
    const bodyText = `مرحباً ${record.customerName || 'عزيزنا العميل'}! لاحظنا أنك تركت بعض المنتجات في سلتك في متجر ${store.name}. يمكنك إتمام طلبك الآن عبر هذا الرابط:${discountText}\n${record.recoveryUrl}`;

    if (channel === 'whatsapp') {
      await this.database.adapters.whatsapp.sendTextMessage(record.customerPhone, bodyText, storeId);
    } else if (record.customerEmail) {
      await this.database.adapters.email.sendTransactionalEmail({
        to: record.customerEmail,
        subject: `أكمل طلبك من ${store.name}!`,
        bodyHtml: `<p>${bodyText}</p>`,
        locale: 'ar',
      });
    }

    record.recoveryStatus = 'recovery_sent';
    record.recoverySentAt = new Date().toISOString();
    record.updatedAt = record.recoverySentAt;

    return { sent: true, channel, recoveryUrl: record.recoveryUrl };
  }

  /**
   * Marks an abandoned checkout as successfully recovered when converted into an order (FR-MKT-003).
   */
  markAbandonedCartRecovered(storeId: string, abandonedId: string, orderId: string): DbAbandonedCheckout {
    const record = this.database.db.assertTenant(storeId, this.database.db.abandonedCheckouts.get(abandonedId));
    record.recoveryStatus = 'recovered';
    record.recoveredOrderId = orderId;
    record.recoveredAt = new Date().toISOString();
    record.updatedAt = record.recoveredAt;
    return record;
  }

  // ========================================================
  // 5. Automatic Discounts Engine (Buy X Get Y & Tiered) (FR-MKT-002)
  // ========================================================

  createAutomaticDiscount(
    storeId: string,
    actorId: string,
    input: {
      title: string;
      type: 'bxgy' | 'tiered';
      bxgyConfig?: DbAutomaticDiscount['bxgyConfig'];
      tieredTiers?: DbAutomaticDiscount['tieredTiers'];
      startsAt?: string;
      expiresAt?: string;
      active?: boolean;
    },
  ): DbAutomaticDiscount {
    this.database.getStoreOrThrow(storeId);

    if (input.type === 'bxgy' && !input.bxgyConfig) {
      throw new BadRequestException('Buy X Get Y configuration is required for bxgy discount');
    }
    if (input.type === 'tiered' && (!input.tieredTiers || input.tieredTiers.length === 0)) {
      throw new BadRequestException('At least one quantity tier is required for tiered discount');
    }

    const discount: DbAutomaticDiscount = {
      id: randomUUID(),
      storeId,
      title: input.title,
      type: input.type,
      bxgyConfig: input.bxgyConfig,
      tieredTiers: input.tieredTiers,
      startsAt: input.startsAt,
      expiresAt: input.expiresAt,
      active: input.active ?? true,
      createdAt: new Date().toISOString(),
    };

    this.database.db.automaticDiscounts.set(discount.id, discount);
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'marketing.automatic_discount_created',
      entity: 'automatic_discount',
      entityId: discount.id,
      after: { title: discount.title, type: discount.type },
    });

    return discount;
  }

  listAutomaticDiscounts(storeId: string): DbAutomaticDiscount[] {
    return this.database.db.filterByTenant(storeId, this.database.db.automaticDiscounts.values());
  }

  evaluateAutomaticDiscounts(
    storeId: string,
    cartItems: Array<{ productId: string; variantId: string; quantity: number; unitPricePiasters: number }>,
  ): { discountPiasters: number; appliedDiscounts: Array<{ id: string; title: string; discountPiasters: number }> } {
    const activeDiscounts = this.listAutomaticDiscounts(storeId).filter((d) => d.active);
    let totalDiscountPiasters = 0;
    const appliedDiscounts: Array<{ id: string; title: string; discountPiasters: number }> = [];

    for (const d of activeDiscounts) {
      if (d.type === 'bxgy' && d.bxgyConfig) {
        const { buyQuantity, buyProductId, getQuantity, getProductId, discountPercentage } = d.bxgyConfig;
        const buyItems = cartItems.filter((i) => !buyProductId || i.productId === buyProductId);
        const totalBuyQty = buyItems.reduce((acc, i) => acc + i.quantity, 0);

        if (totalBuyQty >= buyQuantity) {
          const sets = Math.floor(totalBuyQty / buyQuantity);
          const eligibleGetQty = sets * getQuantity;

          // Find target items to discount
          const getItems = cartItems.filter((i) => !getProductId || i.productId === getProductId);
          let remainingDiscountQty = eligibleGetQty;
          let bxgyPiasters = 0;

          for (const item of getItems) {
            const qtyToDiscount = Math.min(item.quantity, remainingDiscountQty);
            if (qtyToDiscount > 0) {
              const itemTotal = qtyToDiscount * item.unitPricePiasters;
              const disc = Math.round((itemTotal * discountPercentage) / 100);
              bxgyPiasters += disc;
              remainingDiscountQty -= qtyToDiscount;
            }
            if (remainingDiscountQty <= 0) break;
          }

          if (bxgyPiasters > 0) {
            totalDiscountPiasters += bxgyPiasters;
            appliedDiscounts.push({ id: d.id, title: d.title, discountPiasters: bxgyPiasters });
          }
        }
      } else if (d.type === 'tiered' && d.tieredTiers && d.tieredTiers.length > 0) {
        const totalCartQty = cartItems.reduce((acc, i) => acc + i.quantity, 0);
        const sortedTiers = [...d.tieredTiers].sort((a, b) => b.minQuantity - a.minQuantity);
        const matchedTier = sortedTiers.find((t) => totalCartQty >= t.minQuantity);

        if (matchedTier) {
          const cartSubtotal = cartItems.reduce((acc, i) => acc + i.quantity * i.unitPricePiasters, 0);
          const disc = Math.round((cartSubtotal * matchedTier.discountPercentage) / 100);
          if (disc > 0) {
            totalDiscountPiasters += disc;
            appliedDiscounts.push({ id: d.id, title: `${d.title} (${matchedTier.discountPercentage}%)`, discountPiasters: disc });
          }
        }
      }
    }

    return { discountPiasters: totalDiscountPiasters, appliedDiscounts };
  }

  // ========================================================
  // 6. Newsletter Subscription Engine (FR-MKT-005)
  // ========================================================

  subscribeNewsletter(
    storeId: string,
    input: { email: string; phone?: string; source?: 'popup' | 'footer' | 'checkout' },
  ): DbNewsletterSubscriber {
    this.database.getStoreOrThrow(storeId);
    const email = input.email.trim().toLowerCase();
    if (!email.includes('@') || !email.includes('.')) {
      throw new BadRequestException('A valid email address is required');
    }

    const cleanPhone = input.phone ? (normalizeEgyptianPhone(input.phone) ?? input.phone) : undefined;
    const existing = this.database.db
      .filterByTenant(storeId, this.database.db.newsletterSubscribers.values())
      .find((s) => s.email === email);

    if (existing) {
      if (existing.status === 'unsubscribed') {
        existing.status = 'subscribed';
      }
      return existing;
    }

    const subscriber: DbNewsletterSubscriber = {
      id: randomUUID(),
      storeId,
      email,
      phone: cleanPhone,
      source: input.source || 'footer',
      status: 'subscribed',
      createdAt: new Date().toISOString(),
    };

    this.database.db.newsletterSubscribers.set(subscriber.id, subscriber);
    return subscriber;
  }

  listNewsletterSubscribers(storeId: string): DbNewsletterSubscriber[] {
    return this.database.db.filterByTenant(storeId, this.database.db.newsletterSubscribers.values());
  }

  exportNewsletterSubscribersCsv(storeId: string): string {
    const subscribers = this.listNewsletterSubscribers(storeId);
    const headers = ['id', 'email', 'phone', 'source', 'status', 'createdAt'];
    const rows = [headers.join(',')];

    for (const s of subscribers) {
      rows.push([
        s.id,
        s.email,
        s.phone || '',
        s.source,
        s.status,
        s.createdAt,
      ].join(','));
    }

    return rows.join('\n');
  }

  // ========================================================
  // 7. Social Share Buttons Metadata (FR-MKT-007)
  // ========================================================

  getSocialShareLinks(storeId: string, productId: string) {
    const store = this.database.getStoreOrThrow(storeId);
    const product = this.database.db.assertTenant(storeId, this.database.db.products.get(productId));
    const storeUrl = `https://${store.subdomain}.matjary.com`;
    const productUrl = `${storeUrl}/products/${product.slug}`;
    const shareText = `شاهد هذا المنتج المميز من متجر ${store.name}: ${product.titleAr}`;
    const encodedUrl = encodeURIComponent(productUrl);
    const encodedText = encodeURIComponent(shareText);
    const encodedMedia = encodeURIComponent(product.images[0]?.url || '');

    return {
      productTitle: product.titleAr,
      productUrl,
      shareText,
      channels: {
        whatsapp: `https://api.whatsapp.com/send?text=${encodedText}%20${encodedUrl}`,
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
        twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
        telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
        pinterest: `https://pinterest.com/pin/create/button/?url=${encodedUrl}&media=${encodedMedia}&description=${encodedText}`,
      },
    };
  }

  // ========================================================
  // Phase 3: Affiliate & Influencer Tracking (FR-MKT-006)
  // ========================================================

  createAffiliate(
    storeId: string,
    actorId: string,
    input: {
      name: string;
      code: string;
      phone: string;
      email?: string;
      commissionType: 'percentage' | 'fixed';
      commissionValue: number;
    },
  ): DbAffiliate {
    this.database.getStoreOrThrow(storeId);
    if (!input.name?.trim()) throw new BadRequestException('Affiliate name is required');
    if (!input.code?.trim()) throw new BadRequestException('Affiliate code is required');

    const cleanCode = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const dup = Array.from(this.database.db.affiliates.values()).find(
      (a) => a.storeId === storeId && a.code === cleanCode,
    );
    if (dup) {
      throw new ConflictException(`Affiliate with code '${cleanCode}' already exists`);
    }

    const affiliate: DbAffiliate = {
      id: `aff_${randomUUID()}`,
      storeId,
      name: input.name.trim(),
      code: cleanCode,
      phone: normalizeEgyptianPhone(input.phone) || input.phone,
      email: input.email?.trim().toLowerCase(),
      commissionType: input.commissionType,
      commissionValue: input.commissionValue,
      totalClicks: 0,
      totalOrders: 0,
      totalGmvPiasters: 0,
      totalCommissionPiasters: 0,
      paidCommissionPiasters: 0,
      active: true,
      createdAt: new Date().toISOString(),
    };

    this.database.db.affiliates.set(affiliate.id, affiliate);
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'create_affiliate',
      entity: 'affiliate',
      entityType: 'affiliate',
      entityId: affiliate.id,
      metadata: { code: affiliate.code, commissionType: affiliate.commissionType },
    });

    return affiliate;
  }

  listAffiliates(storeId: string): DbAffiliate[] {
    return Array.from(this.database.db.affiliates.values()).filter((a) => a.storeId === storeId);
  }

  recordAffiliateClick(storeId: string, code: string): boolean {
    const cleanCode = code.trim().toUpperCase();
    const aff = Array.from(this.database.db.affiliates.values()).find(
      (a) => a.storeId === storeId && a.code === cleanCode && a.active,
    );
    if (!aff) return false;
    aff.totalClicks += 1;
    return true;
  }

  attributeOrderToAffiliate(
    storeId: string,
    orderId: string,
    code: string,
    orderTotalPiasters: number,
  ): DbAffiliateOrder | null {
    const cleanCode = code.trim().toUpperCase();
    const aff = Array.from(this.database.db.affiliates.values()).find(
      (a) => a.storeId === storeId && a.code === cleanCode && a.active,
    );
    if (!aff) return null;

    let commissionPiasters = 0;
    if (aff.commissionType === 'percentage') {
      commissionPiasters = Math.round((orderTotalPiasters * aff.commissionValue) / 100);
    } else {
      commissionPiasters = Math.round(aff.commissionValue * 100); // Fixed EGP to piasters
    }

    const affOrder: DbAffiliateOrder = {
      id: `aord_${randomUUID()}`,
      affiliateId: aff.id,
      storeId,
      orderId,
      orderTotalPiasters,
      commissionPiasters,
      status: 'approved',
      createdAt: new Date().toISOString(),
    };

    this.database.db.affiliateOrders.set(affOrder.id, affOrder);
    aff.totalOrders += 1;
    aff.totalGmvPiasters += orderTotalPiasters;
    aff.totalCommissionPiasters += commissionPiasters;

    return affOrder;
  }

  recordAffiliatePayout(
    storeId: string,
    actorId: string,
    affiliateId: string,
    payoutPiasters: number,
  ): DbAffiliate {
    const aff = this.database.db.affiliates.get(affiliateId);
    if (!aff || aff.storeId !== storeId) {
      throw new NotFoundException(`Affiliate '${affiliateId}' not found`);
    }
    const unpaid = aff.totalCommissionPiasters - aff.paidCommissionPiasters;
    if (payoutPiasters > unpaid) {
      throw new BadRequestException(`Payout amount exceeds unpaid commission (${unpaid / 100} EGP)`);
    }

    aff.paidCommissionPiasters += payoutPiasters;
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'record_affiliate_payout',
      entity: 'affiliate',
      entityType: 'affiliate',
      entityId: affiliateId,
      metadata: { payoutPiasters, remainingUnpaid: aff.totalCommissionPiasters - aff.paidCommissionPiasters },
    });

    return aff;
  }

  // ========================================================
  // Phase 3: Email Marketing Campaigns (FR-MKT-008)
  // ========================================================

  createEmailCampaign(
    storeId: string,
    actorId: string,
    input: {
      title: string;
      subject: string;
      bodyHtml: string;
      targetSegment?: 'all' | 'vip' | 'repeat' | 'inactive' | 'subscribers';
    },
  ): DbEmailCampaign {
    this.database.getStoreOrThrow(storeId);
    if (!input.title?.trim()) throw new BadRequestException('Campaign title is required');
    if (!input.subject?.trim()) throw new BadRequestException('Email subject is required');
    if (!input.bodyHtml?.trim()) throw new BadRequestException('Email body HTML is required');

    const campaign: DbEmailCampaign = {
      id: `camp_${randomUUID()}`,
      storeId,
      title: input.title.trim(),
      subject: input.subject.trim(),
      bodyHtml: input.bodyHtml,
      targetSegment: input.targetSegment || 'all',
      status: 'draft',
      totalRecipients: 0,
      totalDelivered: 0,
      totalOpened: 0,
      totalClicked: 0,
      createdAt: new Date().toISOString(),
    };

    this.database.db.emailCampaigns.set(campaign.id, campaign);
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'create_email_campaign',
      entity: 'email_campaign',
      entityType: 'email_campaign',
      entityId: campaign.id,
      metadata: { title: campaign.title, subject: campaign.subject },
    });

    return campaign;
  }

  listEmailCampaigns(storeId: string): DbEmailCampaign[] {
    return Array.from(this.database.db.emailCampaigns.values()).filter((c) => c.storeId === storeId);
  }

  sendEmailCampaign(storeId: string, actorId: string, campaignId: string): DbEmailCampaign {
    const campaign = this.database.db.emailCampaigns.get(campaignId);
    if (!campaign || campaign.storeId !== storeId) {
      throw new NotFoundException(`Email campaign '${campaignId}' not found`);
    }

    const subscribers = this.listNewsletterSubscribers(storeId).filter((s) => s.status === 'subscribed');
    const recipientCount = Math.max(1, subscribers.length);

    campaign.status = 'sent';
    campaign.sentAt = new Date().toISOString();
    campaign.totalRecipients = recipientCount;
    campaign.totalDelivered = recipientCount;
    campaign.totalOpened = Math.round(recipientCount * 0.45); // simulated 45% open rate
    campaign.totalClicked = Math.round(recipientCount * 0.15); // simulated 15% CTR

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'send_email_campaign',
      entity: 'email_campaign',
      entityType: 'email_campaign',
      entityId: campaign.id,
      metadata: { recipients: recipientCount },
    });

    return campaign;
  }
}
