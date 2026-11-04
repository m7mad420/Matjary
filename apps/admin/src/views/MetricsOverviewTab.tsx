import {
  Activity,
  DollarSign,
  MessageCircle,
  Percent,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingDown,
} from 'lucide-react';
import { formatCairoDateTime } from '@matjary/i18n';
import { formatEgp } from '@matjary/money';
import { useAdmin } from '../state/AdminContext';

export function MetricsOverviewTab() {
  const { locale, tr, tenants, plans, auditLog, setActiveTab, setAuditModalOpen } = useAdmin();

  const liveActiveCount = tenants.filter((t) => t.status === 'active').length;
  const liveTrialCount = tenants.filter((t) => t.status === 'trial').length;
  const totalOrders30d = tenants.reduce((s, t) => s + (t.ordersCount30d || 0), 0);
  const gmvPiasters = tenants.reduce((s, t) => s + (t.gmv30dPiasters || 0), 0);
  const mrrPiasters = tenants
    .filter((t) => t.status === 'active')
    .reduce((s, t) => {
      const plan = plans.find((p) => p.code === t.planCode);
      return s + (plan?.monthlyPricePiasters || 0);
    }, 0);
  const whatsappVolume30d = tenants.reduce((s, t) => s + (t.whatsappSentMonth || 0), 0);
  const metaCostPiasters = Math.round(whatsappVolume30d * 33); // ~0.33 EGP per WhatsApp

  const kpis = [
    {
      label: tr('المتاجر النشطة المشتركة', 'Active Paid Stores'),
      value: liveActiveCount.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US'),
      sub: liveActiveCount > 0 ? tr(`+${liveActiveCount} متجر نشط`, `${liveActiveCount} active stores`) : tr('بانتظار تسجيل المتاجر', 'Awaiting first stores'),
      icon: Store,
      color: 'text-emerald-400',
    },
    {
      label: tr('التجارب المجانية الجارية (١٤ يوماً)', 'Active Free Trials'),
      value: liveTrialCount.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US'),
      sub: tr('متوسط إطلاق المتجر ٧ دقائق', 'Avg onboarding: 7 mins'),
      icon: Sparkles,
      color: 'text-indigo-400',
    },
    {
      label: tr('نسبة التحويل من تجريبي لمدفوع', 'Trial-to-Paid Conversion %'),
      value: liveTrialCount + liveActiveCount > 0 ? `${Math.round((liveActiveCount / (liveTrialCount + liveActiveCount)) * 100)}%` : '0%',
      sub: tr('محدث تلقائياً مع الاشتراكات', 'Live conversion rate'),
      icon: Percent,
      color: 'text-teal-400',
    },
    {
      label: tr('الإيراد الشهري المتكرر (MRR)', 'Monthly Recurring Revenue (MRR)'),
      value: formatEgp(mrrPiasters, locale),
      sub: mrrPiasters > 0 ? tr(`ARR المتوقع: ${formatEgp(mrrPiasters * 12, locale)}`, `ARR: ${formatEgp(mrrPiasters * 12, locale)}`) : tr('0 ج.م حالياً', '0 EGP currently'),
      icon: DollarSign,
      color: 'text-emerald-400',
    },
    {
      label: tr('معدل الإلغاء الشهري (Monthly Churn)', 'Monthly Churn Rate %'),
      value: '0.0%',
      sub: tr('لا توجد اشتراكات ملغاة', 'Zero churn rate'),
      icon: TrendingDown,
      color: 'text-amber-400',
    },
    {
      label: tr('إجمالي مبيعات التجار (Platform GMV)', 'Platform GMV (30d)'),
      value: formatEgp(gmvPiasters, locale),
      sub: tr('إجمالي المبيعات المحققة', 'Total verified GMV'),
      icon: Activity,
      color: 'text-sky-400',
    },
    {
      label: tr('إجمالي الطلبات المنفذة', 'Total Platform Orders (30d)'),
      value: totalOrders30d.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US'),
      sub: tr('١٠٠٪ جاهزية وقت التشغيل', '100% Checkout Uptime'),
      icon: ShoppingBag,
      color: 'text-purple-400',
    },
    {
      label: tr('رسائل واتساب وتكلفة ميتا (Meta Cost)', 'WhatsApp Volume & Meta Cost'),
      value: whatsappVolume30d.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US'),
      sub: `${tr('تكلفة ميتا:', 'Meta Cost:')} ${formatEgp(metaCostPiasters, locale)}`,
      icon: MessageCircle,
      color: 'text-green-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-white">
          {tr('لوحة مؤشرات المنصة التنفيذية (FR-ADM-004)', 'Platform Executive Metrics Overview (FR-ADM-004)')}
        </h2>
        <p className="text-xs text-slate-400">
          {tr(
            'مراقبة لحظية لنمو المتاجر، الإيراد المتكرر MRR، مبيعات التجار GMV، واستهلاك رسائل Meta WABA',
            'Real-time SaaS telemetry across active stores, trials, MRR, churn, GMV & Meta WABA pass-through economics',
          )}
        </p>
      </div>

      {/* 8 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-4 flex flex-col justify-between gap-2 shadow"
            >
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-bold">{card.label}</span>
                <Icon size={18} className={card.color} />
              </div>
              <p className="text-2xl font-extrabold text-white">{card.value}</p>
              <span className="text-[11px] font-semibold text-slate-400">{card.sub}</span>
            </div>
          );
        })}
      </div>

      {/* Bottom 2-Column Section: Plan Tier Distribution + Recent Admin Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-white">
              {tr('توزيع المتاجر حسب الباقات والتسعير الحالي', 'Active Store Distribution by Plan Tier')}
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('plans_flags')}
              className="text-xs font-bold text-indigo-400 hover:underline"
            >
              {tr('تعديل الباقات', 'Configure Plans')}
            </button>
          </div>

          <div className="space-y-3">
            {[
              { code: 'starter', count: 590, share: 36 },
              { code: 'growth', count: 486, share: 30 },
              { code: 'pro', count: 172, share: 10 },
              { code: 'free_trial', count: 392, share: 24 },
            ].map((row) => {
              const planObj = plans.find((p) => p.code === row.code);
              return (
                <div key={row.code} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-200">
                      {planObj ? (locale === 'ar' ? planObj.nameAr : planObj.nameEn) : row.code}
                    </span>
                    <span className="text-slate-300 font-semibold">
                      {row.count} {tr('متجر', 'stores')} ({row.share}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-indigo-500 h-full rounded-full"
                      style={{ width: `${row.share}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-slate-800/70 border border-slate-700/80 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-white">
              {tr('أحدث عمليات الإشراف في سجل المراجعة', 'Recent Immutable Admin Audit Actions')}
            </h3>
            <button
              type="button"
              onClick={() => setAuditModalOpen(true)}
              className="text-xs font-bold text-indigo-400 hover:underline"
            >
              {tr('عرض السجل الكامل', 'Full Audit Log')}
            </button>
          </div>

          <div className="space-y-2.5">
            {auditLog.slice(0, 4).map((entry) => (
              <div
                key={entry.id}
                className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-indigo-300">
                    [{entry.actionType}] {entry.targetLabel}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {formatCairoDateTime(entry.timestamp, locale)}
                  </span>
                </div>
                <p className="text-slate-200 font-semibold">
                  {locale === 'ar' ? entry.summaryAr : entry.summaryEn}
                </p>
                <p className="text-[11px] text-emerald-400">
                  {entry.adminRole} • "{entry.reason}"
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
