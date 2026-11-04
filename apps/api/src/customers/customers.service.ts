import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { normalizeEgyptianPhone } from '@matjary/eg-geo';
import { piastersToEgp } from '@matjary/money';
import type { DbCustomer, DbLoyaltyLedger, DbLoyaltyProgram } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';

@Injectable()
export class CustomersService {
  constructor(private readonly database: DatabaseService) {}

  /**
   * Automatically creates or deduplicates customer by normalized Egyptian mobile number on every order (FR-CRM-001).
   */
  upsertFromOrder(params: {
    storeId: string;
    name: string;
    phone: string;
    email?: string;
    address: Record<string, unknown>;
    orderTotalPiasters: number;
    marketingConsent: boolean;
  }): DbCustomer {
    const normalizedPhone = normalizeEgyptianPhone(params.phone);
    if (!normalizedPhone) {
      throw new BadRequestException('Invalid Egyptian mobile phone for customer record');
    }

    const now = new Date().toISOString();
    const existing = this.findByPhone(params.storeId, normalizedPhone);

    if (existing) {
      existing.name = params.name.trim() || existing.name;
      if (params.email) existing.email = params.email.trim().toLowerCase();
      existing.addresses.push(structuredClone(params.address));
      existing.totalOrders += 1;
      existing.totalSpentPiasters += params.orderTotalPiasters;
      existing.lastOrderAt = now;
      if (params.marketingConsent && !existing.whatsappOptedOut) {
        existing.marketingConsent = true;
        existing.consentTimestamp = existing.consentTimestamp ?? now;
      }
      return existing;
    }

    const customer: DbCustomer = {
      id: randomUUID(),
      storeId: params.storeId,
      name: params.name.trim(),
      phone: normalizedPhone,
      email: params.email?.trim().toLowerCase(),
      tags: [],
      addresses: [structuredClone(params.address)],
      isBlocked: false,
      marketingConsent: params.marketingConsent,
      consentTimestamp: params.marketingConsent ? now : undefined,
      whatsappOptedOut: false,
      totalOrders: 1,
      totalSpentPiasters: params.orderTotalPiasters,
      lastOrderAt: now,
      createdAt: now,
    };
    this.database.db.customers.set(customer.id, customer);
    return customer;
  }

  findByPhone(storeId: string, rawOrNormalizedPhone: string): DbCustomer | undefined {
    const normalized = normalizeEgyptianPhone(rawOrNormalizedPhone) ?? rawOrNormalizedPhone;
    return this.database.db
      .filterByTenant(storeId, this.database.db.customers.values())
      .find((c) => c.phone === normalized);
  }

  getCustomer(storeId: string, customerId: string): DbCustomer {
    const customer = this.database.db.customers.get(customerId);
    if (!customer && this.database.db.customers.size > 0) {
      throw new NotFoundException(`Customer ${customerId} not found`);
    }
    return this.database.db.assertTenant(storeId, customer);
  }

  /**
   * Full customer profile with stats, average order value, order history, notes, tags, and consent (FR-CRM-002).
   */
  getCustomerProfile(storeId: string, customerId: string) {
    const customer = this.getCustomer(storeId, customerId);
    const orders = this.database.db
      .filterByTenant(storeId, this.database.db.orders.values())
      .filter((o) => o.customerId === customer.id || o.customerPhone === customer.phone);

    const averageOrderValuePiasters =
      customer.totalOrders > 0 ? Math.round(customer.totalSpentPiasters / customer.totalOrders) : 0;

    return {
      ...customer,
      averageOrderValuePiasters,
      orders,
    };
  }

  /**
   * Search, filter, and segment customers (FR-CRM-003, 004).
   */
  listCustomers(
    storeId: string,
    filters?: {
      search?: string;
      tag?: string;
      segment?: 'new' | 'repeat' | 'vip' | 'inactive' | 'refused_delivery' | 'blocked';
    },
  ): DbCustomer[] {
    let items = this.database.db.filterByTenant(storeId, this.database.db.customers.values());

    if (filters?.search) {
      const q = filters.search.trim().toLowerCase();
      const normPhone = normalizeEgyptianPhone(filters.search);
      items = items.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(normPhone ?? q) ||
          (c.email?.toLowerCase().includes(q) ?? false),
      );
    }

    if (filters?.tag) {
      items = items.filter((c) => c.tags.includes(filters.tag!));
    }

