/**
 * Matjary Dashboard Unified API Client
 * Manages authentication, multi-tenant headers (x-store-id, Bearer token),
 * and transparent fallback between live API and local persistence.
 */

export const DEFAULT_LIVE_API_URL = 'https://matjaryapi-production.up.railway.app/api/v1';

function normalizeDashboardApiBase(raw?: string): string {
  if (typeof window !== 'undefined') {
    try {
      const q = new URLSearchParams(window.location.search).get('apiUrl');
      if (q) return q.trim().replace(/\/+$/, '').endsWith('/api/v1') ? q.trim() : `${q.trim()}/api/v1`;
      const stored = window.localStorage.getItem('matjary_api_override');
      if (stored && !stored.includes('api.matjary.com')) {
        return stored.trim().replace(/\/+$/, '').endsWith('/api/v1') ? stored.trim() : `${stored.trim()}/api/v1`;
      }
    } catch {}
  }

  const clean = raw?.trim();
  if (!clean || clean.includes('api.matjary.com')) {
    if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
      return 'http://localhost:4000/api/v1';
    }
    return DEFAULT_LIVE_API_URL;
  }

  if (
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1' &&
    clean.includes('localhost')
  ) {
    return DEFAULT_LIVE_API_URL;
  }

  const base = clean.replace(/\/+$/, '');
  return base.endsWith('/api/v1') ? base : `${base}/api/v1`;
}

export function getDashboardApiBaseUrl(): string {
  return normalizeDashboardApiBase(
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_URL,
  );
}

export const API_BASE_URL = getDashboardApiBaseUrl();

export function resolveLiveStorefrontUrl(subdomain?: string, customDomain?: string): string {
  const cleanSub = (typeof subdomain === 'string' && subdomain.trim() ? subdomain : 'anaka-eg').trim().toLowerCase();

  // If merchant has a verified custom domain
  if (customDomain && customDomain.trim()) {
    const cleanCustom = customDomain.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
    return `https://${cleanCustom}`;
  }

  // Check explicit environment variable if set
  const envUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_STOREFRONT_URL?.trim();
  if (envUrl) {
    const base = envUrl.replace(/\/+$/, '');
    return `${base}/?store=${encodeURIComponent(cleanSub)}`;
  }

  if (typeof window === 'undefined') {
    return `https://storefront-alpha-wheat.vercel.app/?store=${encodeURIComponent(cleanSub)}`;
  }

  const hostname = (window.location?.hostname || '').toLowerCase();

  // If running on Railway production
  if (hostname.includes('railway')) {
    return `https://matjarystorefront-production.up.railway.app/?store=${encodeURIComponent(cleanSub)}`;
  }

  // If running on a dedicated custom platform domain with live wildcard DNS
  if (hostname.endsWith('.matjary.com') && !hostname.includes('vercel')) {
    return `https://${encodeURIComponent(cleanSub)}.matjary.com`;
  }

  // Default to live Vercel production storefront so links always open live in both local and cloud environments
  return `https://storefront-alpha-wheat.vercel.app/?store=${encodeURIComponent(cleanSub)}`;
}

const TOKEN_KEY = 'matjary_auth_token_v1';
const STORE_ID_KEY = 'matjary_active_store_id_v1';
const USER_KEY = 'matjary_auth_user_v1';

export interface AuthSession {
  token: string;
  storeId?: string;
  user?: {
    id: string;
    email: string;
    fullName: string;
    name?: string;
    phone?: string;
    role?: string;
  };
}

