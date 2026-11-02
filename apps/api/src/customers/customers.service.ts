import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { normalizeEgyptianPhone } from '@matjary/eg-geo';
import { piastersToEgp } from '@matjary/money';
import type { DbCustomer } from '@matjary/database';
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
      segment?: 'new' | 'repeat' | 'vip' | 'blocked';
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
}
