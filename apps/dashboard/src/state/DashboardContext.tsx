import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { getLocaleDirection, type SupportedLocale } from '@matjary/i18n';
import { calculateVatPiasters, formatEgp } from '@matjary/money';
import { normalizeEgyptianPhone } from '@matjary/eg-geo';
import { DEFAULT_PLANS, type PlanDefinition } from '@matjary/schemas';
import type { StockAdjustmentReasons } from '@matjary/schemas';
import { apiClient, type AuthSession } from '../services/apiClient';
import type {
  AppNotification,
  AuditLogEntry,
  CustomRoleItem,
  DashboardCategory,
  DashboardCustomer,
  DashboardOrder,
  DashboardProduct,
  DashboardSection,
  DiscountCodeItem,
  NavMenuItem,
  ShippingZoneRule,
  StaffMember,
  StockMovementRecord,
  StoreSettingsState,
  StoreStaticPage,
  SubscriptionInvoice,
  WhatsAppOptOutEntry,
  WhatsAppTemplateItem,
} from './types';
import {
  INITIAL_AUDIT_LOG,
  INITIAL_CATEGORIES,
  INITIAL_CUSTOM_ROLES,
  INITIAL_CUSTOMERS,
  INITIAL_DISCOUNTS,
  INITIAL_FOOTER_MENU,
  INITIAL_HEADER_MENU,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SHIPPING_ZONES,
  INITIAL_STAFF,
  INITIAL_STATIC_PAGES,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_STORE_SETTINGS,
  INITIAL_SUBSCRIPTION_INVOICES,
  INITIAL_WHATSAPP_OPTOUTS,
  INITIAL_WHATSAPP_TEMPLATES,
} from './seedData';

export interface TrackingPixelsState {
  metaPixelId: string;
  metaCapiAccessToken: string;
  ga4MeasurementId: string;
  googleAdsId: string;
  tiktokPixelId: string;
  snapchatPixelId: string;
}

export interface NotificationChannelPrefs {
  newOrder: { push: boolean; email: boolean; whatsapp: boolean };
  instapayReceipt: { push: boolean; email: boolean; whatsapp: boolean };
  lowStock: { push: boolean; email: boolean; whatsapp: boolean };
  dailySummary: { push: boolean; email: boolean; whatsapp: boolean };
  billingAlerts: { push: boolean; email: boolean; whatsapp: boolean };
}

interface DashboardContextValue {
  locale: SupportedLocale;
  setLocale: (loc: SupportedLocale) => void;
  isRtl: boolean;
  tr: (ar: string, en: string) => string;
  activeSection: DashboardSection;
  setActiveSection: (sec: DashboardSection) => void;
  toast: string | null;
  showToast: (ar: string, en: string) => void;
  products: DashboardProduct[];
  setProducts: Dispatch<SetStateAction<DashboardProduct[]>>;
  categories: DashboardCategory[];
  setCategories: Dispatch<SetStateAction<DashboardCategory[]>>;
  stockMovements: StockMovementRecord[];
  adjustVariantStock: (
    variantId: string,
    delta: number,
    reason: (typeof StockAdjustmentReasons)[number] | 'order_placed' | 'order_restocked',
    notes: string,
    actor?: string,
  ) => void;
  orders: DashboardOrder[];
  setOrders: Dispatch<SetStateAction<DashboardOrder[]>>;
  customers: DashboardCustomer[];
  setCustomers: Dispatch<SetStateAction<DashboardCustomer[]>>;
  upsertCustomerByPhone: (input: {
    rawPhone: string;
    fullName: string;
    email?: string;
    governorateId: string;
    cityId: string;
    whatsappConsent?: boolean;
  }) => { customer: DashboardCustomer; deduplicated: boolean } | null;
  shippingZones: ShippingZoneRule[];
  setShippingZones: Dispatch<SetStateAction<ShippingZoneRule[]>>;
  whatsappTemplates: WhatsAppTemplateItem[];
  setWhatsappTemplates: Dispatch<SetStateAction<WhatsAppTemplateItem[]>>;
  whatsappOptOuts: WhatsAppOptOutEntry[];
  setWhatsappOptOuts: Dispatch<SetStateAction<WhatsAppOptOutEntry[]>>;
  discounts: DiscountCodeItem[];
  setDiscounts: Dispatch<SetStateAction<DiscountCodeItem[]>>;
  pixels: TrackingPixelsState;
  setPixels: Dispatch<SetStateAction<TrackingPixelsState>>;
  staticPages: StoreStaticPage[];
  setStaticPages: Dispatch<SetStateAction<StoreStaticPage[]>>;
  headerMenu: NavMenuItem[];
  setHeaderMenu: Dispatch<SetStateAction<NavMenuItem[]>>;
  footerMenu: NavMenuItem[];
  setFooterMenu: Dispatch<SetStateAction<NavMenuItem[]>>;
  staff: StaffMember[];
  setStaff: Dispatch<SetStateAction<StaffMember[]>>;
  customRoles: CustomRoleItem[];
  setCustomRoles: Dispatch<SetStateAction<CustomRoleItem[]>>;
  auditLog: AuditLogEntry[];
  appendAuditLog: (actionAr: string, actionEn: string, module: string, actor?: string, role?: string) => void;
  subscriptionInvoices: SubscriptionInvoice[];
  setSubscriptionInvoices: Dispatch<SetStateAction<SubscriptionInvoice[]>>;
  notifications: AppNotification[];
  setNotifications: Dispatch<SetStateAction<AppNotification[]>>;
  notificationPrefs: NotificationChannelPrefs;
  setNotificationPrefs: Dispatch<SetStateAction<NotificationChannelPrefs>>;
  storeSettings: StoreSettingsState;
  updateStoreSettings: (patch: Partial<StoreSettingsState>) => void;
  checklistSteps: Record<string, boolean>;
  toggleChecklistStep: (stepId: string) => void;
  simulateNewOrderPush: () => void;

