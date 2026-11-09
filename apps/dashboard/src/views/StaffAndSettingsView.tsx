import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Banknote,
  Bell,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  History,
  Landmark,
  Percent,
  Save,
  Shield,
  ShieldCheck,
  Smartphone,
  Store,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { formatCairoDateTime, t } from '@matjary/i18n';
import { calculateVatPiasters, egpToPiasters, formatEgp, piastersToEgp } from '@matjary/money';
import {
  DEFAULT_PLANS,
  PermissionModules,
  PredefinedRoles,
  SensitivePermissions,
  type PermissionKey,
} from '@matjary/schemas';
import { useDashboard, type NotificationChannelPrefs } from '../state/DashboardContext';
import { downloadJsonFile } from '../utils/csv';

const EGYPTIAN_BANKS = [
  { id: 'nbe', nameAr: 'البنك الأهلي المصري (NBE)', nameEn: 'National Bank of Egypt (NBE)' },
  { id: 'misr', nameAr: 'بنك مصر (Banque Misr)', nameEn: 'Banque Misr' },
  { id: 'cib', nameAr: 'البنك التجاري الدولي (CIB)', nameEn: 'Commercial International Bank (CIB)' },
  { id: 'qnb', nameAr: 'بنك قطر الوطني (QNB)', nameEn: 'QNB Alahli' },
  { id: 'bdc', nameAr: 'بنك القاهرة (Banque du Caire)', nameEn: 'Banque du Caire' },
  { id: 'alex', nameAr: 'بنك الإسكندرية (Bank of Alexandria)', nameEn: 'Bank of Alexandria' },
  { id: 'faisal', nameAr: 'بنك فيصل الإسلامي المصري', nameEn: 'Faisal Islamic Bank of Egypt' },
  { id: 'hsbc', nameAr: 'إتش إس بي سي مصر (HSBC Egypt)', nameEn: 'HSBC Bank Egypt' },
  { id: 'aaib', nameAr: 'البنك العربي الأفريقي الدولي (AAIB)', nameEn: 'Arab African International Bank' },
  { id: 'fab', nameAr: 'بنك أبوظبي الأول مصر (FABMISR)', nameEn: 'First Abu Dhabi Bank Egypt' },
  { id: 'adib', nameAr: 'مصرف أبوظبي الإسلامي مصر (ADIB)', nameEn: 'Abu Dhabi Islamic Bank Egypt' },
  { id: 'hdb', nameAr: 'بنك التعمير والإسكان (HDB)', nameEn: 'Housing and Development Bank' },
  { id: 'ca', nameAr: 'بنك كريدي أجريكول مصر', nameEn: 'Crédit Agricole Egypt' },
  { id: 'ub', nameAr: 'المصرف المتحد (The United Bank)', nameEn: 'The United Bank' },
  { id: 'scb', nameAr: 'بنك قناة السويس (Suez Canal Bank)', nameEn: 'Suez Canal Bank' },
  { id: 'other', nameAr: 'بنك آخر (Other Bank)', nameEn: 'Other Bank' },
];

const WALLET_PROVIDERS = [
  { id: 'vodafone_cash', nameAr: 'فودافون كاش (Vodafone Cash)', nameEn: 'Vodafone Cash', code: '010' },
  { id: 'orange_cash', nameAr: 'أورنج كاش (Orange Cash)', nameEn: 'Orange Cash', code: '012' },
  { id: 'etisalat_cash', nameAr: 'اتصالات كاش (Etisalat Cash)', nameEn: 'Etisalat Cash', code: '011' },
  { id: 'we_pay', nameAr: 'وي باي (WE Pay)', nameEn: 'WE Pay', code: '015' },
  { id: 'smart_wallet', nameAr: 'محفظة بنكية ذكية (Smart Bank Wallet)', nameEn: 'Smart Bank Wallet', code: 'All' },
];

const PAYOUT_FREQUENCIES = [
  { id: 'daily', labelAr: 'تحويل يومي (Daily)', labelEn: 'Daily Payout' },
  { id: 'weekly', labelAr: 'تحويل أسبوعي — كل خميس (Weekly)', labelEn: 'Weekly Payout (Every Thursday)' },
  { id: 'monthly', labelAr: 'تحويل شهري — أول يوم في الشهر (Monthly)', labelEn: 'Monthly Payout (1st of month)' },
];

type SettingsPanelTab =
  | 'profile_tax'
  | 'payments'
  | 'notifications'
  | 'staff_rbac'
  | 'audit_log'
  | 'export_closure';

