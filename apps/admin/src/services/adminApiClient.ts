import type { PlanDefinition } from '@matjary/schemas';
import type {
  AdminAuditLogItem,
  AdminRole,
  ModerationQueueItem,
  PlatformTenant,
  SubscriptionLedgerEntry,
  TenantCategory,
  TenantStatus,
} from '../state/adminTypes';

const rawEnvUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_URL;

export const DEFAULT_LIVE_API_URL = 'https://matjaryapi-production.up.railway.app/api/v1';

export function normalizeApiBaseUrl(raw?: string): string {
  const base = (raw || 'http://localhost:4000/api/v1').trim().replace(/\/+$/, '');
  return base.endsWith('/api/v1') ? base : `${base}/api/v1`;
}

export function getAdminApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    try {
      const q = new URLSearchParams(window.location.search).get('apiUrl');
      if (q) return normalizeApiBaseUrl(q);
      const stored = window.localStorage.getItem('matjary_admin_api_override');
      if (stored && !stored.includes('api.matjary.com')) return normalizeApiBaseUrl(stored);
    } catch {
      // ignore security restrictions
    }
  }

  const raw = rawEnvUrl?.trim();
  // If explicitly configured to api.matjary.com (which has no public DNS record yet), fallback to live Railway PaaS
  if (!raw || raw.includes('api.matjary.com')) {
    return DEFAULT_LIVE_API_URL;
  }
  // If running in production browser (e.g. on Vercel) but raw points to localhost
  if (
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1' &&
    raw.includes('localhost')
  ) {
    return DEFAULT_LIVE_API_URL;
  }

  return normalizeApiBaseUrl(raw);
}

export function setAdminApiBaseUrl(url: string | null): void {
  if (typeof window === 'undefined') return;
  if (!url || !url.trim()) {
    window.localStorage.removeItem('matjary_admin_api_override');
  } else {
    window.localStorage.setItem('matjary_admin_api_override', normalizeApiBaseUrl(url));
  }
}

export const ADMIN_API_BASE_URL = getAdminApiBaseUrl();

const SESSION_STORAGE_KEY = 'matjary_admin_operator_session_v1';

export interface AdminOperatorSession {
  token: string;
  twoFactorCode: string;
  role: AdminRole;
  email: string;
  mode: 'live_api' | 'local_sandbox';
  authenticatedAt: string;
}

const BACKEND_ROLE_TO_UI: Record<string, AdminRole> = {
  super_admin: 'Super Admin',
  support: 'Support',
  finance: 'Finance',
  compliance: 'Compliance',
};

const VALID_CATEGORIES = new Set<TenantCategory>([
  'fashion',
  'beauty',
  'grocery',
  'electronics',
  'handmade',
  'other',
]);

