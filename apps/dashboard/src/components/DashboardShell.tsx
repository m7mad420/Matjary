import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  Boxes,
  CheckCheck,
  CreditCard,
  ExternalLink,
  Globe,
  Home,
  LayoutTemplate,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  MessageCircle,
  Package,
  PlusCircle,
  Settings,
  ShoppingBag,
  Sparkles,
  Truck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { formatCairoDateTime, t } from '@matjary/i18n';
import { DEFAULT_PLANS } from '@matjary/schemas';
import { resolveLiveStorefrontUrl } from '../services/apiClient';
import { useDashboard } from '../state/DashboardContext';
import type { DashboardSection } from '../state/types';
import { FeedbackWidget } from './FeedbackWidget';

export function DashboardShell({ children }: { children: ReactNode }) {
  const {
    locale,
    setLocale,
    tr,
    activeSection,
    setActiveSection,
    orders,
    products,
    notifications,
    setNotifications,
    storeSettings,
    toast,
    showToast,
    session,
    logout,
    isGuestMode,
    isApiOnline,
  } = useDashboard();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const pendingOrdersCount = orders.filter((o) =>
    ['new', 'pending_confirmation', 'pending_payment'].includes(o.status),
  ).length;

  const lowStockCount = products.reduce(
    (sum, p) =>
      sum + p.variants.filter((v) => v.trackInventory && v.stockQty <= v.lowStockThreshold).length,
    0,
  );

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const currentPlan = DEFAULT_PLANS.find((p) => p.code === storeSettings.currentPlanCode) ?? DEFAULT_PLANS[2];

  const navItems: Array<{
    id: DashboardSection;
    label: string;
    icon: typeof Home;
    badge?: number;
    badgeColor?: string;
  }> = [
    { id: 'home', label: t(locale, 'nav.home'), icon: Home },
    {
      id: 'orders',
      label: t(locale, 'nav.orders'),
      icon: Package,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
      badgeColor: 'bg-amber-500 text-white',
    },
    { id: 'products', label: t(locale, 'nav.products'), icon: ShoppingBag },
    {
      id: 'inventory',
      label: t(locale, 'nav.inventory'),
      icon: Boxes,
      badge: lowStockCount > 0 ? lowStockCount : undefined,
      badgeColor: 'bg-rose-500 text-white',
    },
    { id: 'customers', label: t(locale, 'nav.customers'), icon: Users },
    { id: 'shipping', label: t(locale, 'nav.shipping'), icon: Truck },
    { id: 'whatsapp', label: t(locale, 'nav.whatsapp'), icon: MessageCircle },
    { id: 'marketing', label: t(locale, 'nav.marketing'), icon: Megaphone },
    { id: 'analytics', label: t(locale, 'nav.analytics'), icon: BarChart3 },
    { id: 'storefront', label: t(locale, 'nav.storefront'), icon: LayoutTemplate },
    { id: 'staff', label: t(locale, 'nav.staff'), icon: UserCog },
    { id: 'settings', label: t(locale, 'nav.settings'), icon: Settings },
    { id: 'billing', label: t(locale, 'nav.billing'), icon: CreditCard },
  ];

  const handleSelectSection = (id: DashboardSection) => {
    setActiveSection(id);
    setMobileDrawerOpen(false);
    setNotifOpen(false);
  };

  const handleEnableBrowserPush = async () => {
    if (!('Notification' in window)) {
      showToast('متصفحك لا يدعم إشعارات الويب المباشرة', 'Browser does not support Web Notifications');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      showToast('تم تفعيل إشعارات Web Push بنجاح!', 'Web Push notifications enabled!');
    } else {
      showToast('تم حظر الإشعارات من إعدادات المتصفح', 'Notifications blocked in browser settings');
    }
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed top-16 inset-x-4 md:inset-x-auto md:end-6 z-50 max-w-md bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-emerald-500/40 flex items-center gap-3 text-xs sm:text-sm font-semibold no-print">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
          <span className="flex-1">{toast}</span>
        </div>
      )}

      {/* Desktop Sidebar (UI-004) */}
      <aside className="hidden md:flex md:w-64 lg:w-68 shrink-0 bg-white border-e border-slate-200 flex-col sticky top-0 h-screen no-print">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-extrabold text-lg shadow-sm">
            {locale === 'ar' ? 'م' : 'M'}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-bold text-sm text-slate-900 truncate">
              {locale === 'ar' ? storeSettings.storeNameAr : storeSettings.storeNameEn}
            </h1>
            <p className="text-xs text-slate-500 truncate">{storeSettings.subdomain}.matjary.com</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSection(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon size={18} className={active ? 'text-emerald-600' : 'text-slate-400'} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => handleSelectSection('auth_wizard')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                activeSection === 'auth_wizard'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
              }`}
            >
              <Sparkles size={16} />
              <span>{tr('معالج التسجيل وإعداد المتجر', 'Auth & 5-Step Setup Wizard')}</span>
            </button>
          </div>
        </nav>

        {/* Plan Footer Card */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/70">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-bold text-slate-700">
              {locale === 'ar' ? currentPlan.nameAr : currentPlan.nameEn}
            </span>
            <button
              type="button"
              onClick={() => handleSelectSection('billing')}
              className="text-emerald-600 font-bold hover:underline"
            >
              {tr('إدارة', 'Manage')}
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            {tr(
              `متبقٍ ${storeSettings.daysRemainingInCycle} يوماً في الدورة الحالية`,
              `${storeSettings.daysRemainingInCycle} days remaining in cycle`,
            )}
          </p>
        </div>

        {/* Merchant User Profile & Logout Card */}
        <div className="p-3 border-t border-slate-200 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-black text-xs flex items-center justify-center shrink-0">
              {(session?.user?.fullName || session?.user?.name || 'أ')[0]}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="font-bold text-xs text-slate-900 truncate">
                  {session?.user?.fullName || session?.user?.name || (isGuestMode ? tr('زائر تجريبي', 'Guest Explorer') : 'أحمد محمود')}
                </p>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" title="Online" />
              </div>
              <p className="text-[10px] text-slate-500 truncate">
                {session?.user?.email || (isGuestMode ? tr('استكشاف', 'Preview') : 'merchant@matjary.com')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full mt-2.5 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition cursor-pointer"
          >
            <LogOut size={13} />
            <span>{tr('تسجيل الخروج', 'Sign Out')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-6">
        {/* Sticky Top Header */}
        <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5 sticky top-0 z-30 flex items-center justify-between gap-2 shadow-sm no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm sm:text-base text-slate-900 truncate">
                  {locale === 'ar' ? storeSettings.storeNameAr : storeSettings.storeNameEn}
                </span>
                {storeSettings.maintenanceEnabled && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                    <Lock size={11} />
                    {tr('وضع الصيانة', 'Password Locked')}
                  </span>
                )}
                {storeSettings.inGracePeriod && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full">
                    {tr('مهلة تجديد ٧ أيام', '7-Day Grace')}
                  </span>
                )}
              </div>
              <a
                href={resolveLiveStorefrontUrl(
                  storeSettings.subdomain,
                  storeSettings.customDomainDnsVerified ? storeSettings.customDomain : undefined,
                )}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer font-bold"
                title={locale === 'ar' ? 'فتح واجهة المتجر المباشرة' : 'Open live storefront in new tab'}
              >
                <span>
                  {storeSettings.customDomainDnsVerified && storeSettings.customDomain
                    ? storeSettings.customDomain
                    : `${storeSettings.subdomain} (${locale === 'ar' ? 'المتجر المباشر' : 'Live Store'})`}
                </span>
                <ExternalLink size={11} />
              </a>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {/* Auth & Wizard Quick Switch */}
            <button
              type="button"
              onClick={() =>
                handleSelectSection(activeSection === 'auth_wizard' ? 'home' : 'auth_wizard')
              }
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 text-xs font-bold transition"
            >
              <Sparkles size={14} />
              <span>
                {activeSection === 'auth_wizard'
                  ? tr('العودة للوحة التحكم', 'Back to Dashboard')
                  : tr('معالج التسجيل', 'Setup Wizard')}
              </span>
            </button>

            {/* Language Switcher AR RTL / EN LTR (UI-001) */}
            <button
              type="button"
              onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition min-h-[40px]"
            >
              <Globe size={15} />
              <span>{locale === 'ar' ? 'English' : 'العربية'}</span>
            </button>

            {/* Notification Center Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label="Notifications"
              >
                <Bell size={18} />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute end-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                  <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">
                        {tr('مركز الإشعارات الفورية', 'Notification Center')}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {tr('تنبيهات الطلبات والمخزون (PWA Web Push)', 'Live Order & Stock Web Push')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs text-emerald-600 font-bold hover:underline inline-flex items-center gap-1"
                    >
                      <CheckCheck size={14} />
                      {tr('قراءة الكل', 'Mark read')}
                    </button>
                  </div>

                  <div className="px-3.5 py-2 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-emerald-900">
                      {tr('إشعارات سطح المكتب والموبايل (FR-NTF-001)', 'Browser Web Push Alerts')}
                    </span>
                    <button
                      type="button"
                      onClick={handleEnableBrowserPush}
                      className="text-[11px] font-bold bg-emerald-600 text-white px-2.5 py-1 rounded-lg hover:bg-emerald-700 shrink-0"
                    >
                      {tr('تفعيل', 'Enable')}
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifications((prev) =>
                            prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)),
                          );
                          handleSelectSection(n.targetSection);
                        }}
                        className={`w-full text-start p-3.5 hover:bg-slate-50 transition flex items-start gap-2.5 ${
                          !n.read ? 'bg-emerald-50/30' : ''
                        }`}
                      >
                        <span
                          className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                            !n.read ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900">
                            {locale === 'ar' ? n.titleAr : n.titleEn}
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {locale === 'ar' ? n.bodyAr : n.bodyEn}
                          </p>
                          <span className="text-[10px] text-slate-400 mt-1 block">
                            {formatCairoDateTime(n.createdAt, locale)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Merchant Identity & Logout Pill */}
            <div className="flex items-center gap-2 ps-2 border-s border-slate-200">
              <div className="hidden sm:flex flex-col text-start">
                <span className="text-xs font-bold text-slate-900 leading-tight">
                  {session?.user?.fullName || session?.user?.name || (isGuestMode ? tr('زائر تجريبي', 'Guest') : 'أحمد محمود')}
                </span>
                <span className="text-[10px] text-slate-500 leading-tight">
                  {session?.user?.email || (isGuestMode ? 'Preview' : 'merchant@matjary.com')}
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                title={tr('تسجيل الخروج', 'Sign Out')}
                className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 min-h-[40px] min-w-[40px] flex items-center justify-center transition cursor-pointer"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Full Drawer Menu (360px+ Touch-friendly 48px targets) */}
      {mobileDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                  {locale === 'ar' ? 'م' : 'M'}
                </div>
                <div>
                  <p className="font-bold text-sm text-slate-900">
                    {locale === 'ar' ? storeSettings.storeNameAr : storeSettings.storeNameEn}
                  </p>
                  <p className="text-[11px] text-slate-500">{storeSettings.subdomain}.matjary.com</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSection(item.id)}
                    className={`w-full min-h-[48px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                      active
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={19} className={active ? 'text-emerald-600' : 'text-slate-400'} />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${item.badgeColor}`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => handleSelectSection('auth_wizard')}
                className="w-full min-h-[48px] mt-2 flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold bg-indigo-50 text-indigo-700"
              >
                <Sparkles size={18} />
                <span>{tr('معالج التسجيل وإعداد المتجر', 'Auth & Setup Wizard')}</span>
              </button>
            </div>

            {/* Mobile Drawer Account & Logout Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2.5 mb-2.5">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-black text-xs flex items-center justify-center shrink-0">
                  {(session?.user?.fullName || session?.user?.name || 'أ')[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-xs text-slate-900 truncate">
                    {session?.user?.fullName || session?.user?.name || (isGuestMode ? tr('زائر تجريبي', 'Guest') : 'أحمد محمود')}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {session?.user?.email || (isGuestMode ? 'Preview' : 'merchant@matjary.com')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  logout();
                }}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition cursor-pointer"
              >
                <LogOut size={15} />
                <span>{tr('تسجيل الخروج', 'Sign Out')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky 360px Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-1.5 py-1.5 flex items-center justify-around z-40 shadow-lg no-print">
        <button
          type="button"
          onClick={() => handleSelectSection('home')}
          className={`min-h-[48px] flex-1 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold ${
            activeSection === 'home' ? 'text-emerald-600 bg-emerald-50/60' : 'text-slate-500'
          }`}
        >
          <Home size={19} />
          <span>{t(locale, 'nav.home')}</span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectSection('orders')}
          className={`relative min-h-[48px] flex-1 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold ${
            activeSection === 'orders' ? 'text-emerald-600 bg-emerald-50/60' : 'text-slate-500'
          }`}
        >
          <Package size={19} />
          <span>{t(locale, 'nav.orders')}</span>
          {pendingOrdersCount > 0 && (
            <span className="absolute top-1 end-3 w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] flex items-center justify-center">
              {pendingOrdersCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleSelectSection('products')}
          className="mx-1 -mt-5 w-12 h-12 rounded-full bg-emerald-600 text-white shadow-lg flex items-center justify-center hover:bg-emerald-700 active:scale-95 transition"
          aria-label="Quick products"
        >
          <PlusCircle size={24} />
        </button>

        <button
          type="button"
          onClick={() => handleSelectSection('whatsapp')}
          className={`min-h-[48px] flex-1 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold ${
            activeSection === 'whatsapp' ? 'text-emerald-600 bg-emerald-50/60' : 'text-slate-500'
          }`}
        >
          <MessageCircle size={19} />
          <span>{t(locale, 'nav.whatsapp')}</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="min-h-[48px] flex-1 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold text-slate-500"
        >
          <Menu size={19} />
          <span>{tr('المزيد', 'More')}</span>
        </button>
      </nav>

      {/* Beta Feedback Widget (Phase 1b) */}
      <FeedbackWidget />
    </div>
  );
}
