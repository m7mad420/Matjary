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
import type { StockAdjustmentReasons } from '@matjary/schemas';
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
  const [storeSettings, setStoreSettings] = useState<StoreSettingsState>(INITIAL_STORE_SETTINGS);
  const [checklistSteps, setChecklistSteps] = useState<Record<string, boolean>>({
    step_product: true,
    step_theme: true,
    step_shipping: true,
    step_payments: true,
    step_whatsapp: false,
    step_launch: false,
  });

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
    setStoreSettings((prev) => ({ ...prev, ...patch }));
  }, []);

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
    const nextNum = String(1045 + orders.length - INITIAL_ORDERS.length);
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
    }),
    [
      activeSection,
      adjustVariantStock,
      appendAuditLog,
      auditLog,
      categories,
      checklistSteps,
      customRoles,
      customers,
      discounts,
      footerMenu,
      headerMenu,
      isRtl,
      locale,
      notificationPrefs,
      notifications,
      orders,
      pixels,
      products,
      shippingZones,
      showToast,
      simulateNewOrderPush,
      staff,
      staticPages,
      stockMovements,
      storeSettings,
      subscriptionInvoices,
      toast,
      toggleChecklistStep,
      tr,
      updateStoreSettings,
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