  // Live API & Session state
  session: AuthSession | null;
  setSession: (sess: AuthSession | null) => void;
  isApiOnline: boolean;
  syncWithApi: () => Promise<void>;
  createProductInApi: (data: any) => Promise<boolean>;
  updateProductInApi: (id: string, updates: any) => Promise<boolean>;
  deleteProductInApi: (id: string) => Promise<boolean>;
  updateOrderStatusInApi: (id: string, toStatus: string, notes?: string) => Promise<boolean>;
  updateStoreSettingsInApi: (patch: Partial<StoreSettingsState>) => Promise<boolean>;
  changePlanInApi: (
    targetPlanCode: 'starter' | 'growth' | 'pro',
    billingCycle?: 'monthly' | 'annual',
    paymentMethod?: 'card' | 'wallet' | 'fawry',
  ) => Promise<boolean>;
  planGateModalOpen: boolean;
  setPlanGateModalOpen: (open: boolean) => void;
  planGateReason: string;
  triggerPlanUpgrade: (reason?: string) => void;
  currentPlanLimits: PlanDefinition['limits'];
  isPlanExpired: boolean;
  isGuestMode: boolean;
  setIsGuestMode: (guest: boolean) => void;
  logout: () => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<SupportedLocale>('ar');
  const [activeSection, setActiveSection] = useState<DashboardSection>('home');
  const [toast, setToast] = useState<string | null>(null);