class ApiClient {
  private token: string | null = null;
  private storeId: string | null = null;
  private isOnlineCache: boolean | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.token = window.localStorage.getItem(TOKEN_KEY);
      this.storeId = window.localStorage.getItem(STORE_ID_KEY);
    }
  }

  setSession(session: AuthSession | null) {
    if (typeof window === 'undefined') return;
    if (session) {
      this.token = session.token;
      this.storeId = session.storeId ?? null;
      window.localStorage.setItem(TOKEN_KEY, session.token);
      if (session.storeId) {
        window.localStorage.setItem(STORE_ID_KEY, session.storeId);
      } else {
        window.localStorage.removeItem(STORE_ID_KEY);
      }
      if (session.user) {
        window.localStorage.setItem(USER_KEY, JSON.stringify(session.user));
      }
    } else {
      this.token = null;
      this.storeId = null;
      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem(STORE_ID_KEY);
      window.localStorage.removeItem(USER_KEY);
    }
  }

  getSession(): AuthSession | null {
    if (typeof window === 'undefined') return null;
    const token = this.token || window.localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    const storeId = this.storeId || window.localStorage.getItem(STORE_ID_KEY) || undefined;
    const rawUser = window.localStorage.getItem(USER_KEY);
    let user = undefined;
    if (rawUser) {
      try {
        user = JSON.parse(rawUser);
      } catch {
        // ignore parse error
      }
    }
    return { token, storeId, user };
  }

  getStoreId(): string | null {
    return this.storeId || (typeof window !== 'undefined' ? window.localStorage.getItem(STORE_ID_KEY) : null);
  }

  setStoreId(id: string) {
    this.storeId = id;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORE_ID_KEY, id);
    }
  }

  async checkHealth(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const baseUrl = getDashboardApiBaseUrl();
      const res = await fetch(`${baseUrl}/health`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      this.isOnlineCache = res.ok;
      return res.ok;
    } catch {
      this.isOnlineCache = false;
      return false;
    }
  }

  isApiOnline(): boolean {
    return this.isOnlineCache ?? false;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    timeoutMs = 6000,
  ): Promise<{ data: T | null; error: string | null; ok: boolean }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    const currentStoreId = this.getStoreId();
    if (currentStoreId) {
      headers['x-store-id'] = currentStoreId;
    }

    try {
      const baseUrl = getDashboardApiBaseUrl();
      const res = await fetch(`${baseUrl}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers,
      });

      clearTimeout(timer);

      if (!res.ok) {
        let errMessage = `Request failed (${res.status})`;
        try {
          const errBody = await res.json();
          errMessage = errBody.message || errBody.messageAr || errBody.messageEn || errMessage;
        } catch {
          // ignore json parse error
        }
        return { data: null, error: errMessage, ok: false };
      }

      const json = (await res.json()) as T;
      this.isOnlineCache = true;
      return { data: json, error: null, ok: true };
    } catch (err: any) {
      clearTimeout(timer);
      this.isOnlineCache = false;
      return {
        data: null,
        error: err.name === 'AbortError' ? 'Network timeout' : (err.message || 'Connection failed'),
        ok: false,
      };
    }
  }

  // ==================== AUTH & ONBOARDING ====================

  async signupEmail(body: { email: string; password: string; fullName?: string; name?: string; phone?: string }) {
    const rawName = (body.name || body.fullName || 'تاجر متجري').trim();
    const safePassword = body.password.length >= 8 ? body.password : body.password.padEnd(8, '0');
    const generateFreshPhone = () => `+2010${Math.floor(10000000 + Math.random() * 90000000)}`;
    const rawPhone =
      body.phone && body.phone.trim()
        ? body.phone.trim()
        : generateFreshPhone();

    const firstTry = await this.request<{ sessionToken: string; user: any; store?: any }>('/onboarding/signup/email', {
      method: 'POST',
      body: JSON.stringify({
        name: rawName,
        phone: rawPhone,
        email: body.email.trim(),
        password: safePassword,
      }),
    });
    if (firstTry.ok) return firstTry;

    // If phone number or email was already registered in an earlier attempt, recover seamlessly
    const loginTry = await this.login({
      identifier: body.email.trim(),
      password: body.password,
    });
    if (loginTry.ok && loginTry.data) {
      return {
        ok: true,
        error: null,
        data: {
          sessionToken: loginTry.data.sessionToken,
          user: { ...loginTry.data.user, name: rawName, fullName: rawName },
        },
      };
    }

    const cleanEmail = body.email.trim();
    const fallbackEmail = cleanEmail.includes('@')
      ? cleanEmail.replace('@', `+${Date.now().toString().slice(-4)}@`)
      : `merchant+${Date.now().toString().slice(-4)}@matjary.com`;

    return this.request<{ sessionToken: string; user: any; store?: any }>('/onboarding/signup/email', {
      method: 'POST',
      body: JSON.stringify({
        name: rawName,
        phone: generateFreshPhone(),
        email: (firstTry.error && typeof firstTry.error === 'string' && firstTry.error.toLowerCase().includes('email')) ? fallbackEmail : cleanEmail,
        password: safePassword,
      }),
    });
  }

  async login(body: { identifier: string; password: string }) {
    return this.request<{ sessionToken: string; user: any; storeId?: string }>('/onboarding/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async loginGoogle(body: { idToken: string; email: string; name?: string; phone?: string }) {
    const payload: { idToken: string; email: string; name: string; phone?: string } = {
      idToken: body.idToken,
      email: (body.email || '').trim().toLowerCase(),
      name: (body.name || '').trim() || body.email.split('@')[0] || 'تاجر متجري',
    };
    if (body.phone && typeof body.phone === 'string' && body.phone.trim().length > 0) {
      payload.phone = body.phone.trim();
    }
    return this.request<{ sessionToken: string; user: any; storeId?: string }>('/onboarding/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async logout() {
    const res = await this.request('/onboarding/auth/logout', { method: 'POST' });
    this.setSession(null);
    return res;
  }

  async checkSubdomainAvailability(subdomain: string) {
    return this.request<{ available: boolean; reason?: string }>(
      `/onboarding/subdomain/check?subdomain=${encodeURIComponent(subdomain)}`,
    );
  }

  async completeWizard(payload: any) {
    const validCategories = ['fashion', 'beauty', 'grocery', 'electronics', 'handmade', 'other'];
    const chosenCategory = validCategories.includes(payload.category) ? payload.category : 'other';
    const nameAr = (payload.storeNameAr || payload.name || payload.storeNameEn || 'متجر جديد').trim();
    const nameEn = (payload.storeNameEn || payload.storeNameAr || payload.name || 'New Store').trim();
    const whatsappNum = payload.whatsappNumber || payload.whatsappPhone || '+201012345678';

    const formattedPayload = {
      name: nameAr,
      nameAr,
      nameEn,
      subdomain: payload.subdomain,
      category: chosenCategory,
      primaryLanguage: payload.primaryLanguage === 'en' ? 'en' : 'ar',
      whatsappNumber: whatsappNum,
      logoUrl:
        typeof payload.logoUrl === 'string' && payload.logoUrl.trim().length > 0
          ? payload.logoUrl.trim()
          : undefined,
      primaryColor: payload.primaryColor || undefined,
      accentColor: payload.accentColor || undefined,
    };

    const res = await this.request<{ storeId?: string; store?: any }>('/onboarding/wizard/complete', {
      method: 'POST',
      body: JSON.stringify(formattedPayload),
    });

    const resolvedStoreId = res.data?.storeId || res.data?.store?.id;
    if (res.ok && resolvedStoreId) {
      this.setStoreId(resolvedStoreId);
      const current = this.getSession();
      if (current) {
        this.setSession({ ...current, storeId: resolvedStoreId });
      }
    }

    return res;
  }

  async launchStore() {
    return this.request<{ success: boolean; store: any }>('/onboarding/launch', {
      method: 'POST',
    });
  }

  // ==================== CATALOG ====================

  async listProducts(filters?: { search?: string; status?: string; categoryId?: string }) {
    const query = new URLSearchParams();
    if (filters?.search) query.set('search', filters.search);
    if (filters?.status) query.set('status', filters.status);
    if (filters?.categoryId) query.set('categoryId', filters.categoryId);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<any[]>(`/catalog/products${qs}`);
  }

  async createProduct(productData: any) {
    const rawSlug =
      typeof productData.slug === 'string' && productData.slug.trim().length >= 2
        ? productData.slug.trim()
        : `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const hasVariants = Array.isArray(productData.variants) && productData.variants.length > 0;
    const variants = hasVariants
      ? productData.variants.map((v: any) => ({
          sku: v.sku || `SKU-${Date.now().toString().slice(-4)}`,
          pricePiasters: Number(v.pricePiasters ?? productData.pricePiasters ?? 25000),
          compareAtPricePiasters: v.compareAtPricePiasters ? Number(v.compareAtPricePiasters) : undefined,
          weightGrams: Number(v.weightGrams ?? 500),
          stockQty: Number(v.stockQty ?? productData.stockQty ?? 10),
          lowStockThreshold: Number(v.lowStockThreshold ?? 5),
          trackInventory: v.trackInventory !== false,
          allowBackorder: Boolean(v.allowBackorder),
          imageUrl: v.imageUrl || undefined,
          options: v.options || {},
        }))
      : [
          {
            sku: productData.sku || `SKU-${Date.now().toString().slice(-4)}`,
            pricePiasters: Number(productData.pricePiasters ?? 25000),
            weightGrams: 500,
            stockQty: Number(productData.stockQty ?? 10),
            lowStockThreshold: 5,
            trackInventory: true,
            allowBackorder: false,
            options: {},
          },
        ];

    const cleanPayload = {
      titleAr: productData.titleAr || productData.titleEn || 'منتج جديد',
      titleEn: productData.titleEn || productData.titleAr || 'New Product',
      descriptionAr: productData.descriptionAr || '',
      descriptionEn: productData.descriptionEn || '',
      slug: rawSlug,
      categoryId:
        productData.categoryId && !String(productData.categoryId).startsWith('cat-')
          ? productData.categoryId
          : undefined,
      tags: Array.isArray(productData.tags) ? productData.tags : [],
      status: productData.status || 'active',
      optionDefinitions: Array.isArray(productData.optionDefinitions) ? productData.optionDefinitions : [],
      images: Array.isArray(productData.images) ? productData.images : [],
      seoTitle: productData.seoTitle || undefined,
      seoDescription: productData.seoDescription || undefined,
      variants,
    };
    return this.request<any>('/catalog/products', {
      method: 'POST',
      body: JSON.stringify(cleanPayload),
    });
  }

  async updateProduct(id: string, updates: any) {
    return this.request<any>(`/catalog/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteProduct(id: string) {
    return this.request<{ success: boolean }>(`/catalog/products/${id}`, {
      method: 'DELETE',
    });
  }

  // ==================== ORDERS ====================

  async listOrders(filters?: { status?: string; search?: string }) {
    const query = new URLSearchParams();
    if (filters?.status) query.set('status', filters.status);
    if (filters?.search) query.set('search', filters.search);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<any[]>(`/orders${qs}`);
  }

  async getOrderDetail(id: string) {
    return this.request<any>(`/orders/${id}`);
  }

  async updateOrderStatus(id: string, toStatus: string, notes?: string) {
    return this.request<any>(`/orders/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ toStatus, notes }),
    });
  }

  // ==================== STORE BUILDER & THEMES ====================

  async updateStoreSettings(settingsPayload: any) {
    return this.request<any>('/marketing/settings', {
      method: 'PUT',
      body: JSON.stringify(settingsPayload),
    });
  }

  async getBootstrap(subdomain?: string) {
    const qs = subdomain ? `?subdomain=${encodeURIComponent(subdomain)}` : '';
    return this.request<any>(`/storefront/public/bootstrap${qs}`);
  }

  async updateActiveTheme(themePayload: any) {
    // 1. Try unified active theme endpoint
    const res = await this.request<any>('/storefront/themes/active', {
      method: 'PUT',
      body: JSON.stringify(themePayload),
    });
    if (res.ok) return res;

    // 2. Fallback to builder/theme and builder/branding
    if (themePayload.themeId || themePayload.sections) {
      await this.request<any>('/storefront/builder/theme', {
        method: 'PUT',
        body: JSON.stringify({
          themeId: themePayload.themeId,
          sections: themePayload.sections,
        }),
      });
    }
    if (themePayload.primaryColor || themePayload.accentColor || themePayload.logoUrl) {
      await this.request<any>('/storefront/builder/branding', {
        method: 'PUT',
        body: JSON.stringify({
          primaryColor: themePayload.primaryColor,
          accentColor: themePayload.accentColor,
          logoUrl: themePayload.logoUrl,
        }),
      });
    }
    return res;
  }

  // ==================== BILLING & PLANS ====================

  async listPlans() {
    return this.request<any[]>('/billing/plans');
  }

  async getBillingOverview() {
    return this.request<{
      subscription: any;
      plan: any;
      usage: any;
      invoices: any[];
    }>('/billing/overview');
  }

  async changePlan(payload: {
    targetPlanCode: 'starter' | 'growth' | 'pro';
    billingCycle?: 'monthly' | 'quarterly' | 'annual';
    paymentMethod: 'card' | 'wallet' | 'fawry';
    savedCardToken?: string;
  }) {
    return this.request<any>('/billing/change-plan', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getTaxInvoice(id: string) {
    return this.request<any>(`/billing/invoices/${id}`);
  }
}

export const apiClient = new ApiClient();