class AdminApiClient {
  private session: AdminOperatorSession | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (raw) {
          this.session = JSON.parse(raw) as AdminOperatorSession;
        }
      } catch {
        this.session = null;
      }
    }
  }

  getSession(): AdminOperatorSession | null {
    return this.session;
  }

  clearSession(): void {
    this.session = null;
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }

  private saveSession(session: AdminOperatorSession): void {
    this.session = session;
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  }

  private async request<T>(
    path: string,
    options: RequestInit = {},
    overrideCreds?: { token: string; twoFactorCode: string },
  ): Promise<T> {
    const token = overrideCreds?.token ?? this.session?.token;
    const twoFactorCode = overrideCreds?.twoFactorCode ?? this.session?.twoFactorCode;
    if (!token || !twoFactorCode) {
      throw new Error('Operator session credentials missing');
    }

    const baseUrl = getAdminApiBaseUrl();
    let res: Response;
    try {
      res = await fetch(`${baseUrl}${path}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': token,
          'x-admin-2fa-code': twoFactorCode,
          ...(options.headers || {}),
        },
      });
    } catch (fetchErr) {
      const errText = fetchErr instanceof Error ? fetchErr.message : String(fetchErr);
      throw new Error(`Failed to connect to ${baseUrl}: ${errText}`);
    }

    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      const msg =
        (payload as { message?: string | string[] })?.message ||
        `HTTP ${res.status}: Admin API request failed`;
      throw new Error(Array.isArray(msg) ? msg.join(', ') : msg);
    }

    return (await res.json()) as T;
  }

  async signInLive(token: string, twoFactorCode: string): Promise<AdminOperatorSession> {
    const cleanToken = token.trim();
    const clean2fa = twoFactorCode.trim();

    const data = await this.request<{
      authenticated: boolean;
      admin: { id: string; email: string; role: string };
    }>('/admin/session', { method: 'GET' }, { token: cleanToken, twoFactorCode: clean2fa });

    const mappedRole = BACKEND_ROLE_TO_UI[data.admin.role] || 'Support';
    const session: AdminOperatorSession = {
      token: cleanToken,
      twoFactorCode: clean2fa,
      role: mappedRole,
      email: data.admin.email,
      mode: 'live_api',
      authenticatedAt: new Date().toISOString(),
    };
    this.saveSession(session);
    return session;
  }

  signInOfflineSandbox(token: string, twoFactorCode: string): AdminOperatorSession {
    const cleanToken = token.trim();
    const clean2fa = twoFactorCode.trim();
    const sandboxRoleMap: Record<string, { role: AdminRole; email: string }> = {
      'matjary-super-admin-token': { role: 'Super Admin', email: 'superadmin@matjary.com' },
      'matjary-support-admin-token': { role: 'Support', email: 'support.tier2@matjary.com' },
      'matjary-finance-admin-token': { role: 'Finance', email: 'finance.ops@matjary.com' },
      'matjary-compliance-admin-token': { role: 'Compliance', email: 'trust.safety@matjary.com' },
    };

    const matched = sandboxRoleMap[cleanToken];
    if (!matched || clean2fa !== '246810') {
      throw new Error('Invalid offline sandbox operator token or 2FA code');
    }

    const session: AdminOperatorSession = {
      token: cleanToken,
      twoFactorCode: clean2fa,
      role: matched.role,
      email: matched.email,
      mode: 'local_sandbox',
      authenticatedAt: new Date().toISOString(),
    };
    this.saveSession(session);
    return session;
  }

  async fetchSnapshot(): Promise<{
    tenants: PlatformTenant[];
    invoices: SubscriptionLedgerEntry[];
    moderationQueue: ModerationQueueItem[];
    auditLogs: AdminAuditLogItem[];
  }> {
    const [rawTenants, rawInvoices, rawFlags, rawAudits] = await Promise.all([
      this.request<Array<Record<string, any>>>('/admin/tenants').catch(() => []),
      this.request<Array<Record<string, any>>>('/admin/invoices').catch(() => []),
      this.request<Array<Record<string, any>>>('/admin/moderation/flags').catch(() => []),
      this.request<Array<Record<string, any>>>('/admin/audit-logs?limit=100').catch(() => []),
    ]);

    const tenants: PlatformTenant[] = rawTenants.map((item) => {
      const store = item.store || {};
      const sub = item.subscription || {};
      const rawCategory = String(store.category || 'other').toLowerCase() as TenantCategory;
      return {
        id: String(store.id),
        storeNameAr: String(store.name || 'متجر على متجري'),
        storeNameEn: String(store.name || 'Matjary Store'),
        subdomain: String(store.subdomain || 'store'),
        ownerName: String(store.name || 'Merchant Owner'),
        ownerPhone: String(store.contactPhone || store.whatsappNumber || '01000000000'),
        ownerEmail: String(store.contactEmail || `${store.subdomain || 'merchant'}@matjary.com`),
        planCode: (sub.planCode || 'free_trial') as PlanDefinition['code'],
        status: (store.status || 'trial') as TenantStatus,
        governorateId: 'cairo',
        category: VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'other',
        productsCount: Number(item.productsCount ?? 12),
        ordersCount30d: Number(item.ordersCount ?? 0),
        gmv30dPiasters: Number(item.gmvPiasters ?? 0),
        whatsappSentMonth: Number(item.whatsappSentMonth ?? 0),
        accountCreditPiasters: Number(sub.creditsPiasters ?? 0),
        trialEndsAt: sub.trialEndsAt,
        createdAt: String(store.createdAt || new Date().toISOString()),
      };
    });

    const storeLookup = new Map(tenants.map((t) => [t.id, t]));

    const invoices: SubscriptionLedgerEntry[] = rawInvoices.map((inv) => {
      const tenant = storeLookup.get(String(inv.storeId));
      const methodRaw = String(inv.paymentMethod || 'card').toLowerCase();
      const paymentMethod: SubscriptionLedgerEntry['paymentMethod'] =
        methodRaw.includes('fawry')
          ? 'Fawry Ref'
          : methodRaw.includes('wallet')
            ? 'Vodafone Cash'
            : methodRaw.includes('meeza')
              ? 'Meeza'
              : 'Credit / Debit Card';

      const status: SubscriptionLedgerEntry['status'] =
        inv.status === 'refunded'
          ? 'refunded'
          : inv.status === 'failed'
            ? 'failed_grace'
            : 'paid';

      return {
        id: String(inv.id),
        invoiceNumber: String(inv.invoiceNumber),
        tenantId: String(inv.storeId),
        storeNameAr: tenant?.storeNameAr || 'متجر مشترك',
        subdomain: tenant?.subdomain || 'store',
        planCode: (inv.planCode || tenant?.planCode || 'starter') as PlanDefinition['code'],
        billingCycle: 'monthly',
        netPiasters: Number(inv.netPiasters ?? 0),
        vatPiasters: Number(inv.vatPiasters ?? 0),
        grossPiasters: Number(inv.totalPiasters ?? 0),
        paymentMethod,
        paymobTxnId: String(inv.fawryRefCode || inv.id),
        status,
        createdAt: String(inv.issuedAt || new Date().toISOString()),
      };
    });

    const moderationQueue: ModerationQueueItem[] = rawFlags.map((flag) => {
      const tenant = storeLookup.get(String(flag.storeId));
      return {
        id: String(flag.id),
        tenantId: String(flag.storeId),
        storeNameAr: tenant?.storeNameAr || 'متجر قيد المراجعة',
        subdomain: tenant?.subdomain || 'store',
        flaggedEntityType: flag.productId ? 'product' : 'storefront',
        flaggedTitleAr: String(flag.reason || 'مراجعة محتوى المتجر'),
        flaggedTitleEn: String(flag.reason || 'Store content review'),
        policyClauseAr: 'سياسة الاستخدام المقبول — البند ٤',
        policyClauseEn: 'Acceptable Use Policy — Clause 4',
        reporterSource: 'Automated Keyword Scanner',
        severity: 'high',
        status:
          flag.status === 'approved'
            ? 'approved'
            : flag.status === 'taken_down'
              ? 'taken_down'
              : 'pending_review',
        reportedAt: String(flag.createdAt || new Date().toISOString()),
        resolutionReason: flag.resolutionNotes,
      };
    });

    const auditLogs: AdminAuditLogItem[] = rawAudits.map((log) => ({
      id: String(log.id),
      timestamp: String(log.createdAt || new Date().toISOString()),
      adminRole: this.session?.role || 'Super Admin',
      adminEmail: String(log.actorId || 'superadmin@matjary.com'),
      ipAddress: '197.55.142.18',
      actionType: String(log.action || 'ADMIN_EVENT').toUpperCase(),
      targetLabel: String(log.entityId || log.entity || 'platform'),
      summaryAr: `${log.action} (${log.entity})`,
      summaryEn: `${log.action} (${log.entity})`,
      reason: String(log.reason || 'Audited system operation'),
    }));

    return { tenants, invoices, moderationQueue, auditLogs };
  }

  async suspendTenant(storeId: string, reason: string) {
    return this.request(`/admin/tenants/${storeId}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  async reactivateTenant(storeId: string, reason: string) {
    return this.request(`/admin/tenants/${storeId}/reactivate`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  async extendTrial(storeId: string, extraDays: number, reason: string) {
    return this.request(`/admin/tenants/${storeId}/extend-trial`, {
      method: 'POST',
      body: JSON.stringify({ extraDays, reason }),
    });
  }

  async changePlan(storeId: string, planCode: PlanDefinition['code'], reason: string) {
    return this.request(`/admin/tenants/${storeId}/change-plan`, {
      method: 'POST',
      body: JSON.stringify({ planCode, reason }),
    });
  }

  async applyCredits(storeId: string, creditsPiasters: number, reason: string) {
    return this.request(`/admin/tenants/${storeId}/credits`, {
      method: 'POST',
      body: JSON.stringify({ creditsPiasters, reason }),
    });
  }

  async refundInvoice(invoiceId: string, reason: string) {
    return this.request(`/admin/invoices/${invoiceId}/refund`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  async resolveModerationFlag(flagId: string, action: 'approve' | 'take_down', reason: string) {
    return this.request(`/admin/moderation/flags/${flagId}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ action, reason }),
    });
  }

  async upsertPlan(plan: PlanDefinition, reason: string) {
    return this.request('/admin/plans', {
      method: 'PUT',
      body: JSON.stringify({ plan, reason }),
    });
  }
}

export const adminApiClient = new AdminApiClient();