  const [products, setProducts] = useState<DashboardProduct[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<DashboardCategory[]>(INITIAL_CATEGORIES);
  const [stockMovements, setStockMovements] = useState<StockMovementRecord[]>(INITIAL_STOCK_MOVEMENTS);
  const [orders, setOrders] = useState<DashboardOrder[]>(INITIAL_ORDERS);
  const [customers, setCustomers] = useState<DashboardCustomer[]>(INITIAL_CUSTOMERS);
  const [shippingZones, setShippingZones] = useState<ShippingZoneRule[]>(INITIAL_SHIPPING_ZONES);
  const [whatsappTemplates, setWhatsappTemplates] =
    useState<WhatsAppTemplateItem[]>(INITIAL_WHATSAPP_TEMPLATES);
  const [whatsappOptOuts, setWhatsappOptOuts] =
    useState<WhatsAppOptOutEntry[]>(INITIAL_WHATSAPP_OPTOUTS);
  const [discounts, setDiscounts] = useState<DiscountCodeItem[]>(INITIAL_DISCOUNTS);
  const [pixels, setPixels] = useState<TrackingPixelsState>({
    metaPixelId: '108449201948271',
    metaCapiAccessToken: 'EAAGm0PX4ZCpsBO7x9K2m...',
    ga4MeasurementId: 'G-EG9402MNK1',
    googleAdsId: 'AW-882910442',
    tiktokPixelId: 'C9N481RC77U2819',
    snapchatPixelId: '',
  });
  const [staticPages, setStaticPages] = useState<StoreStaticPage[]>(INITIAL_STATIC_PAGES);
  const [headerMenu, setHeaderMenu] = useState<NavMenuItem[]>(INITIAL_HEADER_MENU);
  const [footerMenu, setFooterMenu] = useState<NavMenuItem[]>(INITIAL_FOOTER_MENU);
  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);
  const [customRoles, setCustomRoles] = useState<CustomRoleItem[]>(INITIAL_CUSTOM_ROLES);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOG);
  const [subscriptionInvoices, setSubscriptionInvoices] =
    useState<SubscriptionInvoice[]>(INITIAL_SUBSCRIPTION_INVOICES);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationChannelPrefs>({
    newOrder: { push: true, email: true, whatsapp: true },
    instapayReceipt: { push: true, email: true, whatsapp: true },
    lowStock: { push: true, email: true, whatsapp: false },
    dailySummary: { push: false, email: true, whatsapp: false },
    billingAlerts: { push: true, email: true, whatsapp: true },
  });
  const [storeSettings, setStoreSettings] = useState<StoreSettingsState>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('matjary_store_settings');
        if (stored) {
          const parsed = JSON.parse(stored);
          return { ...INITIAL_STORE_SETTINGS, ...parsed };
        }
      } catch (err) {
        // ignore
      }
    }
    return INITIAL_STORE_SETTINGS;
  });
  const [checklistSteps, setChecklistSteps] = useState<Record<string, boolean>>({
    step_product: true,
    step_theme: true,
    step_shipping: true,
    step_payments: true,
    step_whatsapp: false,
    step_launch: false,
  });

  const [session, setSessionState] = useState<AuthSession | null>(() => apiClient.getSession());
  const [isGuestMode, setIsGuestMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.sessionStorage.getItem('matjary_guest_mode') === 'true';
    }
    return false;
  });
  const [isApiOnline, setIsApiOnline] = useState<boolean>(false);
  const [planGateModalOpen, setPlanGateModalOpen] = useState<boolean>(false);
  const [planGateReason, setPlanGateReason] = useState<string>('');

  const currentPlan = useMemo(
    () => DEFAULT_PLANS.find((p) => p.code === storeSettings.currentPlanCode) ?? DEFAULT_PLANS[0],
    [storeSettings.currentPlanCode],
  );
  const currentPlanLimits = currentPlan.limits;
  const isPlanExpired =
    storeSettings.inGracePeriod === false && storeSettings.daysRemainingInCycle <= 0;


  const syncWithApi = useCallback(async () => {
    const online = await apiClient.checkHealth();
    setIsApiOnline(online);

    const sess = apiClient.getSession();
    if (!sess?.token) return;

    // 1. Fetch live store settings & branding
    const boot = await apiClient.getBootstrap();
    if (boot.ok && boot.data) {
      const b = boot.data;
      setStoreSettings((prev) => {
        const merged: StoreSettingsState = {
          ...prev,
          storeNameAr: b.nameAr || b.name || prev.storeNameAr,
          storeNameEn: b.nameEn || b.name || prev.storeNameEn,
          category: b.category || prev.category,
          subdomain: b.subdomain || prev.subdomain,
          activeThemeId: b.themeConfig?.themeId || prev.activeThemeId,
          branding: {
            ...prev.branding,
            primaryColor: b.themeConfig?.primaryColor || prev.branding?.primaryColor,
            accentColor: b.themeConfig?.accentColor || prev.branding?.accentColor,
            logoUrl: b.logoUrl ?? '',
          },
          whatsappClickToChatPhone: b.whatsappNumber || prev.whatsappClickToChatPhone,
          ...(b.settings?.payoutSettings
            ? {
                payoutMethod: b.settings.payoutSettings.payoutMethod || prev.payoutMethod,
                payoutFrequency: b.settings.payoutSettings.payoutFrequency || prev.payoutFrequency,
                payoutBankName: b.settings.payoutSettings.bankName || prev.payoutBankName,
                payoutBankAccountHolder: b.settings.payoutSettings.bankAccountHolder || prev.payoutBankAccountHolder,
                payoutBankAccountNumber: b.settings.payoutSettings.bankAccountNumber || prev.payoutBankAccountNumber,
                payoutBankIban: b.settings.payoutSettings.bankIban || prev.payoutBankIban,
                payoutBankSwiftCode: b.settings.payoutSettings.bankSwiftCode || prev.payoutBankSwiftCode,
                payoutInstapayAddress: b.settings.payoutSettings.instapayAddress || prev.payoutInstapayAddress,
                payoutInstapayPhone: b.settings.payoutSettings.instapayPhone || prev.payoutInstapayPhone,
                payoutInstapayName: b.settings.payoutSettings.instapayName || prev.payoutInstapayName,
                payoutWalletProvider: b.settings.payoutSettings.walletProvider || prev.payoutWalletProvider,
                payoutWalletPhone: b.settings.payoutSettings.walletPhoneNumber || prev.payoutWalletPhone,
                payoutWalletHolderName: b.settings.payoutSettings.walletHolderName || prev.payoutWalletHolderName,
              }
            : {}),
          ...(b.settings?.customerPaymentSettings
            ? {
                instapayPhone: b.settings.customerPaymentSettings.instapayPhone || prev.instapayPhone,
                instapayName: b.settings.customerPaymentSettings.instapayName || prev.instapayName,
                instapayInstructionsAr: b.settings.customerPaymentSettings.instapayInstructionsAr || prev.instapayInstructionsAr,
                instapayInstructionsEn: b.settings.customerPaymentSettings.instapayInstructionsEn || prev.instapayInstructionsEn,
                walletTransferEnabled: b.settings.customerPaymentSettings.walletEnabled ?? prev.walletTransferEnabled,
                walletProvider: b.settings.customerPaymentSettings.walletProvider || prev.walletProvider,
                walletPhoneNumber: b.settings.customerPaymentSettings.walletPhoneNumber || prev.walletPhoneNumber,
                walletHolderName: b.settings.customerPaymentSettings.walletHolderName || prev.walletHolderName,
                walletInstructionsAr: b.settings.customerPaymentSettings.walletInstructionsAr || prev.walletInstructionsAr,
                walletInstructionsEn: b.settings.customerPaymentSettings.walletInstructionsEn || prev.walletInstructionsEn,
                bankTransferEnabled: b.settings.customerPaymentSettings.bankTransferEnabled ?? prev.bankTransferEnabled,
                bankName: b.settings.customerPaymentSettings.bankName || prev.bankName,
                bankAccountHolder: b.settings.customerPaymentSettings.bankAccountHolder || prev.bankAccountHolder,
                bankAccountNumber: b.settings.customerPaymentSettings.bankAccountNumber || prev.bankAccountNumber,
                bankIban: b.settings.customerPaymentSettings.bankIban || prev.bankIban,
                bankInstructionsAr: b.settings.customerPaymentSettings.bankInstructionsAr || prev.bankInstructionsAr,
                bankInstructionsEn: b.settings.customerPaymentSettings.bankInstructionsEn || prev.bankInstructionsEn,
              }
            : {}),
          ...(b.settings?.instapayAddress ? { instapayAddress: b.settings.instapayAddress } : {}),
          ...(b.settings?.codEnabled !== undefined ? { codEnabled: b.settings.codEnabled } : {}),
          ...(b.settings?.codFeePiasters !== undefined ? { codFeePiasters: b.settings.codFeePiasters } : {}),
        };
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('matjary_store_settings', JSON.stringify(merged));
          } catch (e) {
            // ignore
          }
        }
        return merged;
      });
    }

    // 2. Fetch live products from backend
    const prods = await apiClient.listProducts();
    if (prods.ok && Array.isArray(prods.data)) {
      setProducts(prods.data as DashboardProduct[]);
    }

    // 3. Fetch live orders from backend
    const ords = await apiClient.listOrders();
    if (ords.ok && Array.isArray(ords.data)) {
      setOrders(ords.data as DashboardOrder[]);
    }

    // 4. Fetch billing overview
    const bill = await apiClient.getBillingOverview();
    if (bill.ok && bill.data) {
      if (bill.data.subscription) {
        setStoreSettings((prev) => ({
          ...prev,
          currentPlanCode: bill.data!.subscription.planCode || prev.currentPlanCode,
        }));
      }
      if (Array.isArray(bill.data.invoices) && bill.data.invoices.length > 0) {
        setSubscriptionInvoices(bill.data.invoices as any);
      }
    }
  }, []);

  const setSession = useCallback((sess: AuthSession | null) => {
    setSessionState(sess);
    apiClient.setSession(sess);
    if (sess?.token) {
      setTimeout(() => {
        void syncWithApi();
      }, 50);
    }
  }, [syncWithApi]);

  const setGuestMode = useCallback((val: boolean) => {
    setIsGuestMode(val);
    if (typeof window !== 'undefined') {
      if (val) window.sessionStorage.setItem('matjary_guest_mode', 'true');
      else window.sessionStorage.removeItem('matjary_guest_mode');
    }
  }, []);

  const logout = useCallback(() => {
    apiClient.logout();
    setSessionState(null);
    setGuestMode(false);
    setActiveSection('auth_wizard');
  }, [setGuestMode]);

  const triggerPlanUpgrade = useCallback((reason?: string) => {
    setPlanGateReason(reason || '');
    setPlanGateModalOpen(true);
  }, []);

  const isRtl = locale === 'ar';

  // Dynamically update <html dir=... lang=...> per SRS UI-001
  useEffect(() => {
    const dir = getLocaleDirection(locale);
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', locale);
  }, [locale]);

  // Listen to Service Worker push click navigation messages
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const handler = (event: MessageEvent) => {
      if (event.data && event.data.type === 'NAVIGATE_TAB' && event.data.tab) {
        setActiveSection(event.data.tab as DashboardSection);
      }
    };
    navigator.serviceWorker.addEventListener('message', handler);
    return () => navigator.serviceWorker.removeEventListener('message', handler);
  }, []);

  const tr = useCallback((ar: string, en: string) => (locale === 'ar' ? ar : en), [locale]);

  const showToast = useCallback(
    (ar: string, en: string) => {
      setToast(locale === 'ar' ? ar : en);
      window.setTimeout(() => {
        setToast((prev) => (prev === (locale === 'ar' ? ar : en) ? null : prev));
      }, 3600);
    },
    [locale],
  );

  const appendAuditLog = useCallback(
    (
      actionAr: string,
      actionEn: string,
      module: string,
      actor = 'أحمد محمود (المالك)',
      role = 'owner',
    ) => {
      const entry: AuditLogEntry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actor,
        role,
        actionAr,
        actionEn,
        module,
        ip: '156.204.88.14',
      };
      setAuditLog((prev) => [entry, ...prev]);
    },
    [],
  );

  const adjustVariantStock = useCallback(
    (
      variantId: string,
      delta: number,
      reason: (typeof StockAdjustmentReasons)[number] | 'order_placed' | 'order_restocked',
      notes: string,
      actor = 'أحمد محمود (المالك)',
    ) => {
      if (delta === 0) return;
      let movementToRecord: StockMovementRecord | null = null;

      setProducts((prev) =>
        prev.map((prod) => {
          const hasVar = prod.variants.some((v) => v.id === variantId);
          if (!hasVar) return prod;
          return {
            ...prod,
            updatedAt: new Date().toISOString(),
            variants: prod.variants.map((v) => {
              if (v.id !== variantId) return v;
              const beforeQty = v.stockQty;
              const afterQty = Math.max(0, beforeQty + delta);
              movementToRecord = {
                id: `sm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                variantId,
                productTitleAr: prod.titleAr,
                productTitleEn: prod.titleEn,
                sku: v.sku,
                delta: afterQty - beforeQty,
                beforeQty,
                afterQty,
                reason,
                notes,
                actor,
                createdAt: new Date().toISOString(),
              };
              return { ...v, stockQty: afterQty };
            }),
          };
        }),
      );

      if (movementToRecord) {
        const recorded = movementToRecord;
        setStockMovements((prev) => [recorded, ...prev]);
      }
    },
    [],
  );

  const upsertCustomerByPhone = useCallback(
    (input: {
      rawPhone: string;
      fullName: string;
      email?: string;
      governorateId: string;
      cityId: string;
      whatsappConsent?: boolean;
    }): { customer: DashboardCustomer; deduplicated: boolean } | null => {
      const e164 = normalizeEgyptianPhone(input.rawPhone);
      if (!e164) return null;

      const existing = customers.find((c) => c.phoneE164 === e164);
      if (existing) {
        const updated: DashboardCustomer = {
          ...existing,
          fullName: input.fullName || existing.fullName,
          email: input.email || existing.email,
          governorateId: input.governorateId || existing.governorateId,
          cityId: input.cityId || existing.cityId,
          whatsappConsent: input.whatsappConsent ?? existing.whatsappConsent,
          whatsappConsentAt:
            input.whatsappConsent && !existing.whatsappConsentAt
              ? new Date().toISOString()
              : existing.whatsappConsentAt,
        };
        setCustomers((prev) => prev.map((c) => (c.id === existing.id ? updated : c)));
        return { customer: updated, deduplicated: true };
      }

      const created: DashboardCustomer = {
        id: `cust-${Date.now()}`,
        phoneE164: e164,
        fullName: input.fullName,
        email: input.email,
        governorateId: input.governorateId,
        cityId: input.cityId,
        tags: ['جديد'],
        notes: '',
        whatsappConsent: input.whatsappConsent ?? true,
        whatsappConsentAt: input.whatsappConsent !== false ? new Date().toISOString() : undefined,
        codBlocked: false,
        createdAt: new Date().toISOString(),
      };
      setCustomers((prev) => [created, ...prev]);
      return { customer: created, deduplicated: false };
    },
    [customers],
  );

  const updateStoreSettings = useCallback((patch: Partial<StoreSettingsState>) => {
    setStoreSettings((prev) => {
      const updated = { ...prev, ...patch };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('matjary_store_settings', JSON.stringify(updated));
        } catch (e) {
          // ignore
        }
      }
      // Transparently sync branding, colors, logo and WhatsApp with the backend
      apiClient
        .updateActiveTheme({
          name: updated.storeNameAr,
          nameAr: updated.storeNameAr,
          nameEn: updated.storeNameEn,
          category: updated.category,
          themeId: updated.activeThemeId,
          primaryColor: updated.branding?.primaryColor,
          accentColor: updated.branding?.accentColor,
          logoUrl: updated.branding?.logoUrl,
          whatsappNumber: updated.whatsappClickToChatPhone,
        })
        .catch(() => {});
      return updated;
    });
  }, []);


  useEffect(() => {
    void syncWithApi();
    const handleFocus = () => {
      void syncWithApi();
    };
    window.addEventListener('focus', handleFocus);
    const interval = setInterval(() => {
      void syncWithApi();
    }, 15000);
    return () => {
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, [syncWithApi]);

  const createProductInApi = useCallback(
    async (data: any) => {
      if (products.length >= currentPlanLimits.maxProducts) {
        triggerPlanUpgrade(
          locale === 'ar'
            ? `لقد بلغت الحد الأقصى للمنتجات (${currentPlanLimits.maxProducts}) في باقتك الحالية. يرجى الترقية لإضافة منتجات جديدة.`
            : `Product limit (${currentPlanLimits.maxProducts}) reached on your plan. Upgrade to add more.`,
        );
        return false;
      }

      const res = await apiClient.createProduct(data);
      if (res.ok && res.data) {
        setProducts((prev) => [res.data, ...prev]);
        showToast('تمت إضافة المنتج بنجاح ومزامنته مع المتجر', 'Product created and synced with storefront');
        setChecklistSteps((prev) => ({ ...prev, step_product: true }));
        return true;
      }

      // Offline / fallback local creation
      const localProd: DashboardProduct = {
        id: `prod-${Date.now()}`,
        titleAr: data.titleAr || 'منتج جديد',
        titleEn: data.titleEn || 'New Product',
        descriptionAr: data.descriptionAr || '',
        descriptionEn: data.descriptionEn || '',
        slug: data.slug || `prod-${Date.now()}`,
        categoryId: data.categoryId || 'cat-1',
        tags: data.tags || [],
        status: data.status || 'active',
        images: data.images || [
          { url: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800', altText: data.titleAr },
        ],
        optionDefinitions: data.optionDefinitions || [],
        variants: data.variants || [
          {
            id: `var-${Date.now()}`,
            sku: data.sku || `SKU-${Date.now()}`,
            options: {},
            pricePiasters: data.pricePiasters || 25000,
            weightGrams: 500,
            stockQty: data.stockQty ?? 10,
            lowStockThreshold: 3,
            trackInventory: true,
            allowBackorder: false,
          },
        ],
        seoTitle: data.titleAr || '',
        seoDescription: data.descriptionAr || '',
        updatedAt: new Date().toISOString(),
      };
      setProducts((prev) => [localProd, ...prev]);
      showToast('تم حفظ المنتج محلياً وسيتم مزامنته عند الاتصال', 'Product saved locally');
      setChecklistSteps((prev) => ({ ...prev, step_product: true }));
      return true;
    },
    [currentPlanLimits.maxProducts, locale, products.length, showToast, triggerPlanUpgrade],
  );

  const updateProductInApi = useCallback(
    async (id: string, updates: any) => {
      await apiClient.updateProduct(id, updates);
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p)),
      );
      showToast('تم تحديث بيانات المنتج بنجاح', 'Product updated successfully');
      return true;
    },
    [showToast],
  );

  const deleteProductInApi = useCallback(
    async (id: string) => {
      await apiClient.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showToast('تم حذف المنتج', 'Product deleted');
      return true;
    },
    [showToast],
  );

  const updateOrderStatusInApi = useCallback(
    async (id: string, toStatus: string, notes?: string) => {
      await apiClient.updateOrderStatus(id, toStatus, notes);
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== id) return o;
          return {
            ...o,
            status: toStatus as any,
            timeline: [
              ...o.timeline,
              {
                id: `ev-${Date.now()}`,
                timestamp: new Date().toISOString(),
                actor: 'التاجر (Dashboard)',
                titleAr: `تم تحديث حالة الطلب إلى: ${toStatus}`,
                titleEn: `Order status updated to: ${toStatus}`,
                detail: notes,
              },
            ],
          };
        }),
      );
      showToast(`تم تحديث حالة الطلب إلى ${toStatus}`, `Order status updated to ${toStatus}`);
      return true;
    },
    [showToast],
  );

  const updateStoreSettingsInApi = useCallback(
    async (patch: Partial<StoreSettingsState>) => {
      let updated: StoreSettingsState = { ...storeSettings, ...patch };
      setStoreSettings((prev) => {
        updated = { ...prev, ...patch };
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('matjary_store_settings', JSON.stringify(updated));
          } catch (e) {
            // ignore
          }
        }
        return updated;
      });

      // 1. Update active theme & core branding
      await apiClient.updateActiveTheme({
        name: patch.storeNameAr ?? storeSettings.storeNameAr,
        nameAr: patch.storeNameAr ?? storeSettings.storeNameAr,
        nameEn: patch.storeNameEn ?? storeSettings.storeNameEn,
        category: patch.category ?? storeSettings.category,
        themeId: patch.activeThemeId || storeSettings.activeThemeId,
        primaryColor: patch.branding?.primaryColor || storeSettings.branding.primaryColor,
        accentColor: patch.branding?.accentColor || storeSettings.branding.accentColor,
        logoUrl: patch.branding?.logoUrl !== undefined ? patch.branding.logoUrl : storeSettings.branding.logoUrl,
        whatsappNumber: patch.whatsappClickToChatPhone || storeSettings.whatsappClickToChatPhone,
        settings: {
          codEnabled: patch.codEnabled ?? storeSettings.codEnabled,
          codFeePiasters: patch.codFeePiasters ?? storeSettings.codFeePiasters,
          instapayEnabled: patch.instapayEnabled ?? storeSettings.instapayEnabled,
          instapayAddress: patch.instapayAddress ?? storeSettings.instapayAddress,
          onlineCardEnabled: patch.paymobConnected ?? storeSettings.paymobConnected ?? false,
          mobileWalletEnabled: patch.walletTransferEnabled ?? storeSettings.walletTransferEnabled ?? false,
          bankTransferEnabled: patch.bankTransferEnabled ?? storeSettings.bankTransferEnabled ?? false,
          payoutSettings: {
            payoutMethod: patch.payoutMethod ?? storeSettings.payoutMethod,
            payoutFrequency: patch.payoutFrequency ?? storeSettings.payoutFrequency,
            bankName: patch.payoutBankName ?? storeSettings.payoutBankName,
            bankAccountHolder: patch.payoutBankAccountHolder ?? storeSettings.payoutBankAccountHolder,
            bankAccountNumber: patch.payoutBankAccountNumber ?? storeSettings.payoutBankAccountNumber,
            bankIban: patch.payoutBankIban ?? storeSettings.payoutBankIban,
            bankSwiftCode: patch.payoutBankSwiftCode ?? storeSettings.payoutBankSwiftCode,
            instapayAddress: patch.payoutInstapayAddress ?? storeSettings.payoutInstapayAddress,
            payoutInstapayPhone: patch.payoutInstapayPhone ?? storeSettings.payoutInstapayPhone,
            payoutInstapayName: patch.payoutInstapayName ?? storeSettings.payoutInstapayName,
            walletProvider: patch.payoutWalletProvider ?? storeSettings.payoutWalletProvider,
            walletPhoneNumber: patch.payoutWalletPhone ?? storeSettings.payoutWalletPhone,
            walletHolderName: patch.payoutWalletHolderName ?? storeSettings.payoutWalletHolderName,
          },
          customerPaymentSettings: {
            instapayEnabled: patch.instapayEnabled ?? storeSettings.instapayEnabled,
            instapayAddress: patch.instapayAddress ?? storeSettings.instapayAddress,
            instapayPhone: patch.instapayPhone ?? storeSettings.instapayPhone,
            instapayName: patch.instapayName ?? storeSettings.instapayName,
            instapayInstructionsAr: patch.instapayInstructionsAr ?? storeSettings.instapayInstructionsAr,
            instapayInstructionsEn: patch.instapayInstructionsEn ?? storeSettings.instapayInstructionsEn,
            walletEnabled: patch.walletTransferEnabled ?? storeSettings.walletTransferEnabled,
            walletProvider: patch.walletProvider ?? storeSettings.walletProvider,
            walletPhoneNumber: patch.walletPhoneNumber ?? storeSettings.walletPhoneNumber,
            walletHolderName: patch.walletHolderName ?? storeSettings.walletHolderName,
            walletInstructionsAr: patch.walletInstructionsAr ?? storeSettings.walletInstructionsAr,
            walletInstructionsEn: patch.walletInstructionsEn ?? storeSettings.walletInstructionsEn,
            bankTransferEnabled: patch.bankTransferEnabled ?? storeSettings.bankTransferEnabled,
            bankName: patch.bankName ?? storeSettings.bankName,
            bankAccountHolder: patch.bankAccountHolder ?? storeSettings.bankAccountHolder,
            bankAccountNumber: patch.bankAccountNumber ?? storeSettings.bankAccountNumber,
            bankIban: patch.bankIban ?? storeSettings.bankIban,
            bankSwiftCode: patch.bankSwiftCode ?? storeSettings.bankSwiftCode,
            bankInstructionsAr: patch.bankInstructionsAr ?? storeSettings.bankInstructionsAr,
            bankInstructionsEn: patch.bankInstructionsEn ?? storeSettings.bankInstructionsEn,
          },
        },
      });

      // 2. Update marketing & payout settings
      await apiClient.updateStoreSettings({
        name: patch.storeNameAr ?? storeSettings.storeNameAr,
        whatsappNumber: patch.whatsappClickToChatPhone || storeSettings.whatsappClickToChatPhone,
        settings: {
          codEnabled: patch.codEnabled ?? storeSettings.codEnabled,
          codFeePiasters: patch.codFeePiasters ?? storeSettings.codFeePiasters,
          instapayEnabled: patch.instapayEnabled ?? storeSettings.instapayEnabled,
          instapayAddress: patch.instapayAddress ?? storeSettings.instapayAddress,
          onlineCardEnabled: patch.paymobConnected ?? storeSettings.paymobConnected ?? false,
          mobileWalletEnabled: patch.walletTransferEnabled ?? storeSettings.walletTransferEnabled ?? false,
          bankTransferEnabled: patch.bankTransferEnabled ?? storeSettings.bankTransferEnabled ?? false,
          payoutSettings: {
            payoutMethod: patch.payoutMethod ?? storeSettings.payoutMethod,
            payoutFrequency: patch.payoutFrequency ?? storeSettings.payoutFrequency,
            bankName: patch.payoutBankName ?? storeSettings.payoutBankName,
            bankAccountHolder: patch.payoutBankAccountHolder ?? storeSettings.payoutBankAccountHolder,
            bankAccountNumber: patch.payoutBankAccountNumber ?? storeSettings.payoutBankAccountNumber,
            bankIban: patch.payoutBankIban ?? storeSettings.payoutBankIban,
            bankSwiftCode: patch.payoutBankSwiftCode ?? storeSettings.payoutBankSwiftCode,
            instapayAddress: patch.payoutInstapayAddress ?? storeSettings.payoutInstapayAddress,
            instapayPhone: patch.payoutInstapayPhone ?? storeSettings.payoutInstapayPhone,
            instapayName: patch.payoutInstapayName ?? storeSettings.payoutInstapayName,
            walletProvider: patch.payoutWalletProvider ?? storeSettings.payoutWalletProvider,
            walletPhoneNumber: patch.payoutWalletPhone ?? storeSettings.payoutWalletPhone,
            walletHolderName: patch.payoutWalletHolderName ?? storeSettings.payoutWalletHolderName,
          },
          customerPaymentSettings: {
            instapayEnabled: patch.instapayEnabled ?? storeSettings.instapayEnabled,
            instapayAddress: patch.instapayAddress ?? storeSettings.instapayAddress,
            instapayPhone: patch.instapayPhone ?? storeSettings.instapayPhone,
            instapayName: patch.instapayName ?? storeSettings.instapayName,
            instapayInstructionsAr: patch.instapayInstructionsAr ?? storeSettings.instapayInstructionsAr,
            instapayInstructionsEn: patch.instapayInstructionsEn ?? storeSettings.instapayInstructionsEn,
            walletEnabled: patch.walletTransferEnabled ?? storeSettings.walletTransferEnabled,
            walletProvider: patch.walletProvider ?? storeSettings.walletProvider,
            walletPhoneNumber: patch.walletPhoneNumber ?? storeSettings.walletPhoneNumber,
            walletHolderName: patch.walletHolderName ?? storeSettings.walletHolderName,
            walletInstructionsAr: patch.walletInstructionsAr ?? storeSettings.walletInstructionsAr,
            walletInstructionsEn: patch.walletInstructionsEn ?? storeSettings.walletInstructionsEn,
            bankTransferEnabled: patch.bankTransferEnabled ?? storeSettings.bankTransferEnabled,
            bankName: patch.bankName ?? storeSettings.bankName,
            bankAccountHolder: patch.bankAccountHolder ?? storeSettings.bankAccountHolder,
            bankAccountNumber: patch.bankAccountNumber ?? storeSettings.bankAccountNumber,
            bankIban: patch.bankIban ?? storeSettings.bankIban,
            bankSwiftCode: patch.bankSwiftCode ?? storeSettings.bankSwiftCode,
            bankInstructionsAr: patch.bankInstructionsAr ?? storeSettings.bankInstructionsAr,
            bankInstructionsEn: patch.bankInstructionsEn ?? storeSettings.bankInstructionsEn,
          },
        },
      });

      showToast('تم حفظ وتحديث إعدادات استلام الأموال وهوية المتجر', 'Payment receiving and store settings updated');
      return true;
    },
    [
      showToast,
      storeSettings,
    ],
  );

  const changePlanInApi = useCallback(
    async (
      targetPlanCode: 'starter' | 'growth' | 'pro',
      billingCycle: 'monthly' | 'annual' = 'monthly',
      paymentMethod: 'card' | 'wallet' | 'fawry' = 'card',
    ) => {
      const res = await apiClient.changePlan({ targetPlanCode, billingCycle, paymentMethod });
      const payload = (res.data || {}) as {
        checkoutUrl?: string;
        fawryRefCode?: string;
      };

      if (
        payload.checkoutUrl &&
        typeof window !== 'undefined' &&
        payload.checkoutUrl.includes('payment_token=')
      ) {
        window.location.assign(payload.checkoutUrl);
        return true;
      }

      if (paymentMethod !== 'fawry') {
        setStoreSettings((prev) => ({
          ...prev,
          currentPlanCode: targetPlanCode,
          billingCycle,
          daysRemainingInCycle: billingCycle === 'annual' ? 365 : 30,
          inGracePeriod: false,
        }));
        showToast(
          `تمت ترقية الاشتراك بنجاح إلى باقة ${targetPlanCode.toUpperCase()}`,
          `Successfully upgraded to ${targetPlanCode.toUpperCase()} Plan`,
        );
      }
      return res.ok;
    },
    [showToast],
  );

  const toggleChecklistStep = useCallback((stepId: string) => {
    setChecklistSteps((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  }, []);

  const simulateNewOrderPush = useCallback(() => {
    const sampleBuyers = [
      {
        name: 'ياسمين خالد الفقي',
        phone: '+201066554433',
        gov: 'eg-cai',
        city: 'cai-tagamoa',
        addr: 'التجمع الخامس، شارع التسعين الشمالي، فيلا ٤٢',
      },
      {
        name: 'عمر عبد العزيز',
        phone: '+201144332211',
        gov: 'eg-alx',
        city: 'alx-sidi-gaber',
        addr: 'سيدي جابر، شارع المشير، برج الصفوة شقة ١٢',
      },
      {
        name: 'دينا وائل زكي',
        phone: '+201277889900',
        gov: 'eg-giz',
        city: 'giz-zayed',
        addr: 'الشيخ زايد، الحي الرابع، مجاورة ٢ عمارة ١٩',
      },
    ];
    const buyer = sampleBuyers[orders.length % sampleBuyers.length];
    const nextNum = String(1001 + orders.length);
    const firstProd = products[0];
    const firstVar = firstProd?.variants[0];
    const price = firstVar?.pricePiasters ?? 45000;
    const shipping = 5500;
    const total = price + shipping;
    const vat = calculateVatPiasters(total, storeSettings.vatRatePercent, storeSettings.pricesIncludeVat).vatPiasters;
    const now = new Date().toISOString();

    const newOrder: DashboardOrder = {
      id: `ord-${nextNum}-${Date.now()}`,
      orderNumber: nextNum,
      createdAt: now,
      source: 'storefront',
      status: 'new',
      paymentMethod: 'cod',
      paymentStatus: 'cod_pending',
      customerName: buyer.name,
      customerPhone: buyer.phone,
      governorateId: buyer.gov,
      cityId: buyer.city,
      streetAddress: buyer.addr,
      items: [
        {
          variantId: firstVar?.id ?? 'var-101',
          productId: firstProd?.id ?? 'prod-1',
          titleAr: firstProd?.titleAr ?? 'تيشيرت بولو قطن مصري',
          titleEn: firstProd?.titleEn ?? 'Egyptian Cotton Polo',
          variantLabel: Object.values(firstVar?.options ?? { Size: 'M' }).join(' / '),
          sku: firstVar?.sku ?? 'POLO-NVY-M',
          quantity: 1,
          unitPricePiasters: price,
          weightGrams: firstVar?.weightGrams ?? 350,
        },
      ],
      subtotalPiasters: price,
      shippingPiasters: shipping,
      discountPiasters: 0,
      vatPiasters: vat,
      totalPiasters: total,
      timeline: [
        {
          id: `ev-push-${Date.now()}`,
          timestamp: now,
          actor: 'Web Push / Storefront',
          titleAr: 'تم استلام طلب جديد عبر المتجر الإلكتروني مع إشعار فوري للتاجر',
          titleEn: 'New order placed on storefront — Web Push alert dispatched',
        },
      ],
    };

    setOrders((prev) => [newOrder, ...prev]);
    if (firstVar) {
      adjustVariantStock(firstVar.id, -1, 'order_placed', `حجز تلقائي للطلب #${nextNum}`, 'النظام التلقائي');
    }
    upsertCustomerByPhone({
      rawPhone: buyer.phone,
      fullName: buyer.name,
      governorateId: buyer.gov,
      cityId: buyer.city,
      whatsappConsent: true,
    });

    const ntf: AppNotification = {
      id: `ntf-${Date.now()}`,
      titleAr: `طلب جديد #${nextNum} 🔔`,
      titleEn: `New Order #${nextNum} 🔔`,
      bodyAr: `${buyer.name} • ${formatEgp(total, 'ar')} (COD)`,
      bodyEn: `${buyer.name} • ${formatEgp(total, 'en')} (COD)`,
      createdAt: now,
      read: false,
      targetSection: 'orders',
    };
    setNotifications((prev) => [ntf, ...prev]);

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(locale === 'ar' ? ntf.titleAr : ntf.titleEn, {
          body: locale === 'ar' ? ntf.bodyAr : ntf.bodyEn,
          icon: '/icon.svg',
        });
      } catch {
        // Fallback to in-app notification toast
      }
    }

    showToast(
      `🔔 إشعار فوري: وصل طلب جديد #${nextNum} من ${buyer.name} بقيمة ${formatEgp(total, 'ar')}`,
      `🔔 Web Push: New Order #${nextNum} from ${buyer.name} (${formatEgp(total, 'en')})`,
    );
  }, [
    adjustVariantStock,
    locale,
    orders.length,
    products,
    showToast,
    storeSettings.pricesIncludeVat,
    storeSettings.vatRatePercent,
    upsertCustomerByPhone,
  ]);

  const value = useMemo<DashboardContextValue>(
    () => ({
      locale,
      setLocale,
      isRtl,
      tr,
      activeSection,
      setActiveSection,
      toast,
      showToast,
      products,
      setProducts,
      categories,
      setCategories,
      stockMovements,
      adjustVariantStock,
      orders,
      setOrders,
      customers,
      setCustomers,
      upsertCustomerByPhone,
      shippingZones,
      setShippingZones,
      whatsappTemplates,
      setWhatsappTemplates,
      whatsappOptOuts,
      setWhatsappOptOuts,
      discounts,
      setDiscounts,
      pixels,
      setPixels,
      staticPages,
      setStaticPages,
      headerMenu,
      setHeaderMenu,
      footerMenu,
      setFooterMenu,
      staff,
      setStaff,
      customRoles,
      setCustomRoles,
      auditLog,
      appendAuditLog,
      subscriptionInvoices,
      setSubscriptionInvoices,
      notifications,
      setNotifications,
      notificationPrefs,
      setNotificationPrefs,
      storeSettings,
      updateStoreSettings,
      checklistSteps,
      toggleChecklistStep,
      simulateNewOrderPush,
      session,
      setSession,
      isApiOnline,
      syncWithApi,
      createProductInApi,
      updateProductInApi,
      deleteProductInApi,
      updateOrderStatusInApi,
      updateStoreSettingsInApi,
      changePlanInApi,
      planGateModalOpen,
      setPlanGateModalOpen,
      planGateReason,
      triggerPlanUpgrade,
      currentPlanLimits,
      isPlanExpired,
      isGuestMode,
      setIsGuestMode: setGuestMode,
      logout,
    }),
    [
      activeSection,
      adjustVariantStock,
      appendAuditLog,
      auditLog,
      categories,
      changePlanInApi,
      checklistSteps,
      createProductInApi,
      currentPlanLimits,
      customRoles,
      customers,
      deleteProductInApi,
      discounts,
      footerMenu,
      headerMenu,
      isApiOnline,
      isGuestMode,
      isPlanExpired,
      isRtl,
      locale,
      logout,
      notificationPrefs,
      notifications,
      orders,
      pixels,
      planGateModalOpen,
      planGateReason,
      products,
      session,
      setSession,
      shippingZones,
      showToast,
      simulateNewOrderPush,
      staff,
      staticPages,
      stockMovements,
      storeSettings,
      subscriptionInvoices,
      syncWithApi,
      toast,
      toggleChecklistStep,
      tr,
      triggerPlanUpgrade,
      updateOrderStatusInApi,
      updateProductInApi,
      updateStoreSettings,
      updateStoreSettingsInApi,
      upsertCustomerByPhone,
      whatsappOptOuts,
      whatsappTemplates,
    ],
  );

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error('useDashboard must be used within DashboardProvider');
  }
  return ctx;
}
