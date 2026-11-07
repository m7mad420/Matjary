import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { EGYPTIAN_GOVERNORATES } from '@matjary/eg-geo';
import type { PlanDefinition } from '@matjary/schemas';
import { CORE_THEMES } from '@matjary/themes';
import type { DbImpersonationSession, DbModerationFlag, DbPlatformAnnouncement, DbSubscriptionInvoice, DbSupportTicket } from '@matjary/database';
import { DatabaseService, type PlatformGlobalConfig } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';

@Injectable()
export class AdminService {
  constructor(
    private readonly database: DatabaseService,
    private readonly entitlements: EntitlementsService,
  ) {}

  /**
   * Lists all tenants with search and multi-criteria filters (FR-ADM-001).
   */
  listTenants(filters?: {
    search?: string;
    planCode?: string;
    status?: string;
    category?: string;
    minGmvPiasters?: number;
  }) {
    const results = [];
    for (const store of this.database.db.stores.values()) {
      const sub = this.database.db.subscriptions.get(store.id);
      const storeOrders = Array.from(this.database.db.orders.values()).filter(
        (o) => o.storeId === store.id && o.status !== 'cancelled',
      );
      const gmvPiasters = storeOrders.reduce((acc, o) => acc + o.totalPiasters, 0);

      if (filters?.status && store.status !== filters.status) continue;
      if (filters?.category && store.category !== filters.category) continue;
      if (filters?.planCode && sub?.planCode !== filters.planCode) continue;
      if (filters?.minGmvPiasters !== undefined && gmvPiasters < filters.minGmvPiasters) continue;
      if (filters?.search) {
        const q = filters.search.trim().toLowerCase();
        if (
          !store.name.toLowerCase().includes(q) &&
          !store.subdomain.toLowerCase().includes(q) &&
          store.id !== q
        ) {
          continue;
        }
      }

      results.push({
        store,
        subscription: sub,
        ordersCount: storeOrders.length,
        gmvPiasters,
      });
    }
    return results;
  }

  /**
   * Audited administrative tenant actions — every action requires a mandatory reason (FR-ADM-002).
   */
  suspendStore(adminId: string, storeId: string, reason: string) {
    this.assertMandatoryReason(reason);
    const store = this.database.getStoreOrThrow(storeId);
    const before = { status: store.status };
    store.status = 'suspended';
    store.updatedAt = new Date().toISOString();

    const sub = this.database.db.subscriptions.get(storeId);
    if (sub) sub.status = 'suspended';

    this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
    const audit = this.database.recordAudit({
      storeId,
      actorType: 'admin',
      actorId: adminId,
      action: 'admin.store_suspended',
      entity: 'store',
      entityId: storeId,
      reason: reason.trim(),
      before,
      after: { status: 'suspended' },
    });

    return { store, audit };
  }

  reactivateStore(adminId: string, storeId: string, reason: string) {
    this.assertMandatoryReason(reason);
    const store = this.database.getStoreOrThrow(storeId);
    const before = { status: store.status };
    store.status = 'active';
    store.updatedAt = new Date().toISOString();

    const sub = this.database.db.subscriptions.get(storeId);
    if (sub) {
      sub.status = sub.planCode === 'free_trial' ? 'trialing' : 'active';
      sub.graceEndsAt = undefined;
    }

    const audit = this.database.recordAudit({
      storeId,
      actorType: 'admin',
      actorId: adminId,
      action: 'admin.store_reactivated',
      entity: 'store',
      entityId: storeId,
      reason: reason.trim(),
      before,
      after: { status: 'active' },
    });

    return { store, audit };
  }