    if (filters?.segment === 'new') {
      items = items.filter((c) => c.totalOrders <= 1);
    } else if (filters?.segment === 'repeat') {
      items = items.filter((c) => c.totalOrders >= 2);
    } else if (filters?.segment === 'vip') {
      items = items.filter((c) => c.totalOrders >= 3 || c.totalSpentPiasters >= 300000);
    } else if (filters?.segment === 'inactive') {
      const sixtyDaysAgo = Date.now() - 60 * 24 * 3600 * 1000;
      items = items.filter((c) => {
        if (!c.lastOrderAt) return false;
        return new Date(c.lastOrderAt).getTime() < sixtyDaysAgo;
      });
    } else if (filters?.segment === 'refused_delivery') {
      items = items.filter((c) => (c.refusedDeliveriesCount ?? 0) > 0 || c.tags.includes('refused_delivery'));
    } else if (filters?.segment === 'blocked') {
      items = items.filter((c) => c.isBlocked);
    }

    return items;
  }

  updateCustomer(
    storeId: string,
    actorId: string,
    customerId: string,
    patch: { notes?: string; tags?: string[]; marketingConsent?: boolean },
  ): DbCustomer {
    const customer = this.getCustomer(storeId, customerId);
    if (patch.notes !== undefined) customer.notes = patch.notes;
    if (patch.tags !== undefined) customer.tags = Array.from(new Set(patch.tags));
    if (patch.marketingConsent !== undefined) {
      customer.marketingConsent = patch.marketingConsent;
      customer.consentTimestamp = new Date().toISOString();
    }

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'crm.customer_updated',
      entity: 'customer',
      entityId: customer.id,
    });
    return customer;
  }

  /**
   * Store-level COD phone blocklist (FR-CRM-005, FR-PAY-015).
   */
  setPhoneCodBlocklist(storeId: string, actorId: string, rawPhone: string, blocked: boolean): DbCustomer {
    this.database.getStoreOrThrow(storeId);
    const phone = normalizeEgyptianPhone(rawPhone);
    if (!phone) {
      throw new BadRequestException('Invalid Egyptian mobile number');
    }

    let customer = this.findByPhone(storeId, phone);
    if (!customer) {
      customer = {
        id: randomUUID(),
        storeId,
        name: 'Blocked Phone',
        phone,
        tags: blocked ? ['cod_blocked'] : [],
        addresses: [],
        isBlocked: blocked,
        marketingConsent: false,
        whatsappOptedOut: false,
        totalOrders: 0,
        totalSpentPiasters: 0,
        createdAt: new Date().toISOString(),
      };
      this.database.db.customers.set(customer.id, customer);
    } else {
      customer.isBlocked = blocked;
    }

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: blocked ? 'crm.phone_blocked_cod' : 'crm.phone_unblocked_cod',
      entity: 'customer',
      entityId: customer.id,
      after: { phone, isBlocked: blocked },
    });

    return customer;
  }

  isPhoneCodBlocked(storeId: string, rawOrNormalizedPhone: string): boolean {
    const customer = this.findByPhone(storeId, rawOrNormalizedPhone);
    return Boolean(customer?.isBlocked);
  }

  exportCustomersCsv(storeId: string): string {
    const customers = this.listCustomers(storeId);
    const lines = [
      '\uFEFFname,phone,email,total_orders,total_spent_egp,marketing_consent,cod_blocked,tags,created_at',
    ];
    for (const c of customers) {
      lines.push(
        [
          `"${c.name.replace(/"/g, '""')}"`,
          c.phone,
          c.email ?? '',
          String(c.totalOrders),
          piastersToEgp(c.totalSpentPiasters).toFixed(2),
          String(c.marketingConsent),
          String(c.isBlocked),
          `"${c.tags.join('|')}"`,
          c.createdAt,
        ].join(','),
      );
    }
    return lines.join('\n');
  }

  /**
   * Import customers via CSV with mandatory PDPL consent attestation (FR-CRM-006).
   */
  importCustomersCsv(
    storeId: string,
    actorId: string,
    csvContent: string,
    options: { consentAttested: boolean },
  ): { imported: number; skipped: number; errors: string[] } {
    this.database.getStoreOrThrow(storeId);

    if (!options?.consentAttested) {
      throw new BadRequestException(
        'PDPL compliance (Law 151/2020) requires explicit consent attestation before importing customer marketing contacts (FR-CRM-006)',
      );
    }

    const lines = csvContent
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length <= 1) {
      return { imported: 0, skipped: 0, errors: ['CSV contains no data rows'] };
    }

    const header = lines[0].toLowerCase().split(',').map((h) => h.replace(/["\uFEFF]/g, '').trim());
    const phoneIdx = header.findIndex((h) => h === 'phone' || h === 'mobile' || h === 'الهاتف');
    const nameIdx = header.findIndex((h) => h === 'name' || h === 'الاسم');
    const emailIdx = header.findIndex((h) => h === 'email' || h === 'البريد');
    const tagsIdx = header.findIndex((h) => h === 'tags' || h === 'الوسوم');

    if (phoneIdx === -1) {
      throw new BadRequestException("CSV header must contain a 'phone' or 'mobile' column");
    }

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];
    const now = new Date().toISOString();

    for (let i = 1; i < lines.length; i++) {
      const row = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
      const rawPhone = row[phoneIdx];
      if (!rawPhone) {
        skipped++;
        continue;
      }

      const normalizedPhone = normalizeEgyptianPhone(rawPhone);
      if (!normalizedPhone) {
        errors.push(`Row ${i + 1}: Invalid Egyptian mobile number '${rawPhone}'`);
        skipped++;
        continue;
      }

      const name = nameIdx !== -1 && row[nameIdx] ? row[nameIdx] : 'Imported Customer';
      const email = emailIdx !== -1 && row[emailIdx] ? row[emailIdx].toLowerCase() : undefined;
      const tags =
        tagsIdx !== -1 && row[tagsIdx]
          ? row[tagsIdx].split('|').map((t) => t.trim()).filter(Boolean)
          : ['imported_csv'];

      const existing = this.findByPhone(storeId, normalizedPhone);
      if (existing) {
        existing.name = name || existing.name;
        if (email) existing.email = email;
        existing.tags = Array.from(new Set([...existing.tags, ...tags]));
        existing.marketingConsent = true;
        existing.consentTimestamp = existing.consentTimestamp ?? now;
        imported++;
      } else {
        const customer: DbCustomer = {
          id: randomUUID(),
          storeId,
          name,
          phone: normalizedPhone,
          email,
          tags,
          addresses: [],
          isBlocked: false,
          marketingConsent: true,
          consentTimestamp: now,
          whatsappOptedOut: false,
          totalOrders: 0,
          totalSpentPiasters: 0,
          createdAt: now,
        };
        this.database.db.customers.set(customer.id, customer);
        imported++;
      }
    }

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'crm.customers_csv_imported',
      entity: 'customer',
      entityId: storeId,
      after: { imported, skipped, errorsCount: errors.length },
    });

    return { imported, skipped, errors };
  }

  /**
   * PDPL Law 151/2020 Data Subject Requests: access, rectification, erasure (FR-CRM-007, NFR-PRV-005).
   */
  handleDataSubjectRequest(
    storeId: string,
    actorId: string,
    input: {
      customerPhone: string;
      type: 'access' | 'rectification' | 'erasure';
      updates?: { name?: string; email?: string };
    },
  ) {
    this.database.getStoreOrThrow(storeId);
    const phone = normalizeEgyptianPhone(input.customerPhone);
    if (!phone) {
      throw new BadRequestException('Invalid Egyptian phone number');
    }

    const customer = this.findByPhone(storeId, phone);
    if (!customer) {
      throw new NotFoundException(`No customer record found for phone ${phone}`);
    }

    const dsr = {
      id: randomUUID(),
      storeId,
      customerPhone: phone,
      type: input.type,
      status: 'completed',
      createdAt: new Date().toISOString(),
    };
    this.database.db.dsrRequests.push(dsr);

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: `crm.pdpl_dsr.${input.type}`,
      entity: 'customer',
      entityId: customer.id,
    });

    if (input.type === 'access') {
      const orders = this.database.db
        .filterByTenant(storeId, this.database.db.orders.values())
        .filter((o) => o.customerId === customer.id || o.customerPhone === phone);
      const waMessages = this.database.db
        .filterByTenant(storeId, this.database.db.waMessages)
        .filter((m) => m.customerPhone === phone);

      return {
        dsr,
        personalData: structuredClone(customer),
        ordersCount: orders.length,
        orders,
        whatsappMessagesCount: waMessages.length,
      };
    }

    if (input.type === 'rectification') {
      if (input.updates?.name) customer.name = input.updates.name.trim();
      if (input.updates?.email) customer.email = input.updates.email.trim().toLowerCase();
      return { dsr, customer };
    }

    // Erasure: Anonymize personal identifiers while retaining immutable tax/financial ledger totals (SRS 6.4)
    customer.name = 'Anonymized PDPL Customer';
    customer.phone = `+200000${randomUUID().replace(/\D/g, '').slice(0, 6).padEnd(6, '0')}`;
    customer.email = undefined;
    customer.notes = undefined;
    customer.addresses = [];
    customer.marketingConsent = false;
    customer.whatsappOptedOut = true;

    for (const order of this.database.db.filterByTenant(storeId, this.database.db.orders.values())) {
      if (order.customerId === customer.id) {
        order.customerName = 'Anonymized PDPL Customer';
        order.customerPhone = customer.phone;
        order.shippingAddress = { governorateId: order.shippingAddress.governorateId, redacted: true };
      }
    }

    return { dsr, anonymized: true, customerId: customer.id };
  }

  // ========================================================
  // Phase 2 Sprint 16: Customer Accounts, OTP & Wishlist (FR-STF-009)
  // ========================================================

  /**
   * Request customer mobile OTP for passwordless login on storefront (FR-STF-009).
   */
  async requestCustomerOtp(storeId: string, rawPhone: string): Promise<{ sent: true; phone: string }> {
    this.database.getStoreOrThrow(storeId);
    const phone = normalizeEgyptianPhone(rawPhone);
    if (!phone) {
      throw new BadRequestException('Invalid Egyptian mobile number');
    }

    const code = String(Math.floor(1000 + Math.random() * 9000));
    const now = Date.now();
    this.database.db.otps.set(`${storeId}:customer:${phone}`, {
      code,
      expiresAt: now + 5 * 60 * 1000,
      attempts: 0,
      windowStart: now,
    });

    await this.database.adapters.sms.sendMessage({
      storeId,
      recipientPhone: phone,
      messageText: `رمز التحقق الخاص بك لمتجر متجري هو: ${code}`,
    });

    return { sent: true, phone };
  }

  /**
   * Verify customer OTP and issue authenticated session (FR-STF-009).
   */
  verifyCustomerOtp(storeId: string, rawPhone: string, code: string): { customer: DbCustomer; token: string } {
    this.database.getStoreOrThrow(storeId);
    const phone = normalizeEgyptianPhone(rawPhone);
    if (!phone) {
      throw new BadRequestException('Invalid Egyptian mobile number');
    }

    const otpKey = `${storeId}:customer:${phone}`;
    const otp = this.database.db.otps.get(otpKey);
    if (!otp) {
      throw new BadRequestException('No OTP was requested for this phone number');
    }
    if (Date.now() > otp.expiresAt) {
      this.database.db.otps.delete(otpKey);
      throw new BadRequestException('OTP has expired');
    }
    otp.attempts++;
    if (otp.attempts > 5) {
      this.database.db.otps.delete(otpKey);
      throw new BadRequestException('Too many invalid attempts');
    }
    if (otp.code !== code.trim()) {
      throw new BadRequestException('Invalid OTP code');
    }
    this.database.db.otps.delete(otpKey);

    let customer = this.findByPhone(storeId, phone);
    if (!customer) {
      const now = new Date().toISOString();
      customer = {
        id: randomUUID(),
        storeId,
        name: 'عميل متجر',
        phone,
        tags: [],
        addresses: [],
        savedAddresses: [],
        wishlistProductIds: [],
        isBlocked: false,
        marketingConsent: true,
        consentTimestamp: now,
        whatsappOptedOut: false,
        totalOrders: 0,
        totalSpentPiasters: 0,
        createdAt: now,
      };
      this.database.db.customers.set(customer.id, customer);
    }

    const token = `cust_${customer.id}_${randomUUID().replace(/-/g, '')}`;
    return { customer, token };
  }

  /**
   * Manage customer wishlist (FR-STF-009).
   */
  addToWishlist(storeId: string, customerId: string, productId: string): string[] {
    const customer = this.getCustomer(storeId, customerId);
    customer.wishlistProductIds = customer.wishlistProductIds ?? [];
    if (!customer.wishlistProductIds.includes(productId)) {
      customer.wishlistProductIds.push(productId);
    }
    return customer.wishlistProductIds;
  }

  removeFromWishlist(storeId: string, customerId: string, productId: string): string[] {
    const customer = this.getCustomer(storeId, customerId);
    customer.wishlistProductIds = customer.wishlistProductIds ?? [];
    customer.wishlistProductIds = customer.wishlistProductIds.filter((id) => id !== productId);
    return customer.wishlistProductIds;
  }

  getWishlist(storeId: string, customerId: string): string[] {
    const customer = this.getCustomer(storeId, customerId);
    return customer.wishlistProductIds ?? [];
  }

  /**
   * Manage saved shipping addresses (FR-STF-009).
   */
  addSavedAddress(
    storeId: string,
    customerId: string,
    address: Record<string, unknown>,
  ): Array<Record<string, unknown>> {
    const customer = this.getCustomer(storeId, customerId);
    customer.savedAddresses = customer.savedAddresses ?? [];
    customer.savedAddresses.push(structuredClone(address));
    return customer.savedAddresses;
  }

  listSavedAddresses(storeId: string, customerId: string): Array<Record<string, unknown>> {
    const customer = this.getCustomer(storeId, customerId);
    return customer.savedAddresses ?? [];
  }

  // ========================================================
  // Phase 3: Customer Loyalty Points & Rewards (FR-CRM-008)
  // ========================================================

  configureLoyalty(
    storeId: string,
    actorId: string,
    config: { enabled: boolean; earnRatePerEgp?: number; redeemPointsPerEgp?: number; minPointsToRedeem?: number },
  ): DbLoyaltyProgram {
    this.database.getStoreOrThrow(storeId);
    const record: DbLoyaltyProgram = {
      storeId,
      enabled: config.enabled,
      earnRatePerEgp: config.earnRatePerEgp ?? 1, // 1 pt per 10 EGP
      redeemPointsPerEgp: config.redeemPointsPerEgp ?? 10, // 10 pts = 1 EGP discount
      minPointsToRedeem: config.minPointsToRedeem ?? 50,
      updatedAt: new Date().toISOString(),
    };

    this.database.db.loyaltyPrograms.set(storeId, record);
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'configure_loyalty_program',
      entity: 'loyalty_program',
      entityType: 'loyalty_program',
      entityId: storeId,
      metadata: { enabled: record.enabled },
    });

    return record;
  }

  getLoyaltyConfig(storeId: string): DbLoyaltyProgram {
    const existing = this.database.db.loyaltyPrograms.get(storeId);
    if (existing) return existing;
    return this.configureLoyalty(storeId, 'system', { enabled: true });
  }

  getLoyaltyBalance(storeId: string, customerId: string): number {
    return this.database.db.loyaltyLedgers
      .filter((l) => l.storeId === storeId && l.customerId === customerId)
      .reduce((sum, entry) => sum + entry.points, 0);
  }

  addLoyaltyPoints(
    storeId: string,
    customerId: string,
    orderTotalPiasters: number,
    orderId?: string,
  ): DbLoyaltyLedger {
    const config = this.getLoyaltyConfig(storeId);
    if (!config.enabled) {
      throw new BadRequestException('Loyalty program is disabled for this store');
    }

    const egpSpent = Math.floor(orderTotalPiasters / 100);
    const points = Math.floor(egpSpent * (config.earnRatePerEgp / 10));
    if (points <= 0) {
      const zeroEntry: DbLoyaltyLedger = {
        id: `pts_${randomUUID()}`,
        storeId,
        customerId,
        points: 0,
        type: 'earned',
        orderId,
        createdAt: new Date().toISOString(),
      };
      return zeroEntry;
    }

    const entry: DbLoyaltyLedger = {
      id: `pts_${randomUUID()}`,
      storeId,
      customerId,
      points,
      type: 'earned',
      orderId,
      note: `Earned from order #${orderId || 'checkout'}`,
      createdAt: new Date().toISOString(),
    };

    this.database.db.loyaltyLedgers.push(entry);
    return entry;
  }

  redeemLoyaltyPoints(
    storeId: string,
    customerId: string,
    pointsToRedeem: number,
    orderId?: string,
  ): { discountPiasters: number; remainingPoints: number } {
    const config = this.getLoyaltyConfig(storeId);
    if (!config.enabled) {
      throw new BadRequestException('Loyalty program is disabled');
    }
    if (pointsToRedeem < config.minPointsToRedeem) {
      throw new BadRequestException(`Minimum points required to redeem is ${config.minPointsToRedeem}`);
    }

    const balance = this.getLoyaltyBalance(storeId, customerId);
    if (balance < pointsToRedeem) {
      throw new BadRequestException(`Insufficient loyalty points: requested ${pointsToRedeem}, available ${balance}`);
    }

    const discountEgp = Math.floor(pointsToRedeem / config.redeemPointsPerEgp);
    const discountPiasters = discountEgp * 100;

    const entry: DbLoyaltyLedger = {
      id: `pts_${randomUUID()}`,
      storeId,
      customerId,
      points: -pointsToRedeem,
      type: 'redeemed',
      orderId,
      note: `Redeemed for order discount of ${discountEgp} EGP`,
      createdAt: new Date().toISOString(),
    };
    this.database.db.loyaltyLedgers.push(entry);

    return {
      discountPiasters,
      remainingPoints: balance - pointsToRedeem,
    };
  }
}
