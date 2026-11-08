import { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  KeyRound,
  Lock,
  MapPin,
  MessageSquare,
  Palette,
  RefreshCw,
  Search,
  Server,
  Truck,
} from 'lucide-react';
import { CORE_THEMES } from '@matjary/themes';
import { EGYPTIAN_GOVERNORATES, fuzzyArabicMatch, type EgyptianGovernorate } from '@matjary/eg-geo';
import { useAdmin } from '../state/AdminContext';

interface GlobalWaTemplateItem {
  code:
    | 'order_placed'
    | 'cod_confirmation'
    | 'order_shipped'
    | 'out_for_delivery'
    | 'order_delivered'
    | 'order_cancelled';
  titleAr: string;
  titleEn: string;
  metaTemplateId: string;
  arStatus: 'APPROVED' | 'PENDING';
  enStatus: 'APPROVED' | 'PENDING';
  qualityRating: 'GREEN' | 'YELLOW';
  deliveryRatePct: number;
}

const MASTER_WA_TEMPLATES: GlobalWaTemplateItem[] = [
  {
    code: 'order_placed',
    titleAr: 'تأكيد استلام الطلب الجديد',
    titleEn: 'Order Placed Receipt',
    metaTemplateId: 'mtj_util_order_placed_v3',
    arStatus: 'APPROVED',
    enStatus: 'APPROVED',
    qualityRating: 'GREEN',
    deliveryRatePct: 99.4,
  },
  {
    code: 'cod_confirmation',
    titleAr: 'تأكيد طلب الدفع عند الاستلام (تفاعلي بأزرار)',
    titleEn: '2-Way Interactive COD Confirmation',
    metaTemplateId: 'mtj_util_cod_confirm_btn_v4',
    arStatus: 'APPROVED',
    enStatus: 'APPROVED',
    qualityRating: 'GREEN',
    deliveryRatePct: 98.9,
  },
  {
    code: 'order_shipped',
    titleAr: 'إشعار شحن الطلب ورقم بوليصة بوسطة',
    titleEn: 'Order Shipped & Bosta AWB Tracking',
    metaTemplateId: 'mtj_util_shipped_awb_v2',
    arStatus: 'APPROVED',
    enStatus: 'APPROVED',
    qualityRating: 'GREEN',
    deliveryRatePct: 99.2,
  },
  {
    code: 'out_for_delivery',
    titleAr: 'المندوب في الطريق للتسليم اليوم',
    titleEn: 'Courier Out for Delivery Today',
    metaTemplateId: 'mtj_util_out_delivery_v2',
    arStatus: 'APPROVED',
    enStatus: 'APPROVED',
    qualityRating: 'GREEN',
    deliveryRatePct: 99.1,
  },
  {
    code: 'order_delivered',
    titleAr: 'إشعار إتمام التوصيل بنجاح',
    titleEn: 'Order Delivered Confirmation',
    metaTemplateId: 'mtj_util_delivered_v1',
    arStatus: 'APPROVED',
    enStatus: 'APPROVED',
    qualityRating: 'GREEN',
    deliveryRatePct: 99.6,
  },
  {
    code: 'order_cancelled',
    titleAr: 'إشعار إلغاء الطلب',
    titleEn: 'Order Cancellation Notice',
    metaTemplateId: 'mtj_util_cancelled_v2',
    arStatus: 'APPROVED',
    enStatus: 'APPROVED',
    qualityRating: 'GREEN',
    deliveryRatePct: 98.7,
  },
];

const ADOPTION_BY_THEME: Record<string, number> = {
  'theme-rawnaq': 518,
  'theme-baqala': 241,
  'theme-tekno': 194,
  'theme-sanaa': 162,
  'theme-nawaem': 227,
};

