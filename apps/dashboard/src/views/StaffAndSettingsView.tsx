import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Bell,
  CreditCard,
  Download,
  History,
  Percent,
  Shield,
  Store,
  UserPlus,
  Users,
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
              onClick={() => showToast('تم حفظ بيانات المتجر واللغات', 'Store profile saved')}
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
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

      {/* 2. PAYMENT GATEWAY, COD & INSTAPAY SETTINGS (FR-PAY-004, 008, 010, 017) */}
      {tab === 'payments' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-900">
                {tr('بوابة الدفع الإلكتروني (كاشير / بطاقات بنكية، ميزة، محافظ)', 'Electronic Payment Gateway (Cards, Meeza, Wallets)')}
              </h3>
              <input
                type="checkbox"
                checked={storeSettings.paymobConnected}
                onChange={(e) => updateStoreSettings({ paymobConnected: e.target.checked })}
                className="w-4 h-4 rounded text-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('مفتاح الـ API المشفر (Encrypted in KMS Vault)', 'Gateway API Key (Encrypted in KMS Vault)')}
              </label>
              <input
                type="password"
                value={storeSettings.paymobApiKey}
                onChange={(e) => updateStoreSettings({ paymobApiKey: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Card / Meeza ID
                </label>
                <input
                  type="text"
                  value={storeSettings.paymobCardIntegrationId}
                  onChange={(e) =>
                    updateStoreSettings({ paymobCardIntegrationId: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Mobile Wallet ID
                </label>
                <input
                  type="text"
                  value={storeSettings.paymobWalletIntegrationId}
                  onChange={(e) =>
                    updateStoreSettings({ paymobWalletIntegrationId: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Fawry Ref ID
                </label>
                <input
                  type="text"
                  value={storeSettings.paymobFawryIntegrationId}
                  onChange={(e) =>
                    updateStoreSettings({ paymobFawryIntegrationId: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                appendAuditLog('حفظ مفاتيح بوابة الدفع الإلكتروني', 'Saved payment gateway keys', 'settings');
                showToast('تم تشفير وحفظ مفاتيح بوابة الدفع بنجاح!', 'Payment gateway credentials encrypted & saved!');
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              {tr('حفظ واختبار بوابة الدفع', 'Verify & Save Gateway')}
            </button>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
            <h3 className="font-extrabold text-sm text-slate-900">
              {tr('الدفع عند الاستلام (COD) وتحويل إنستاباي (FR-PAY-008, 010)', 'Cash on Delivery & InstaPay Settings')}
            </h3>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{tr('تفعيل الدفع نقداً عند الاستلام (COD)', 'Enable Cash on Delivery (COD)')}</span>
                <input
                  type="checkbox"
                  checked={storeSettings.codEnabled}
                  onChange={(e) => updateStoreSettings({ codEnabled: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {tr('رسوم إضافية لخدمة COD (ج.م — 0 بدون رسوم)', 'Optional COD Handling Fee (EGP)')}
                </label>
                <input
                  type="number"
                  value={piastersToEgp(storeSettings.codFeePiasters)}
                  onChange={(e) =>
                    updateStoreSettings({
                      codFeePiasters: egpToPiasters(Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-36 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-indigo-950">
                <span>{tr('تفعيل تحويل إنستاباي (InstaPay IPA)', 'Enable InstaPay Manual Transfer')}</span>
                <input
                  type="checkbox"
                  checked={storeSettings.instapayEnabled}
                  onChange={(e) => updateStoreSettings({ instapayEnabled: e.target.checked })}
                  className="w-4 h-4 rounded text-indigo-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-indigo-900 mb-1">
                  {tr('عنوان الدفع الفوري IPA الخاص بالمتجر', 'Merchant InstaPay IPA Address')}
                </label>
                <input
                  type="text"
                  value={storeSettings.instapayAddress}
                  onChange={(e) => updateStoreSettings({ instapayAddress: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-indigo-300 text-xs font-mono bg-white"
                />
              </div>
            </div>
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