  extendTrial(adminId: string, storeId: string, extraDays: number, reason: string) {
    this.assertMandatoryReason(reason);
    if (!Number.isInteger(extraDays) || extraDays <= 0 || extraDays > 90) {
      throw new BadRequestException('extraDays must be an integer between 1 and 90');
    }

    this.database.getStoreOrThrow(storeId);
    const sub = this.entitlements.getSubscription(storeId);
    const baseMs = sub.trialEndsAt ? Date.parse(sub.trialEndsAt) : Date.now();
    const before = { trialEndsAt: sub.trialEndsAt };
    const newTrialEnd = new Date(Math.max(Date.now(), baseMs) + extraDays * 86400_000).toISOString();

    sub.trialEndsAt = newTrialEnd;
    if (sub.planCode === 'free_trial') {
      sub.currentPeriodEnd = newTrialEnd;
      sub.status = 'trialing';
    }

    const audit = this.database.recordAudit({
      storeId,
      actorType: 'admin',
      actorId: adminId,
      action: 'admin.trial_extended',
      entity: 'subscription',
      entityId: sub.id,
      reason: reason.trim(),
      before,
      after: { trialEndsAt: newTrialEnd, extraDays },
    });

    return { subscription: sub, audit };
  }

  changeStorePlan(
    adminId: string,
    storeId: string,
    planCode: PlanDefinition['code'],
    reason: string,
  ) {
    this.assertMandatoryReason(reason);
    const store = this.database.getStoreOrThrow(storeId);
    const plan = this.entitlements.getPlan(planCode);
    const sub = this.entitlements.getSubscription(storeId);
    const before = { planCode: sub.planCode, status: sub.status };

    sub.planCode = plan.code;
    sub.status = plan.code === 'free_trial' ? 'trialing' : 'active';
    sub.graceEndsAt = undefined;
    if (store.status === 'suspended' || store.status === 'trial') {
      store.status = plan.code === 'free_trial' ? 'trial' : 'active';
    }

    const audit = this.database.recordAudit({
      storeId,
      actorType: 'admin',
      actorId: adminId,
      action: 'admin.plan_changed',
      entity: 'subscription',
      entityId: sub.id,
      reason: reason.trim(),
      before,
      after: { planCode: sub.planCode, status: sub.status },
    });

    return { subscription: sub, audit };
  }

  applyStoreCredits(adminId: string, storeId: string, creditsPiasters: number, reason: string) {
    this.assertMandatoryReason(reason);
    if (!Number.isInteger(creditsPiasters) || creditsPiasters <= 0) {
      throw new BadRequestException('creditsPiasters must be a positive integer');
    }

    this.database.getStoreOrThrow(storeId);
    const sub = this.entitlements.getSubscription(storeId);
    const before = { creditsPiasters: sub.creditsPiasters };
    sub.creditsPiasters += creditsPiasters;

    const audit = this.database.recordAudit({
      storeId,
      actorType: 'admin',
      actorId: adminId,
      action: 'admin.credits_applied',
      entity: 'subscription',
      entityId: sub.id,
      reason: reason.trim(),
      before,
      after: { creditsPiasters: sub.creditsPiasters },
    });

    return { subscription: sub, audit };
  }

  /**
   * Dynamic plan configuration without code redeployment (FR-ADM-003).
   */
  upsertPlanConfig(adminId: string, plan: PlanDefinition, reason: string) {
    this.assertMandatoryReason(reason);
    const updated = this.entitlements.upsertPlan(plan);
    this.database.recordAudit({
      actorType: 'admin',
      actorId: adminId,
      action: 'admin.plan_config_updated',
      entity: 'plan',
      entityId: plan.code,
      reason: reason.trim(),
      after: updated,
    });
    return updated;
  }