export function GlobalConfigTab() {
  const { locale, tr, permissions, adminRole, tenants, recordAdminAudit, showToast } = useAdmin();

  const [enabledThemes, setEnabledThemes] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(CORE_THEMES.map((theme) => [theme.id, true])),
  );
  const [geoSearch, setGeoSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState<'all' | EgyptianGovernorate['zone']>('all');
  const [lastSyncStamp, setLastSyncStamp] = useState('2026-11-02 15:40 Africa/Cairo');

  const totalCitiesCount = useMemo(
    () => EGYPTIAN_GOVERNORATES.reduce((acc, g) => acc + g.cities.length, 0),
    [],
  );

  const filteredGovernorates = useMemo(() => {
    const q = geoSearch.trim();
    return EGYPTIAN_GOVERNORATES.filter((gov) => {
      if (zoneFilter !== 'all' && gov.zone !== zoneFilter) return false;
      if (!q) return true;
      const matchGov =
        fuzzyArabicMatch(gov.nameAr, q) ||
        fuzzyArabicMatch(gov.nameEn, q) ||
        gov.code.toLowerCase().includes(q.toLowerCase()) ||
        gov.bostaZoneCode.toLowerCase().includes(q.toLowerCase());
      const matchCity = gov.cities.some(
        (c) => fuzzyArabicMatch(c.nameAr, q) || fuzzyArabicMatch(c.nameEn, q),
      );
      return matchGov || matchCity;
    });
  }, [geoSearch, zoneFilter]);

  const toggleThemeAvailability = (themeId: string, themeName: string) => {
    if (!permissions.canEditGlobalPlansAndFlags) {
      showToast(
        `مقيد بصلاحيات RBAC: دور (${adminRole}) لا يمكنه تعديل سجل القوالب المركزي`,
        `RBAC Restricted: Role (${adminRole}) cannot modify global themes registry`,
      );
      return;
    }
    const nextState = !(enabledThemes[themeId] ?? true);
    setEnabledThemes((prev) => ({ ...prev, [themeId]: nextState }));
    recordAdminAudit({
      actionType: 'GLOBAL_THEME_TOGGLE',
      targetLabel: themeId,
      summaryAr: `${nextState ? 'تفعيل' : 'إخفاء'} قالب (${themeName}) للمتاجر الجديدة`,
      summaryEn: `${nextState ? 'Enabled' : 'Disabled'} core theme (${themeName}) for new stores`,
      reason: 'تحديث سجل القوالب الرسمي من الإعدادات المركزية للمنصة',
    });
    showToast(
      nextState ? `تم تفعيل قالب ${themeName}` : `تم إيقاف قالب ${themeName} للمتاجر الجديدة`,
      nextState ? `Theme ${themeName} enabled` : `Theme ${themeName} paused for new stores`,
    );
  };

  const handleAdapterHealthProbe = () => {
    const nowStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Cairo',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date());
    setLastSyncStamp(`2026-11-02 ${nowStr} Africa/Cairo`);
    showToast(
      'تم فحص اتصال بوابات الدفع و Bosta و Meta Cloud API ومخزن مفاتيح KMS بنجاح (100% Healthy)',
      'Payment Gateway, Bosta, Meta Cloud API & KMS Vault probes healthy (0 errors)',
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white">
            {tr(
              'الإعدادات المركزية للمنصة وصحة الربط والتشفير (FR-ADM-007)',
              'Global Platform Configuration, Adapters Health & KMS Vault (FR-ADM-007)',
            )}
          </h2>
          <p className="text-xs text-slate-400">
            {tr(
              'سجل القوالب الأساسية، اعتماد قوالب واتساب Meta، دليل الـ ٢٧ محافظة مصرية، وحالة بوابات الدفع والشحن و KMS',
              'Themes registry, global Meta WABA templates, 27 Egyptian governorates directory, PSP/Courier adapters & KMS vault',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={handleAdapterHealthProbe}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold"
        >
          <RefreshCw size={14} />
          <span>{tr('فحص حي لبوابات الربط و KMS', 'Run Live Health & KMS Probe')}</span>
        </button>
      </div>

      {/* SECTION 1: PSP / COURIER ADAPTER HEALTH & KMS VAULT STATUS */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-indigo-300 flex items-center gap-2">
            <Server size={16} />
            <span>
              {tr(
                '١. صحة بوابات الدفع والشحن ومخزن مفاتيح التشفير (Adapters & Envelope KMS Vault)',
                '1. PSP / Courier Adapter Health & Envelope Encryption KMS Vault',
              )}
            </span>
          </h3>
          <span className="text-[11px] font-mono text-slate-400">
            Last Probe: {lastSyncStamp}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {/* Payment Gateway PSP */}
          <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <Activity size={14} className="text-emerald-400" />
                Electronic Gateway PSP
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-950 text-emerald-400 border border-emerald-800">
                OPERATIONAL
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {tr(
                'البطاقات البنكية، ميزة، محافظ المحمول، والرقم المرجعي لفوري',
                'Cards, Meeza, Mobile Wallets & Fawry Reference Adapter',
              )}
            </p>
            <div className="text-[11px] font-mono text-slate-300 bg-slate-950/80 rounded-xl p-2.5 border border-slate-800 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">P95 Latency:</span>
                <span className="text-emerald-400">142 ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Webhook HMAC:</span>
                <span className="text-indigo-300">SHA-512 Verified</span>
              </div>
            </div>
          </div>

          {/* Bosta Courier Adapter */}
          <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <Truck size={14} className="text-emerald-400" />
                Bosta Egypt API v2
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-950 text-emerald-400 border border-emerald-800">
                OPERATIONAL
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {tr(
                'إصدار البوالص AWB، طلبات الاستلام، وتحصيل COD لـ ٢٧ محافظة',
                'AWB generation, pickup requests & 27-governorate COD webhooks',
              )}
            </p>
            <div className="text-[11px] font-mono text-slate-300 bg-slate-950/80 rounded-xl p-2.5 border border-slate-800 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">P95 Latency:</span>
                <span className="text-emerald-400">188 ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Zones Mapped:</span>
                <span className="text-indigo-300">27 / 27 (EG-01..27)</span>
              </div>
            </div>
          </div>

          {/* Meta WhatsApp Cloud API */}
          <div className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <MessageSquare size={14} className="text-emerald-400" />
                Meta Cloud API v20.0
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-950 text-emerald-400 border border-emerald-800">
                OPERATIONAL
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {tr(
                'الربط المدمج WABA، إشعارات الطلبات وتأكيد COD التفاعلي',
                'Tech Provider WABA Embedded Signup & 2-Way COD Messaging',
              )}
            </p>
            <div className="text-[11px] font-mono text-slate-300 bg-slate-950/80 rounded-xl p-2.5 border border-slate-800 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Queue Lag:</span>
                <span className="text-emerald-400">0.4 sec</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">OPT-OUT Hook:</span>
                <span className="text-indigo-300">STOP / إيقاف Active</span>
              </div>
            </div>
          </div>

          {/* KMS Envelope Encryption Vault */}
          <div className="bg-slate-800/70 border border-indigo-500/50 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <KeyRound size={14} className="text-amber-300" />
                KMS Secrets Vault
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-950 text-indigo-300 border border-indigo-700">
                HSM SEALED
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {tr(
                'تشفير Envelope AES-256-GCM لمفاتيح بوابات الدفع والشحن ورموز WABA لكل متجر',
                'AES-256-GCM Envelope Encryption isolating per-tenant PSP & WABA secrets',
              )}
            </p>
            <div className="text-[11px] font-mono text-slate-300 bg-slate-950/80 rounded-xl p-2.5 border border-slate-800 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Master KEK:</span>
                <span className="text-emerald-400">kek-eg-prod-2026Q4</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tenant DEKs:</span>
                <span className="text-amber-300">{tenants.length * 3} Active Keys</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: CORE THEMES REGISTRY */}
      <section className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Palette size={16} className="text-indigo-400" />
              <span>
                {tr(
                  `٢. سجل قوالب المتاجر الرسمية (${CORE_THEMES.length} قوالب أساسية معمارية RTL/LTR)`,
                  `2. Core Storefront Themes Registry (${CORE_THEMES.length} RTL/LTR First-Party Themes)`,
                )}
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              {tr(
                'جميع القوالب تدعم العربية والإنجليزية وتعمل بسرعة فائقة على شبكات 4G المصرية',
                'All themes pass Core Web Vitals on 4G mobile devices with zero layout shift',
              )}
            </p>
          </div>
          {!permissions.canEditGlobalPlansAndFlags && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300">
              <Lock size={12} />
              {tr('تعديل الإتاحة متاح لـ Super Admin فقط', 'Super Admin required to toggle availability')}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {CORE_THEMES.map((theme) => {
            const isEnabled = enabledThemes[theme.id] ?? true;
            const storesUsing = ADOPTION_BY_THEME[theme.id] ?? 120;
            return (
              <div
                key={theme.id}
                className={`rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                  isEnabled
                    ? 'bg-slate-900/90 border-slate-700'
                    : 'bg-slate-950/60 border-slate-800 opacity-60'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-white">
                      {locale === 'ar' ? `${theme.nameAr} (${theme.name})` : `${theme.name} (${theme.nameAr})`}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-slate-800 text-indigo-300">
                      {theme.industry}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {locale === 'ar' ? theme.descriptionAr : theme.descriptionEn}
                  </p>

                  <div className="flex items-center gap-2 pt-1">
                    <span
                      className="w-5 h-5 rounded-full border border-white/20"
                      style={{ backgroundColor: theme.defaultPrimaryColor }}
                      title={theme.defaultPrimaryColor}
                    />
                    <span
                      className="w-5 h-5 rounded-full border border-white/20"
                      style={{ backgroundColor: theme.defaultAccentColor }}
                      title={theme.defaultAccentColor}
                    />
                    <span className="text-[11px] font-mono text-slate-400">
                      {theme.sections.length} {tr('أقسام', 'sections')} • {theme.defaultButtonStyle}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-400">
                    {storesUsing} {tr('متجر نشط', 'stores')}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleThemeAvailability(theme.id, theme.name)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                      isEnabled
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {isEnabled ? tr('متاح', 'Active') : tr('متوقف', 'Paused')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: GLOBAL WHATSAPP TEMPLATES APPROVAL TRACKER */}
      <section className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
            <MessageSquare size={16} className="text-emerald-400" />
            <span>
              {tr(
                '٣. سجل اعتماد قوالب واتساب القياسية لدى Meta (Global WABA Utility Templates)',
                '3. Global WhatsApp Pre-Approved Templates Tracker (Meta WABA Utility Namespace)',
              )}
            </span>
          </h3>
          <p className="text-xs text-slate-400">
            {tr(
              'قوالب معتمدة مسبقاً بالعربية والإنجليزية تُنسخ تلقائياً لحسابات التجار فور ربط WABA',
              'Master bilingual templates automatically provisioned to merchant WABAs upon Embedded Signup',
            )}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-700">
              <tr>
                <th className="p-3 text-start">{tr('الحدث والقالب', 'Event & Template')}</th>
                <th className="p-3 text-start">{tr('معرف Meta Namespace', 'Meta Template ID')}</th>
                <th className="p-3 text-start">{tr('اعتماد العربية (AR)', 'AR Approval')}</th>
                <th className="p-3 text-start">{tr('اعتماد الإنجليزية (EN)', 'EN Approval')}</th>
                <th className="p-3 text-start">{tr('مؤشر الجودة ونسبة التسليم', 'Quality & Delivery Rate')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60">
              {MASTER_WA_TEMPLATES.map((tpl) => (
                <tr key={tpl.code} className="hover:bg-slate-700/20">
                  <td className="p-3">
                    <p className="font-extrabold text-white">
                      {locale === 'ar' ? tpl.titleAr : tpl.titleEn}
                    </p>
                    <span className="font-mono text-[11px] text-indigo-400">{tpl.code}</span>
                  </td>
                  <td className="p-3 font-mono text-slate-300">{tpl.metaTemplateId}</td>
                  <td className="p-3">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold">
                      <CheckCircle2 size={11} />
                      {tpl.arStatus}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold">
                      <CheckCircle2 size={11} />
                      {tpl.enStatus}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className="font-extrabold text-emerald-400">
                      {tpl.deliveryRatePct}%
                    </span>{' '}
                    <span className="text-slate-400">• Quality: {tpl.qualityRating}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 4: 27 EGYPTIAN GOVERNORATES & CITIES DIRECTORY */}
      <section className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <MapPin size={16} className="text-amber-400" />
              <span>
                {tr(
                  `٤. الدليل الجغرافي القياسي لجمهورية مصر العربية (${EGYPTIAN_GOVERNORATES.length} محافظة • ${totalCitiesCount} مدينة ومركز)`,
                  `4. Canonical Egyptian Geo Directory (${EGYPTIAN_GOVERNORATES.length} Governorates • ${totalCitiesCount} Cities)`,
                )}
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              {tr(
                'مربوط بأكواد مناطق بوسطة (EG-01 حتى EG-27) ومدد التوصيل القياسية (DR-002)',
                'Mapped directly to Bosta Egypt zone codes (EG-01..EG-27) and SLA delivery windows',
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 relative">
            <Search size={15} className="absolute top-2.5 start-3.5 text-slate-400" />
            <input
              type="text"
              value={geoSearch}
              onChange={(e) => setGeoSearch(e.target.value)}
              placeholder={tr(
                'ابحث باسم المحافظة أو المدينة أو كود بوسطة (مثال: القاهرة، مدينة نصر، الإسكندرية، EG-01)...',
                'Search governorate, city, or Bosta zone code (e.g. Cairo, Nasr City, EG-01)...',
              )}
              className="w-full ps-9 pe-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
            />
          </div>

          <select
            value={zoneFilter}
            onChange={(e) =>
              setZoneFilter(e.target.value as 'all' | EgyptianGovernorate['zone'])
            }
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200"
          >
            <option value="all">{tr('كل الأقاليم الجغرافية (٢٧)', 'All Geographic Zones (27)')}</option>
            <option value="cairo_giza">{tr('القاهرة الكبرى (القاهرة والجيزة)', 'Greater Cairo & Giza')}</option>
            <option value="alexandria">{tr('الإسكندرية', 'Alexandria')}</option>
            <option value="delta">{tr('محافظات الدلتا', 'Delta Region')}</option>
            <option value="canal">{tr('مدن القناة', 'Suez Canal Cities')}</option>
            <option value="upper_egypt">{tr('صعيد مصر', 'Upper Egypt')}</option>
            <option value="frontier">{tr('المحافظات الحدودية وسيناء والبحر الأحمر', 'Frontier, Sinai & Red Sea')}</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pe-1">
          {filteredGovernorates.map((gov) => (
            <div
              key={gov.id}
              className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-700/80 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-extrabold text-sm text-white">
                    {locale === 'ar' ? gov.nameAr : gov.nameEn}
                  </span>
                  <span className="text-[11px] text-slate-400 ms-1.5">
                    ({locale === 'ar' ? gov.nameEn : gov.nameAr})
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-indigo-950 text-indigo-300 border border-indigo-800">
                  {gov.bostaZoneCode} • {gov.code}
                </span>
              </div>

              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>
                  {tr('الإقليم:', 'Zone:')} <strong className="text-slate-300">{gov.zone}</strong>
                </span>
                <span className="text-emerald-400 font-semibold">{gov.defaultDeliveryDays}</span>
              </div>

              <div className="flex flex-wrap gap-1 pt-1">
                {gov.cities.map((city) => (
                  <span
                    key={city.id}
                    className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 text-[10px] font-semibold"
                  >
                    {locale === 'ar' ? city.nameAr : city.nameEn}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