export function StaffAndSettingsView({ initialFocus }: { initialFocus: 'staff' | 'settings' }) {
  const {
    locale,
    tr,
    storeSettings,
    updateStoreSettings,
    updateStoreSettingsInApi,
    staff,
    setStaff,
    customRoles,
    setCustomRoles,
    auditLog,
    appendAuditLog,
    notificationPrefs,
    setNotificationPrefs,
    products,
    orders,
    customers,
    showToast,
    setActiveSection,
  } = useDashboard();

  const [tab, setTab] = useState<SettingsPanelTab>(
    initialFocus === 'staff' ? 'staff_rbac' : 'profile_tax',
  );

  useEffect(() => {
    setTab(initialFocus === 'staff' ? 'staff_rbac' : 'profile_tax');
  }, [initialFocus]);

  // Staff Invitation Form (FR-ACC-001, 002)
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invPhone, setInvPhone] = useState('');
  const [invRole, setInvRole] = useState<string>('order_manager');

  // Custom Granular Role Form (FR-ACC-003)
  const [customRoleName, setCustomRoleName] = useState('');
  const [customRolePerms, setCustomRolePerms] = useState<string[]>(['orders:view', 'products:view']);

  // Store Closure Form (FR-ONB-013)
  const [closureReason, setClosureReason] = useState('');
  const [closureConfirmSub, setClosureConfirmSub] = useState('');
  const [isSavingPayments, setIsSavingPayments] = useState(false);

  const handleSavePayments = async () => {
    setIsSavingPayments(true);
    try {
      await updateStoreSettingsInApi(storeSettings);
      appendAuditLog(
        'حفظ وتحديث بيانات استلام الأموال والأرباح وبوابات الدفع',
        'Saved payout settlement details and payment receiving methods',
        'settings',
      );
      showToast(
        'تم حفظ وتأكيد بيانات استلام الأموال والأرباح بنجاح!',
        'Payment receiving and payout settings saved successfully!',
      );
    } catch {
      showToast('تعذر الحفظ، يرجى إعادة المحاولة', 'Failed to save settings, please retry');
    } finally {
      setIsSavingPayments(false);
    }
  };

  const currentPlan =
    DEFAULT_PLANS.find((p) => p.code === storeSettings.currentPlanCode) ?? DEFAULT_PLANS[2];
  const activeStaffCount = staff.filter((s) => s.active).length;
  const maxStaffSeats = currentPlan.limits.maxStaff;

  const vatPreview = calculateVatPiasters(
    100000, // 1,000 EGP sample
    storeSettings.vatRatePercent,
    storeSettings.pricesIncludeVat,
  );

  const handleInviteStaff = () => {
    if (activeStaffCount >= maxStaffSeats) {
      showToast(
        `وصلت للحد الأقصى لمقاعد الموظفين في باقتك (${maxStaffSeats}) — يرجى ترقية الباقة`,
        `Staff limit (${maxStaffSeats}) reached for ${currentPlan.nameEn} — upgrade plan to invite more`,
      );
      return;
    }
    if (invName.trim().length < 2 || !invEmail.trim()) {
      showToast('أدخل اسم الموظف والبريد الإلكتروني', 'Enter staff name & email');
      return;
    }

    const customMatch = customRoles.find((r) => r.name === invRole);
    const created = {
      id: `stf-${Date.now()}`,
      name: invName.trim(),
      email: invEmail.trim(),
      phone: invPhone.trim() || '+201000000000',
      role: invRole,
      active: true,
      lastActiveAt: new Date().toISOString(),
      permissions: customMatch ? customMatch.permissions : [`${invRole}:preset`],
    };

    setStaff((prev) => [...prev, created]);
    appendAuditLog(
      `دعوة موظف جديد: ${created.name} بصلاحية (${invRole})`,
      `Invited staff member ${created.name} with role (${invRole})`,
      'staff',
    );
    setInvName('');
    setInvEmail('');
    setInvPhone('');
    showToast('تم إرسال دعوة انضمام الموظف بنجاح!', 'Staff invitation sent!');
  };

  const handleToggleStaffActive = (id: string, name: string, currentlyActive: boolean) => {
    setStaff((prev) =>
      prev.map((s) => (s.id === id ? { ...s, active: !currentlyActive } : s)),
    );
    appendAuditLog(
      currentlyActive
        ? `إيقاف فوري لحساب الموظف ${name} وإنهاء جميع جلساته النشطة (FR-ACC-004)`
        : `إعادة تفعيل حساب الموظف ${name}`,
      currentlyActive
        ? `Instantly deactivated staff ${name} & revoked active sessions (FR-ACC-004)`
        : `Reactivated staff ${name}`,
      'staff',
    );
    showToast(
      currentlyActive ? 'تم إيقاف حساب الموظف وإنهاء الجلسات فوراً' : 'تمت إعادة تفعيل حساب الموظف',
      currentlyActive ? 'Staff deactivated & sessions revoked instantly' : 'Staff account reactivated',
    );
  };

  const handleCreateCustomRole = () => {
    if (customRoleName.trim().length < 2 || customRolePerms.length === 0) {
      showToast('أدخل اسم الدور المخصص واختر صلاحية واحدة على الأقل', 'Enter role name & pick at least 1 permission');
      return;
    }
    setCustomRoles((prev) => [
      ...prev,
      {
        id: `role-${Date.now()}`,
        name: customRoleName.trim(),
        permissions: customRolePerms,
      },
    ]);
    appendAuditLog(
      `إنشاء دور صلاحيات مخصص جديد: ${customRoleName.trim()}`,
      `Created custom RBAC role: ${customRoleName.trim()}`,
      'staff',
    );
    setCustomRoleName('');
    showToast('تم إنشاء الدور المخصص بنجاح!', 'Custom role created!');
  };

  // Full Store Data Export (FR-SET-007)
  const handleFullStoreExport = () => {
    downloadJsonFile(`matjary-full-store-backup-${storeSettings.subdomain}.json`, {
      exportedAtCairo: formatCairoDateTime(new Date(), 'en'),
      storeSettings,
      products,
      orders,
      customers,
      staff,
    });
    appendAuditLog(
      'تصدير النسخة الكاملة لبيانات المتجر (FR-SET-007)',
      'Exported full portable store data archive (FR-SET-007)',
      'settings',
    );
    showToast('تم تصدير جميع بيانات المتجر في ملف JSON شامل', 'Full store data exported');
  };

  // Store Closure with 30-Day Grace Confirmation (FR-ONB-013)
  const handleCloseStore = () => {
    if (
      (closureConfirmSub || '').trim().toLowerCase() !== (storeSettings.subdomain || '').toLowerCase() ||
      closureReason.trim().length < 3
    ) {
      showToast(
        `يرجى كتابة الرابط الفرعي (${storeSettings.subdomain}) وسبب الإغلاق للتأكيد`,
        `Type exact subdomain "${storeSettings.subdomain}" and reason to confirm`,
      );
      return;
    }
    const closedAt = new Date().toISOString();
    updateStoreSettings({ storeClosedAt: closedAt, maintenanceEnabled: true });
    appendAuditLog(
      `طلب إغلاق المتجر مع بدء مهلة استبقاء البيانات ٣٠ يوماً — السبب: ${closureReason.trim()}`,
      `Initiated store closure with 30-day grace window — Reason: ${closureReason.trim()}`,
      'settings',
    );
    showToast(
      'تم إغلاق المتجر مؤقتاً مع الاحتفاظ بكامل بياناتك لمدة ٣٠ يوماً للاستعادة',
      'Store closed with 30-day data retention & reactivation grace period',
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">
          {tr('إعدادات المتجر والضرائب والدفع وفريق العمل', 'Store Settings, Payments, Staff RBAC & Audit Log')}
        </h2>
        <p className="text-xs text-slate-500">
          {tr(
            'ضريبة القيمة المضافة ١٤٪، ضبط الدفع عند الاستلام وإنستاباي والبطاقات، صلاحيات الموظفين الدقيقة، وسجل المراجعة',
            '14% VAT, COD/InstaPay/Card payment methods, granular staff roles, activity audit log & data export',
          )}
        </p>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200">
        {(
          [
            { id: 'profile_tax', ar: 'بيانات المتجر وضريبة ١٤٪', en: 'Profile & 14% VAT', icon: Store },
            { id: 'payments', ar: 'طرق وبوابات الدفع (COD / إنستاباي / بطاقات)', en: 'Payment Methods & Gateways', icon: CreditCard },
            { id: 'notifications', ar: 'قنوات الإشعارات', en: 'Notification Channels', icon: Bell },
            { id: 'staff_rbac', ar: 'فريق العمل والصلاحيات', en: 'Staff & Granular Roles', icon: Users },
            { id: 'audit_log', ar: 'سجل نشاط المالك والموظفين', en: 'Owner Audit Log', icon: History },
            { id: 'export_closure', ar: 'تصدير البيانات وإغلاق المتجر', en: 'Data Export & Closure', icon: Download },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition ${
                tab === item.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon size={14} />
              <span>{locale === 'ar' ? item.ar : item.en}</span>
            </button>
          );
        })}
      </div>

      {/* 1. STORE PROFILE, LANGUAGES & 14% VAT (FR-SET-001, 002, 003) */}
      {tab === 'profile_tax' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
            <h3 className="font-extrabold text-sm text-slate-900">
              {tr('هوية المتجر ولغات الواجهة (FR-SET-001, 002)', 'Store Profile & Storefront Languages')}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('اسم المتجر (عربي)', 'Store Name (Arabic)')}
                </label>
                <input
                  type="text"
                  value={storeSettings.storeNameAr}
                  onChange={(e) => updateStoreSettings({ storeNameAr: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('اسم المتجر (إنجليزي)', 'Store Name (English)')}
                </label>
                <input
                  type="text"
                  value={storeSettings.storeNameEn}
                  onChange={(e) => updateStoreSettings({ storeNameEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('بريد خدمة العملاء', 'Support Email')}
                </label>
                <input
                  type="email"
                  value={storeSettings.supportEmail}
                  onChange={(e) => updateStoreSettings({ supportEmail: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('هاتف المتجر', 'Support Phone')}
                </label>
                <input
                  type="text"
                  value={storeSettings.supportPhone}
                  onChange={(e) => updateStoreSettings({ supportPhone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {tr('لغات المتجر المتاحة للمشترين', 'Enabled Storefront Languages')}
              </label>
              <div className="flex gap-3 text-xs font-bold">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={storeSettings.enabledLanguages.includes('ar')}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...new Set([...storeSettings.enabledLanguages, 'ar' as const])]
                        : storeSettings.enabledLanguages.filter((l) => l !== 'ar');
                      if (next.length > 0) updateStoreSettings({ enabledLanguages: next });
                    }}
                    className="rounded text-emerald-600"
                  />
                  <span>العربية (RTL)</span>
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={storeSettings.enabledLanguages.includes('en')}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...new Set([...storeSettings.enabledLanguages, 'en' as const])]
                        : storeSettings.enabledLanguages.filter((l) => l !== 'en');
                      if (next.length > 0) updateStoreSettings({ enabledLanguages: next });
                    }}
                    className="rounded text-emerald-600"
                  />
                  <span>English (LTR)</span>
                </label>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                await updateStoreSettingsInApi(storeSettings);
                showToast('تم حفظ بيانات المتجر واللغات', 'Store profile saved');
              }}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
            >
              {t(locale, 'common.save')}
            </button>
          </div>

          {/* 14% VAT Inclusive / Exclusive & Tax Reg # (FR-SET-003) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Percent size={17} className="text-emerald-600" />
                <h3 className="font-extrabold text-sm text-slate-900">
                  {tr('ضريبة القيمة المضافة المصرية ١٤٪ (FR-SET-003)', '14% Egyptian VAT & Tax Registration (FR-SET-003)')}
                </h3>
              </div>
              <input
                type="checkbox"
                checked={storeSettings.taxEnabled}
                onChange={(e) => updateStoreSettings({ taxEnabled: e.target.checked })}
                className="w-4 h-4 rounded text-emerald-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('نسبة ضريبة القيمة المضافة (%)', 'VAT Rate (%)')}
                </label>
                <input
                  type="number"
                  value={storeSettings.vatRatePercent}
                  onChange={(e) =>
                    updateStoreSettings({ vatRatePercent: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('رقم التسجيل الضريبي المصري', 'Egyptian Tax Registration #')}
                </label>
                <input
                  type="text"
                  value={storeSettings.taxRegistrationNumber}
                  onChange={(e) => updateStoreSettings({ taxRegistrationNumber: e.target.value })}
                  placeholder="418-902-774"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                />
              </div>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold cursor-pointer">
              <span>
                {tr(
                  'أسعار المنتجات شاملة ضريبة القيمة المضافة (Tax-Inclusive)',
                  'Product prices include VAT (Tax-Inclusive)',
                )}
              </span>
              <input
                type="checkbox"
                checked={storeSettings.pricesIncludeVat}
                onChange={(e) => updateStoreSettings({ pricesIncludeVat: e.target.checked })}
                className="w-4 h-4 rounded text-emerald-600"
              />
            </label>

            {/* Live calculateVatPiasters breakdown */}
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-1">
              <p className="font-extrabold text-emerald-950">
                {tr('مثال حي على منتج بسعر 1,000.00 ج.م:', 'Live Example on EGP 1,000.00 Item:')}
              </p>
              <p>
                • {tr('الصافي قبل الضريبة:', 'Net Amount:')} {formatEgp(vatPreview.netAmountPiasters, locale)}
              </p>
              <p>
                • {tr(`الضريبة (${storeSettings.vatRatePercent}%):`, `VAT (${storeSettings.vatRatePercent}%):`)}{' '}
                {formatEgp(vatPreview.vatPiasters, locale)}
              </p>
              <p className="font-bold">
                • {tr('إجمالي الفاتورة للعميل:', 'Customer Gross Total:')}{' '}
                {formatEgp(vatPreview.grossAmountPiasters, locale)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. PAYMENT RECEIVING, PAYOUT SETTLEMENT & GATEWAY SETTINGS */}
      {tab === 'payments' && (
        <div className="space-y-6">
          {/* Header Action Bar */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Banknote size={18} />
                </div>
                <h3 className="font-extrabold text-base text-slate-900">
                  {tr('بيانات استلام الأموال والأرباح وبوابات الدفع', 'Merchant Payouts & Payment Receiving Settings')}
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {tr(
                  'حدد كيف تستلم أرباح ومستحقات متجرك (حساب بنكي / إنستاباي / محفظة كاش)، وطرق الدفع التي تتيحها لعملائك بالمتجر.',
                  'Configure how you receive your store profits & COD settlements, plus the direct payment methods offered to your customers.',
                )}
              </p>
            </div>
            <button
              type="button"
              disabled={isSavingPayments}
              onClick={handleSavePayments}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm hover:shadow transition disabled:opacity-50"
            >
              <Save size={15} />
              <span>{isSavingPayments ? tr('جاري الحفظ...', 'Saving...') : tr('حفظ جميع الإعدادات', 'Save Payment Settings')}</span>
            </button>
          </div>

          {/* CARD 1: MERCHANT PAYOUT & SETTLEMENT ACCOUNT */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-5">
            <div className="border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Landmark size={18} className="text-emerald-600" />
                <h4 className="font-extrabold text-sm sm:text-base text-slate-900">
                  {tr('١. حساب استلام أرباح التاجر ومستحقات المبيعات (Merchant Payout Account)', '1. Merchant Payout & Settlement Account')}
                </h4>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {tr(
                  'هذا الحساب هو الوجهة الرسمية لصرف أرباح مبيعاتك، ومستحقات الدفع الإلكتروني، ومبالغ شحن الدفع عند الاستلام (COD) المحصلة من شركات الشحن.',
                  'Your registered account for sales settlements, online gateway remittances, and COD collected by couriers.',
                )}
              </p>
            </div>

            {/* Payout Security Notice */}
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-950">
              <ShieldCheck size={18} className="text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  {tr('حماية الحساب المصرفي وتسوية المستحقات التلقائية', 'Secure Settlement & Automated Bank Transfers')}
                </p>
                <p className="text-emerald-800 text-[11px] mt-0.5">
                  {tr(
                    'يتم تحويل الأرباح بالجنيه المصري (EGP) لحسابك مباشرة طبقاً للجدول الزمني المختار، بعد خصم عمولات الشحن أو بوابات الدفع دون تأخير.',
                    'Earnings are deposited directly in EGP according to your chosen payout schedule, after deducting shipping fees or gateway charges.',
                  )}
                </p>
              </div>
            </div>

            {/* Payout Method Selection Tabs */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                {tr('اختر طريقة استلام الأرباح المفضلة لديك *', 'Choose Preferred Payout Method *')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'bank_account',
                    icon: Building2,
                    titleAr: 'حساب بنكي / تحويل مصرفي',
                    titleEn: 'Bank Account (ACH/IBAN)',
                    descAr: 'الأهلي، مصر، CIB، QNB وكافة البنوك',
                    descEn: 'All Egyptian Banks via IBAN',
                  },
                  {
                    id: 'instapay',
                    icon: Landmark,
                    titleAr: 'إنستاباي (InstaPay IPA)',
                    titleEn: 'InstaPay Transfer',
                    descAr: 'تحويل لحظي مباشر عبر عنوان IPA أو الموبايل',
                    descEn: 'Instant settlement to IPA or Phone',
                  },
                  {
                    id: 'mobile_wallet',
                    icon: Smartphone,
                    titleAr: 'محفظة هاتف كاش',
                    titleEn: 'Mobile Cash Wallet',
                    descAr: 'فودافون كاش، اتصالات، أورنج، وي باي',
                    descEn: 'Vodafone, Orange, Etisalat, WE',
                  },
                ].map((m) => {
                  const Icon = m.icon;
                  const isSelected = (storeSettings.payoutMethod || 'bank_account') === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateStoreSettings({ payoutMethod: m.id as any })}
                      className={`p-3.5 rounded-xl border text-start transition flex flex-col justify-between ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Icon size={18} className={isSelected ? 'text-emerald-700' : 'text-slate-500'} />
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            isSelected ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300'
                          }`}
                        >
                          {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-extrabold text-slate-900">
                          {locale === 'ar' ? m.titleAr : m.titleEn}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {locale === 'ar' ? m.descAr : m.descEn}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* DYNAMIC FORM BASED ON PAYOUT METHOD */}
            {(storeSettings.payoutMethod || 'bank_account') === 'bank_account' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {tr('اسم البنك *', 'Bank Name *')}
                    </label>
                    <select
                      value={
                        EGYPTIAN_BANKS.some((b) => b.nameAr === storeSettings.payoutBankName || b.nameEn === storeSettings.payoutBankName)
                          ? storeSettings.payoutBankName
                          : storeSettings.payoutBankName
                          ? 'other'
                          : 'البنك الأهلي المصري (NBE)'
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === 'other') {
                          updateStoreSettings({ payoutBankName: '' });
                        } else {
                          updateStoreSettings({ payoutBankName: val });
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      {EGYPTIAN_BANKS.map((b) => (
                        <option key={b.id} value={b.nameAr}>
                          {locale === 'ar' ? b.nameAr : b.nameEn}
                        </option>
                      ))}
                    </select>
                    {(!storeSettings.payoutBankName ||
                      !EGYPTIAN_BANKS.some((b) => b.nameAr === storeSettings.payoutBankName)) && (
                      <input
                        type="text"
                        placeholder={tr('اكتب اسم البنك هنا...', 'Enter custom bank name...')}
                        value={storeSettings.payoutBankName || ''}
                        onChange={(e) => updateStoreSettings({ payoutBankName: e.target.value })}
                        className="w-full mt-2 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {tr('اسم صاحب الحساب رباعياً (كما هو بالبنك) *', 'Account Beneficiary Full Name *')}
                    </label>
                    <input
                      type="text"
                      placeholder={tr('مثال: محمد أحمد إبراهيم حسن', 'e.g. Mohamed Ahmed Ibrahim')}
                      value={storeSettings.payoutBankAccountHolder || ''}
                      onChange={(e) => updateStoreSettings({ payoutBankAccountHolder: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {tr('رقم الحساب البنكي *', 'Bank Account Number *')}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="1234567890123"
                      value={storeSettings.payoutBankAccountNumber || ''}
                      onChange={(e) => updateStoreSettings({ payoutBankAccountNumber: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {tr('رقم الآيبان الدولي (IBAN) *', 'IBAN (International Bank Account Number) *')}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="EG000000000000000000000000000"
                      value={storeSettings.payoutBankIban || ''}
                      onChange={(e) => updateStoreSettings({ payoutBankIban: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white uppercase"
                    />
                    <span className="block text-[10px] text-slate-500 mt-1">
                      {tr('يبدأ بـ EG متبوعاً بـ 27 رقماً وحرفاً', 'Starts with EG followed by 27 alphanumeric digits')}
                    </span>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {tr('رمز السويفت كود (SWIFT / BIC Code) — اختياري', 'SWIFT / BIC Code (Optional)')}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="NBEGEGCX..."
                      value={storeSettings.payoutBankSwiftCode || ''}
                      onChange={(e) => updateStoreSettings({ payoutBankSwiftCode: e.target.value.toUpperCase() })}
                      className="w-full max-w-xs px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white uppercase"
                    />
                  </div>
                </div>
              </div>
            )}

            {storeSettings.payoutMethod === 'instapay' && (
              <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-purple-950 mb-1">
                      {tr('عنوان الدفع الفوري (IPA) الخاص بك *', 'Your InstaPay Address (IPA) *')}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="username@instapay"
                      value={storeSettings.payoutInstapayAddress || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateStoreSettings({
                          payoutInstapayAddress: val,
                          ...(!storeSettings.instapayAddress || storeSettings.instapayAddress === storeSettings.payoutInstapayAddress
                            ? { instapayAddress: val }
                            : {}),
                        });
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-purple-300 text-xs font-mono bg-white text-purple-950"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-purple-950 mb-1">
                      {tr('رقم الموبايل المسجل بإنستاباي *', 'InstaPay Registered Phone *')}
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      placeholder="010XXXXXXXX"
                      value={storeSettings.payoutInstapayPhone || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateStoreSettings({
                          payoutInstapayPhone: val,
                          ...(!storeSettings.instapayPhone || storeSettings.instapayPhone === storeSettings.payoutInstapayPhone
                            ? { instapayPhone: val }
                            : {}),
                        });
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-purple-300 text-xs font-mono bg-white text-purple-950"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-purple-950 mb-1">
                      {tr('الاسم المسجل في إنستاباي *', 'InstaPay Account Display Name *')}
                    </label>
                    <input
                      type="text"
                      placeholder={tr('الاسم الظاهر للمحول', 'Display name on InstaPay')}
                      value={storeSettings.payoutInstapayName || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateStoreSettings({
                          payoutInstapayName: val,
                          ...(!storeSettings.instapayName || storeSettings.instapayName === storeSettings.payoutInstapayName
                            ? { instapayName: val }
                            : {}),
                        });
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-purple-300 text-xs bg-white text-purple-950"
                    />
                  </div>
                </div>
              </div>
            )}

            {storeSettings.payoutMethod === 'mobile_wallet' && (
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-amber-950 mb-1">
                      {tr('شبكة المحفظة الإلكترونية *', 'Wallet Provider *')}
                    </label>
                    <select
                      value={storeSettings.payoutWalletProvider || 'vodafone_cash'}
                      onChange={(e) => updateStoreSettings({ payoutWalletProvider: e.target.value as any })}
                      className="w-full px-3 py-2 rounded-xl border border-amber-300 text-xs bg-white text-amber-950"
                    >
                      {WALLET_PROVIDERS.map((w) => (
                        <option key={w.id} value={w.id}>
                          {locale === 'ar' ? w.nameAr : w.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-amber-950 mb-1">
                      {tr('رقم موبايل المحفظة *', 'Wallet Phone Number *')}
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      placeholder="010XXXXXXXX"
                      value={storeSettings.payoutWalletPhone || ''}
                      onChange={(e) => updateStoreSettings({ payoutWalletPhone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-amber-300 text-xs font-mono bg-white text-amber-950"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-amber-950 mb-1">
                      {tr('اسم صاحب المحفظة *', 'Wallet Holder Full Name *')}
                    </label>
                    <input
                      type="text"
                      placeholder={tr('الاسم الرباعي لصاحب الخط', 'Holder full name')}
                      value={storeSettings.payoutWalletHolderName || ''}
                      onChange={(e) => updateStoreSettings({ payoutWalletHolderName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-amber-300 text-xs bg-white text-amber-950"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Payout Schedule / Frequency */}
            <div className="pt-2">
              <label className="block text-xs font-bold text-slate-700 mb-2">
                {tr('دورية تحويل الأرباح والمستحقات إلى حسابك *', 'Payout Settlement Frequency *')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PAYOUT_FREQUENCIES.map((freq) => {
                  const isSelected = (storeSettings.payoutFrequency || 'weekly') === freq.id;
                  return (
                    <label
                      key={freq.id}
                      className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/40 text-emerald-950 font-bold'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payout_frequency"
                        value={freq.id}
                        checked={isSelected}
                        onChange={() => updateStoreSettings({ payoutFrequency: freq.id as any })}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="text-xs">{locale === 'ar' ? freq.labelAr : freq.labelEn}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CARD 2: CUSTOMER PAYMENT RECEIVING METHODS (STOREFRONT) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-5">
            <div className="border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Wallet size={18} className="text-indigo-600" />
                <h4 className="font-extrabold text-sm sm:text-base text-slate-900">
                  {tr('٢. طرق وبيانات استلام أموال الطلبات من عملائك (Customer Payment Methods)', '2. Customer Direct Payment Methods at Checkout')}
                </h4>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {tr(
                  'اضبط طرق الدفع التي تظهر للمشترين في صفحة إنهاء الطلب بمتجرك، وبيانات حساباتك التي يحولون الأموال إليها.',
                  'Configure payment options displayed to buyers at checkout, including InstaPay, mobile wallets, wire transfers and COD.',
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* 2.1 InstaPay Customer Transfer */}
              <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />
                    <span className="text-xs font-extrabold text-purple-950">
                      {tr('الدفع عبر إنستاباي (InstaPay)', 'InstaPay Manual Transfer')}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={storeSettings.instapayEnabled}
                    onChange={(e) => updateStoreSettings({ instapayEnabled: e.target.checked })}
                    className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                  />
                </div>

                {storeSettings.instapayEnabled && (
                  <div className="space-y-2.5 pt-1 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-purple-900 mb-1">
                        {tr('عنوان إنستاباي (IPA) لتحويل العميل إليه *', 'Store InstaPay Address (IPA) *')}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        placeholder="yourstore@instapay"
                        value={storeSettings.instapayAddress || ''}
                        onChange={(e) => updateStoreSettings({ instapayAddress: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-purple-300 font-mono bg-white text-purple-950"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-purple-900 mb-1">
                          {tr('رقم الهاتف للتحويل', 'Phone Number for InstaPay')}
                        </label>
                        <input
                          type="tel"
                          dir="ltr"
                          placeholder="010XXXXXXXX"
                          value={storeSettings.instapayPhone || ''}
                          onChange={(e) => updateStoreSettings({ instapayPhone: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-purple-300 font-mono bg-white text-purple-950"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-purple-900 mb-1">
                          {tr('الاسم الظاهر للعميل', 'Display Account Name')}
                        </label>
                        <input
                          type="text"
                          placeholder={tr('اسم متجرك أو صاحب الحساب', 'Store / Holder Name')}
                          value={storeSettings.instapayName || ''}
                          onChange={(e) => updateStoreSettings({ instapayName: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-purple-300 bg-white text-purple-950"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-purple-900 mb-1">
                        {tr('تعليمات التحويل للعميل', 'Buyer Transfer Instructions')}
                      </label>
                      <textarea
                        rows={2}
                        value={storeSettings.instapayInstructionsAr || ''}
                        onChange={(e) => updateStoreSettings({ instapayInstructionsAr: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-purple-300 bg-white text-[11px] text-purple-950"
                        placeholder={tr('يرجى تحويل القيمة وكتابة رقم الطلب في خانة الملاحظات...', 'Enter instructions...')}
                      />
                    </div>

                    <label className="flex items-center gap-2 pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={storeSettings.instapayRequireReceipt ?? true}
                        onChange={(e) => updateStoreSettings({ instapayRequireReceipt: e.target.checked })}
                        className="w-3.5 h-3.5 rounded text-purple-600 focus:ring-purple-500"
                      />
                      <span className="text-[11px] text-purple-900 font-bold">
                        {tr('طلب رفع صورة إيصال التحويل عند إتمام الطلب', 'Require buyer to upload transfer receipt')}
                      </span>
                    </label>
                  </div>
                )}
              </div>

              {/* 2.2 Mobile Wallets Customer Transfer */}
              <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                    <span className="text-xs font-extrabold text-amber-950">
                      {tr('المحافظ الإلكترونية (فودافون كاش / اتصالات / أورنج / وي)', 'Mobile Wallets (Vodafone/Etisalat/Orange/WE)')}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={storeSettings.walletTransferEnabled ?? true}
                    onChange={(e) => updateStoreSettings({ walletTransferEnabled: e.target.checked })}
                    className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                  />
                </div>

                {(storeSettings.walletTransferEnabled ?? true) && (
                  <div className="space-y-2.5 pt-1 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-amber-900 mb-1">
                          {tr('شبكة المحفظة', 'Wallet Network')}
                        </label>
                        <select
                          value={storeSettings.walletProvider || 'vodafone_cash'}
                          onChange={(e) => updateStoreSettings({ walletProvider: e.target.value as any })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-xs text-amber-950"
                        >
                          {WALLET_PROVIDERS.map((w) => (
                            <option key={w.id} value={w.id}>
                              {locale === 'ar' ? w.nameAr : w.nameEn}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-amber-900 mb-1">
                          {tr('رقم المحفظة لاستلام التحويل *', 'Wallet Phone Number *')}
                        </label>
                        <input
                          type="tel"
                          dir="ltr"
                          placeholder="010XXXXXXXX"
                          value={storeSettings.walletPhoneNumber || ''}
                          onChange={(e) => updateStoreSettings({ walletPhoneNumber: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 font-mono bg-white text-amber-950"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-amber-900 mb-1">
                        {tr('اسم صاحب المحفظة', 'Wallet Holder Name')}
                      </label>
                      <input
                        type="text"
                        placeholder={tr('الاسم الرباعي أو اسم المتجر', 'Holder full name')}
                        value={storeSettings.walletHolderName || ''}
                        onChange={(e) => updateStoreSettings({ walletHolderName: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-amber-950"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-amber-900 mb-1">
                        {tr('تعليمات التحويل للعميل', 'Buyer Wallet Instructions')}
                      </label>
                      <textarea
                        rows={2}
                        value={storeSettings.walletInstructionsAr || ''}
                        onChange={(e) => updateStoreSettings({ walletInstructionsAr: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-[11px] text-amber-950"
                        placeholder={tr('يرجى تحويل المبلغ عبر كاش وإرفاق صورة رسالة التأكيد...', 'Enter instructions...')}
                      />
                    </div>

                    <label className="flex items-center gap-2 pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={storeSettings.walletRequireReceipt ?? true}
                        onChange={(e) => updateStoreSettings({ walletRequireReceipt: e.target.checked })}
                        className="w-3.5 h-3.5 rounded text-amber-600 focus:ring-amber-500"
                      />
                      <span className="text-[11px] text-amber-900 font-bold">
                        {tr('طلب رفع صورة رسالة التأكيد أو الإيصال', 'Require buyer to upload wallet confirmation')}
                      </span>
                    </label>
                  </div>
                )}
              </div>

              {/* 2.3 Direct Bank Wire */}
              <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                    <span className="text-xs font-extrabold text-blue-950">
                      {tr('التحويل البنكي المباشر (Direct Bank Transfer)', 'Direct Bank Wire')}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={storeSettings.bankTransferEnabled ?? false}
                    onChange={(e) => updateStoreSettings({ bankTransferEnabled: e.target.checked })}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                </div>

                {storeSettings.bankTransferEnabled && (
                  <div className="space-y-2.5 pt-1 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-blue-900 mb-1">
                          {tr('اسم البنك', 'Bank Name')}
                        </label>
                        <input
                          type="text"
                          placeholder={tr('البنك التجاري الدولي CIB', 'CIB Bank')}
                          value={storeSettings.bankName || ''}
                          onChange={(e) => updateStoreSettings({ bankName: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-blue-300 bg-white text-blue-950"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-blue-900 mb-1">
                          {tr('اسم صاحب الحساب', 'Account Holder')}
                        </label>
                        <input
                          type="text"
                          value={storeSettings.bankAccountHolder || ''}
                          onChange={(e) => updateStoreSettings({ bankAccountHolder: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-blue-300 bg-white text-blue-950"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-blue-900 mb-1">
                        {tr('رقم الحساب أو الآيبان (IBAN)', 'Account Number or IBAN')}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        placeholder="EG..."
                        value={storeSettings.bankIban || storeSettings.bankAccountNumber || ''}
                        onChange={(e) => updateStoreSettings({ bankIban: e.target.value, bankAccountNumber: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-blue-300 font-mono bg-white text-blue-950"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 2.4 Cash on Delivery (COD) */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                    <span className="text-xs font-extrabold text-slate-900">
                      {tr('الدفع نقداً عند الاستلام (Cash on Delivery - COD)', 'Cash on Delivery (COD)')}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={storeSettings.codEnabled}
                    onChange={(e) => updateStoreSettings({ codEnabled: e.target.checked })}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                </div>

                {storeSettings.codEnabled && (
                  <div className="space-y-2.5 pt-1 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        {tr('رسوم خدمة إضافية للدفع عند الاستلام (ج.م — 0 بدون رسوم)', 'Optional COD Handling Surcharge (EGP)')}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          value={piastersToEgp(storeSettings.codFeePiasters)}
                          onChange={(e) =>
                            updateStoreSettings({
                              codFeePiasters: egpToPiasters(Math.max(0, Number(e.target.value) || 0)),
                            })
                          }
                          className="w-32 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                        <span className="text-xs font-bold text-slate-500">ج.م</span>
                      </div>
                      <span className="block text-[10px] text-slate-500 mt-1">
                        {tr('تضاف تلقائياً لإجمالي الطلب عند اختيار العميل الدفع عند الاستلام.', 'Automatically added to order total when buyer selects COD.')}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* CARD 3: ELECTRONIC GATEWAY (PAYMOB / KASHIER / CARDS / MEEZA) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CreditCard size={18} className="text-slate-700" />
                <h4 className="font-extrabold text-sm sm:text-base text-slate-900">
                  {tr('٣. بوابة الدفع الإلكتروني (بطاقات فيزا، ماستركارد، ميزة، فوري)', '3. Online Card Payment Gateway (Paymob / Kashier)')}
                </h4>
              </div>
              <input
                type="checkbox"
                checked={storeSettings.paymobConnected}
                onChange={(e) => updateStoreSettings({ paymobConnected: e.target.checked })}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
            </div>

            {storeSettings.paymobConnected ? (
              <div className="space-y-3.5 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {tr('مفتاح الـ API المشفر (Encrypted in KMS Vault)', 'Gateway API Key (Encrypted in KMS Vault)')}
                  </label>
                  <input
                    type="password"
                    value={storeSettings.paymobApiKey || ''}
                    onChange={(e) => updateStoreSettings({ paymobApiKey: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Card / Meeza ID
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={storeSettings.paymobCardIntegrationId || ''}
                      onChange={(e) => updateStoreSettings({ paymobCardIntegrationId: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Mobile Wallet ID
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={storeSettings.paymobWalletIntegrationId || ''}
                      onChange={(e) => updateStoreSettings({ paymobWalletIntegrationId: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Fawry Ref ID
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={storeSettings.paymobFawryIntegrationId || ''}
                      onChange={(e) => updateStoreSettings({ paymobFawryIntegrationId: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono bg-white"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                {tr(
                  'قم بتفعيل خيار بوابة الدفع إذا كان لديك حساب لدى Paymob أو Kashier لقبول البطاقات البنكية وميزة مباشرة.',
                  'Enable this option if you have an active Paymob or Kashier account to accept cards and Meeza online.',
                )}
              </p>
            )}
          </div>

          {/* BOTTOM SAVE BUTTON */}
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <CheckCircle2 size={16} className="text-emerald-600" />
              <span>
                {tr(
                  'يتم حفظ التعديلات وحمايتها بتشفير متقدم، وتنعكس مباشرة على صفحة متجرك.',
                  'Settings are saved with enterprise encryption and immediately reflected on your storefront.',
                )}
              </span>
            </div>
            <button
              type="button"
              disabled={isSavingPayments}
              onClick={handleSavePayments}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm transition disabled:opacity-50"
            >
              <Save size={15} />
              <span>{isSavingPayments ? tr('جاري الحفظ...', 'Saving...') : tr('حفظ جميع بيانات استلام الأموال والأرباح', 'Save All Payment & Payout Settings')}</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. NOTIFICATION CHANNEL PREFERENCES (FR-NTF-002) */}
      {tab === 'notifications' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
            {tr('تفضيلات قنوات تنبيه التاجر (FR-NTF-002)', 'Merchant Notification Channel Matrix (FR-NTF-002)')}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="p-3 text-start">{tr('الحدث', 'Event Trigger')}</th>
                  <th className="p-3 text-center">PWA Web Push</th>
                  <th className="p-3 text-center">Email</th>
                  <th className="p-3 text-center">WhatsApp Alert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(
                  [
                    { key: 'newOrder', ar: 'وصول طلب جديد', en: 'New Order Received' },
                    { key: 'instapayReceipt', ar: 'إرفاق إيصال إنستاباي للمراجعة', en: 'InstaPay Receipt Uploaded' },
                    { key: 'lowStock', ar: 'تنبيه مخزون منخفض أو نافد', en: 'Low / Out-of-Stock Alert' },
                    { key: 'dailySummary', ar: 'ملخص المبيعات اليومي (٩ مساءً)', en: 'Daily Sales Digest' },
                    { key: 'billingAlerts', ar: 'فواتير وتجديد الاشتراك', en: 'Subscription & Billing Alerts' },
                  ] as Array<{ key: keyof NotificationChannelPrefs; ar: string; en: string }>
                ).map((row) => (
                  <tr key={row.key}>
                    <td className="p-3 font-bold text-slate-800">
                      {locale === 'ar' ? row.ar : row.en}
                    </td>
                    {(['push', 'email', 'whatsapp'] as const).map((ch) => (
                      <td key={ch} className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={notificationPrefs[row.key][ch]}
                          onChange={(e) =>
                            setNotificationPrefs((prev) => ({
                              ...prev,
                              [row.key]: { ...prev[row.key], [ch]: e.target.checked },
                            }))
                          }
                          className="w-4 h-4 rounded text-emerald-600"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. STAFF INVITATIONS, GRANULAR ROLES & INSTANT DEACTIVATION (FR-ACC-001–004) */}
      {tab === 'staff_rbac' && (
        <div className="space-y-5">
          {/* Plan Seat Meter + Invite Form */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-900">
                  {tr('دعوة عضو لفريق العمل (FR-ACC-001)', 'Invite Staff Member')}
                </h3>
                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {activeStaffCount} / {maxStaffSeats} {tr('مقاعد', 'seats')}
                </span>
              </div>

              {activeStaffCount >= maxStaffSeats && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
                  <span>{tr('استنفدت مقاعد الباقة الحالية', 'Plan seat limit reached')}</span>
                  <button
                    type="button"
                    onClick={() => setActiveSection('billing')}
                    className="font-extrabold underline"
                  >
                    {t(locale, 'common.upgradePlan')}
                  </button>
                </div>
              )}

              <input
                type="text"
                value={invName}
                onChange={(e) => setInvName(e.target.value)}
                placeholder={tr('اسم الموظف *', 'Staff Name *')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <input
                type="email"
                value={invEmail}
                onChange={(e) => setInvEmail(e.target.value)}
                placeholder="staff@store.eg *"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <input
                type="text"
                value={invPhone}
                onChange={(e) => setInvPhone(e.target.value)}
                placeholder="010..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <select
                value={invRole}
                onChange={(e) => setInvRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
              >
                {PredefinedRoles.filter((r) => r !== 'owner').map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
                {customRoles.map((cr) => (
                  <option key={cr.id} value={cr.name}>
                    ★ {cr.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleInviteStaff}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <UserPlus size={14} />
                <span>{tr('إرسال دعوة الانضمام', 'Send Staff Invite')}</span>
              </button>
            </div>

            {/* Staff Roster + Instant Deactivation (FR-ACC-004) */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-100 font-extrabold text-sm text-slate-900">
                {tr('أعضاء الفريق والإيقاف الفوري للجلسات (FR-ACC-004)', 'Active Staff & Instant Session Revocation')}
              </div>
              <div className="divide-y divide-slate-100">
                {staff.map((member) => (
                  <div
                    key={member.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{member.name}</span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">
                          {member.role}
                        </span>
                        {!member.active && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-700">
                            {tr('موقوف', 'Deactivated')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {member.email} • {member.phone} •{' '}
                        {formatCairoDateTime(member.lastActiveAt, locale)}
                      </p>
                    </div>

                    {member.role !== 'owner' && (
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleStaffActive(member.id, member.name, member.active)
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${
                          member.active
                            ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {member.active
                          ? tr('إيقاف فوري وإنهاء الجلسات', 'Instant Deactivate')
                          : tr('إعادة التفعيل', 'Reactivate')}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Custom Granular Role Builder (FR-ACC-003) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-2">
              <Shield size={17} className="text-indigo-600" />
              <h3 className="font-extrabold text-sm text-slate-900">
                {tr('منشئ الأدوار المخصصة الدقيقة (Granular RBAC — FR-ACC-003)', 'Custom Granular Role Builder (FR-ACC-003)')}
              </h3>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={customRoleName}
                onChange={(e) => setCustomRoleName(e.target.value)}
                placeholder={tr('اسم الدور المخصص (مثال: محاسب المراجعة)', 'Custom Role Name (e.g., Store Accountant)')}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <button
                type="button"
                onClick={handleCreateCustomRole}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                {tr('حفظ الدور المخصص', 'Save Custom Role')}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {PermissionModules.map((mod) => (
                <div key={mod} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5">
                  <p className="font-extrabold text-xs uppercase text-slate-800">{mod}</p>
                  <div className="flex flex-wrap gap-2">
                    {(['view', 'create', 'edit', 'delete'] as const).map((act) => {
                      const key = `${mod}:${act}` as PermissionKey;
                      const isSensitive = SensitivePermissions.includes(key);
                      const checked = customRolePerms.includes(key);
                      return (
                        <label
                          key={key}
                          className={`inline-flex items-center gap-1 text-[11px] cursor-pointer ${
                            isSensitive ? 'text-amber-800 font-bold' : 'text-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setCustomRolePerms((prev) =>
                                e.target.checked ? [...prev, key] : prev.filter((k) => k !== key),
                              )
                            }
                            className="rounded text-indigo-600"
                          />
                          <span>{act}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. OWNER ACTIVITY AUDIT LOG (FR-ACC-005) */}
      {tab === 'audit_log' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
              {tr('سجل مراجعة نشاط المالك والموظفين غير القابل للتعديل (FR-ACC-005)', 'Immutable Owner & Staff Activity Audit Log (FR-ACC-005)')}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="p-3 text-start">{tr('التوقيت (القاهرة)', 'Cairo Timestamp')}</th>
                  <th className="p-3 text-start">{tr('المسؤول والدور', 'Actor & Role')}</th>
                  <th className="p-3 text-start">{tr('القسم', 'Module')}</th>
                  <th className="p-3 text-start">{tr('تفاصيل الإجراء', 'Action Recorded')}</th>
                  <th className="p-3 text-start">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLog.map((entry) => (
                  <tr key={entry.id}>
                    <td className="p-3 text-slate-500 whitespace-nowrap">
                      {formatCairoDateTime(entry.timestamp, locale)}
                    </td>
                    <td className="p-3 font-bold text-slate-900">
                      {entry.actor}{' '}
                      <span className="text-[10px] font-mono text-indigo-600">({entry.role})</span>
                    </td>
                    <td className="p-3 uppercase font-mono text-[11px] text-slate-600">
                      {entry.module}
                    </td>
                    <td className="p-3 font-semibold text-slate-800">
                      {locale === 'ar' ? entry.actionAr : entry.actionEn}
                    </td>
                    <td className="p-3 font-mono text-slate-400">{entry.ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. FULL STORE DATA EXPORT & 30-DAY GRACE STORE CLOSURE (FR-SET-007, FR-ONB-013) */}
      {tab === 'export_closure' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3 h-fit">
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
              {tr('تصدير كامل بيانات المتجر القابلة للنقل (FR-SET-007)', 'Full Store Data Portability Export (FR-SET-007)')}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                'قم بتحميل نسخة كاملة من كتالوج المنتجات، الطلبات، العملاء، وإعدادات المتجر بصيغة JSON قياسية في أي وقت.',
                'Download a complete machine-readable JSON archive of your products, orders, customers, and settings anytime.',
              )}
            </p>
            <button
              type="button"
              onClick={handleFullStoreExport}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <Download size={15} />
              <span>{tr('تحميل النسخة الكاملة لبيانات المتجر (JSON)', 'Export Full Store Archive')}</span>
            </button>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-rose-200 space-y-3">
            <div className="flex items-center gap-2 text-rose-700">
              <AlertOctagon size={18} />
              <h3 className="font-extrabold text-sm sm:text-base">
                {tr('إغلاق المتجر مع مهلة استعادة ٣٠ يوماً (FR-ONB-013)', 'Close Store with 30-Day Grace Period (FR-ONB-013)')}
              </h3>
            </div>
            <p className="text-xs text-slate-600">
              {tr(
                'عند الإغلاق تتوقف واجهة الشراء والتجديد التلقائي فوراً، ونحتفظ بجميع بياناتك لمدة ٣٠ يوماً لإعادة التفعيل قبل الحذف النهائي.',
                'Closing suspends public checkout & billing immediately while retaining all store data for 30 days so you can reactivate anytime.',
              )}
            </p>

            {storeSettings.storeClosedAt ? (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs space-y-2">
                <p className="font-extrabold text-rose-900">
                  {tr('المتجر في مهلة الإغلاق المؤقت (٣٠ يوماً)', 'Store is in 30-day closure grace window')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    updateStoreSettings({ storeClosedAt: undefined, maintenanceEnabled: false });
                    showToast('تمت إعادة تفعيل المتجر بنجاح!', 'Store reactivated!');
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold"
                >
                  {tr('إلغاء الإغلاق وإعادة التفعيل الآن', 'Reactivate Store Now')}
                </button>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  value={closureReason}
                  onChange={(e) => setClosureReason(e.target.value)}
                  placeholder={tr('سبب الإغلاق (موسمي / تصفية نشاط)...', 'Reason for closing store...')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
                <input
                  type="text"
                  value={closureConfirmSub}
                  onChange={(e) => setClosureConfirmSub(e.target.value)}
                  placeholder={`${tr('اكتب رابط المتجر للتأكيد:', 'Type subdomain to confirm:')} ${storeSettings.subdomain}`}
                  className="w-full px-3 py-2 rounded-xl border border-rose-300 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={handleCloseStore}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  {tr('تأكيد إغلاق المتجر (مهلة ٣٠ يوماً)', 'Confirm Store Closure (30-Day Grace)')}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