  /**
   * Platform-wide SaaS & Commerce KPIs: active stores, trials, MRR, churn, GMV, orders, WhatsApp usage (FR-ADM-004).
   */
  getPlatformMetrics() {
    let activeStores = 0;
    let trialStores = 0;
    let suspendedStores = 0;
    let closedStores = 0;
    let mrrPiasters = 0;

    for (const store of this.database.db.stores.values()) {
      if (store.status === 'active') activeStores += 1;
      else if (store.status === 'trial') trialStores += 1;
      else if (store.status === 'suspended') suspendedStores += 1;
      else if (store.status === 'closed') closedStores += 1;

      const sub = this.database.db.subscriptions.get(store.id);
      if (sub && sub.status === 'active' && sub.planCode !== 'free_trial') {
        const plan = this.entitlements.getPlan(sub.planCode);
        if (sub.billingCycle === 'annual') {
          mrrPiasters += Math.round(plan.annualPricePiasters / 12);
        } else {
          mrrPiasters += plan.monthlyPricePiasters;
        }
      }
    }

    const totalStores = this.database.db.stores.size;
    const churned = suspendedStores + closedStores;
    const churnRatePercent =
      totalStores > 0 ? Number(((churned / totalStores) * 100).toFixed(2)) : 0;

    let totalOrders = 0;
    let totalGmvPiasters = 0;
    for (const order of this.database.db.orders.values()) {
      if (order.status !== 'cancelled') {
        totalOrders += 1;
        totalGmvPiasters += order.totalPiasters;
      }
    }

    let whatsappMessagesMonth = 0;
    let whatsappExtraCostPiastersMonth = 0;
    for (const conn of this.database.db.waConnections.values()) {
      whatsappMessagesMonth += conn.messagesUsedMonth;
      whatsappExtraCostPiastersMonth += conn.extraCostPiastersMonth;
    }

    return {
      totalStores,
      activeStores,
      trialStores,
      suspendedStores,
      closedStores,
      mrrPiasters,
      churnRatePercent,
      totalOrders,
      totalGmvPiasters,
      whatsappMessagesMonth,
      whatsappExtraCostPiastersMonth,
    };
  }

  /**
   * Content moderation flagging & Acceptable-Use Policy takedown (FR-ADM-006, NFR-LEG-003).
   */
  createModerationFlag(input: { storeId: string; productId?: string; reason: string }): DbModerationFlag {
    this.database.getStoreOrThrow(input.storeId);
    this.assertMandatoryReason(input.reason);
    if (input.productId) {
      this.database.db.assertTenant(input.storeId, this.database.db.products.get(input.productId));
    }

    const flag: DbModerationFlag = {
      id: randomUUID(),
      storeId: input.storeId,
      productId: input.productId,
      reason: input.reason.trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    this.database.db.moderationFlags.set(flag.id, flag);
    return flag;
  }

  listModerationFlags(status?: DbModerationFlag['status']): DbModerationFlag[] {
    const flags = Array.from(this.database.db.moderationFlags.values());
    return status ? flags.filter((f) => f.status === status) : flags;
  }

  resolveModerationFlag(
    adminId: string,
    flagId: string,
    input: { action: 'approve' | 'take_down'; reason: string },
  ) {
    this.assertMandatoryReason(input.reason);
    const flag = this.database.db.moderationFlags.get(flagId);
    if (!flag) {
      throw new NotFoundException(`Moderation flag ${flagId} not found`);
    }

    const store = this.database.getStoreOrThrow(flag.storeId);
    flag.resolvedBy = adminId;
    flag.resolutionNotes = input.reason.trim();

    if (input.action === 'approve') {
      flag.status = 'approved';
    } else {
      flag.status = 'taken_down';
      if (flag.productId) {
        const product = this.database.db.products.get(flag.productId);
        if (product && product.storeId === flag.storeId) {
          product.status = 'archived';
          product.updatedAt = new Date().toISOString();
        }
      } else {
        store.status = 'suspended';
        store.updatedAt = new Date().toISOString();
      }
      this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
    }

    const audit = this.database.recordAudit({
      storeId: flag.storeId,
      actorType: 'admin',
      actorId: adminId,
      action: `admin.moderation.${input.action}`,
      entity: flag.productId ? 'product' : 'store',
      entityId: flag.productId ?? flag.storeId,
      reason: input.reason.trim(),
      after: { flagId: flag.id, status: flag.status },
    });

    return { flag, audit };
  }

  /**
   * Global platform configuration (themes, governorates, trial/grace days, admin IP allowlist) (FR-ADM-007).
   */
  getGlobalConfig() {
    return {
      config: structuredClone(this.database.globalConfig),
      themesCount: CORE_THEMES.length,
      governoratesCount: EGYPTIAN_GOVERNORATES.length,
    };
  }

  updateGlobalConfig(adminId: string, patch: Partial<PlatformGlobalConfig>, reason: string) {
    this.assertMandatoryReason(reason);
    const before = structuredClone(this.database.globalConfig);
    this.database.globalConfig = { ...this.database.globalConfig, ...patch };
    this.database.recordAudit({
      actorType: 'admin',
      actorId: adminId,
      action: 'admin.global_config_updated',
      entity: 'global_config',
      reason: reason.trim(),
      before,
      after: this.database.globalConfig,
    });
    return this.getGlobalConfig();
  }

  /**
   * Subscription payments, failed invoices & refunds management (FR-ADM-011).
   */
  listSubscriptionInvoices(status?: DbSubscriptionInvoice['status']): DbSubscriptionInvoice[] {
    const all = Array.from(this.database.db.subscriptionInvoices.values());
    return status ? all.filter((i) => i.status === status) : all;
  }

  refundSubscriptionInvoice(adminId: string, invoiceId: string, reason: string) {
    this.assertMandatoryReason(reason);
    const invoice = this.database.db.subscriptionInvoices.get(invoiceId);
    if (!invoice) {
      throw new NotFoundException(`Subscription invoice ${invoiceId} not found`);
    }
    if (invoice.status !== 'paid') {
      throw new BadRequestException(`Cannot refund subscription invoice in status '${invoice.status}'`);
    }

    invoice.status = 'refunded';
    const audit = this.database.recordAudit({
      storeId: invoice.storeId,
      actorType: 'admin',
      actorId: adminId,
      action: 'admin.subscription_invoice_refunded',
      entity: 'subscription_invoice',
      entityId: invoice.id,
      reason: reason.trim(),
      after: { status: 'refunded', totalPiasters: invoice.totalPiasters },
    });

    return { invoice, audit };
  }

  // ========================================================
  // Time-Boxed Read-Only Support Impersonation (FR-ADM-005)
  // ========================================================

  createImpersonationSession(
    adminId: string,
    adminEmail: string,
    input: {
      storeId: string;
      reason: string;
      durationMinutes?: number;
    },
  ) {
    this.assertMandatoryReason(input.reason);
    const store = this.database.getStoreOrThrow(input.storeId);
    const duration = input.durationMinutes || 60; // Default 1 hour
    const nowMs = Date.now();
    const expiresAt = new Date(nowMs + duration * 60 * 1000).toISOString();

    const session: DbImpersonationSession = {
      id: `imp_${randomUUID().replace(/-/g, '')}`,
      storeId: store.id,
      staffUserId: adminId,
      staffEmail: adminEmail,
      reason: input.reason.trim(),
      consentGrantedAt: new Date(nowMs).toISOString(),
      expiresAt,
      status: 'active',
    };

    this.database.db.impersonationSessions.set(session.id, session);

    const audit = this.database.recordAudit({
      storeId: store.id,
      actorType: 'admin',
      actorId: adminId,
      action: 'admin.support_impersonation_started',
      entity: 'impersonation_session',
      entityId: session.id,
      reason: input.reason.trim(),
      after: { storeId: store.id, expiresAt, readOnly: true },
    });

    return {
      session,
      dashboardUrl: `https://app.matjary.com/?impersonateToken=${session.id}&readonly=true`,
      audit,
    };
  }

  getImpersonationSession(sessionId: string) {
    const session = this.database.db.impersonationSessions.get(sessionId);
    if (!session) {
      throw new NotFoundException('Impersonation session not found');
    }
    if (session.status !== 'active' || Date.parse(session.expiresAt) <= Date.now()) {
      session.status = 'expired';
      throw new BadRequestException('Impersonation session has expired or been revoked');
    }
    return session;
  }

  revokeImpersonationSession(adminId: string, sessionId: string) {
    const session = this.database.db.impersonationSessions.get(sessionId);
    if (!session) {
      throw new NotFoundException('Impersonation session not found');
    }
    session.status = 'revoked';

    this.database.recordAudit({
      storeId: session.storeId,
      actorType: 'admin',
      actorId: adminId,
      action: 'admin.support_impersonation_revoked',
      entity: 'impersonation_session',
      entityId: session.id,
      after: { status: 'revoked' },
    });

    return { revoked: true, session };
  }

  // ========================================================
  // Support Ticketing & Live Chat Context (FR-ADM-008)
  // ========================================================

  createSupportTicket(
    storeId: string,
    merchantUserId: string,
    merchantPhone: string,
    input: {
      subject: string;
      message: string;
      priority?: DbSupportTicket['priority'];
    },
  ): DbSupportTicket {
    const store = this.database.getStoreOrThrow(storeId);
    if (!input.subject || !input.message) {
      throw new BadRequestException('Subject and message are required for support ticket');
    }

    const ticket: DbSupportTicket = {
      id: `tkt_${randomUUID().slice(0, 8)}`,
      storeId,
      merchantUserId,
      merchantPhone,
      subject: input.subject,
      message: input.message,
      status: 'open',
      priority: input.priority || 'medium',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.database.db.supportTickets.set(ticket.id, ticket);
    return ticket;
  }

  listSupportTickets(status?: string) {
    const tickets = Array.from(this.database.db.supportTickets.values());
    const filtered = status ? tickets.filter((t) => t.status === status) : tickets;

    return filtered.map((t) => {
      const store = this.database.db.stores.get(t.storeId);
      const sub = this.database.db.subscriptions.get(t.storeId);
      return {
        ...t,
        merchantContext: {
          storeName: store?.name,
          subdomain: store?.subdomain,
          planCode: sub?.planCode,
          storeStatus: store?.status,
        },
      };
    });
  }

  updateSupportTicket(adminId: string, ticketId: string, status: DbSupportTicket['status']) {
    const ticket = this.database.db.supportTickets.get(ticketId);
    if (!ticket) throw new NotFoundException('Support ticket not found');

    ticket.status = status;
    ticket.updatedAt = new Date().toISOString();

    this.database.recordAudit({
      storeId: ticket.storeId,
      actorType: 'admin',
      actorId: adminId,
      action: 'admin.support_ticket_updated',
      entity: 'support_ticket',
      entityId: ticket.id,
      after: { status },
    });

    return ticket;
  }

  // ========================================================
  // Platform Announcements to Merchants (FR-ADM-009)
  // ========================================================

  createPlatformAnnouncement(
    adminId: string,
    input: {
      titleAr: string;
      titleEn?: string;
      bodyAr: string;
      bodyEn?: string;
      target?: 'all' | 'trial' | 'active_subscribers';
      type?: 'banner' | 'modal';
      startsAt?: string;
      expiresAt?: string;
    },
  ): DbPlatformAnnouncement {
    const announcement: DbPlatformAnnouncement = {
      id: randomUUID(),
      titleAr: input.titleAr,
      titleEn: input.titleEn,
      bodyAr: input.bodyAr,
      bodyEn: input.bodyEn,
      target: input.target || 'all',
      type: input.type || 'banner',
      active: true,
      startsAt: input.startsAt,
      expiresAt: input.expiresAt,
      createdAt: new Date().toISOString(),
    };

    this.database.db.platformAnnouncements.set(announcement.id, announcement);

    this.database.recordAudit({
      actorType: 'admin',
      actorId: adminId,
      action: 'admin.platform_announcement_created',
      entity: 'platform_announcement',
      entityId: announcement.id,
      after: { titleAr: announcement.titleAr, target: announcement.target },
    });

    return announcement;
  }

  listPlatformAnnouncements(activeOnly = true): DbPlatformAnnouncement[] {
    const all = Array.from(this.database.db.platformAnnouncements.values());
    return activeOnly ? all.filter((a) => a.active) : all;
  }

  listAuditLogs(limit = 100) {
    const cap = Math.max(1, Math.min(500, limit));
    return [...this.database.db.auditLogs].reverse().slice(0, cap);
  }

  private assertMandatoryReason(reason: string | undefined): void {
    if (!reason || reason.trim().length < 3) {
      throw new BadRequestException(
        'Mandatory administrative reason (minimum 3 characters) is required for audit compliance (FR-ADM-002)',
      );
    }
  }
}
