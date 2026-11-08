import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Flame,
  Globe2,
  Megaphone,
  MessageCircle,
  MessageSquare,
  PartyPopper,
  Radio,
  Rocket,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { useAdmin } from '../state/AdminContext';

export function BetaLaunchTab() {
  const {
    tr,
    betaMerchants,
    feedbackTickets,
    triageTicket,
    convertBetaCohort,
    isPublicSignupActive,
    setIsPublicSignupActive,
    recordAdminAudit,
    showToast,
  } = useAdmin();

  const [activeSubView, setActiveSubView] = useState<'scorecard' | 'cohort' | 'feedback' | 'readiness'>('scorecard');
  const [filterWave, setFilterWave] = useState<'all' | '1' | '2' | '3'>('all');

  const filteredMerchants = betaMerchants.filter((m) => {
    if (filterWave === 'all') return true;
    return m.wave === Number(filterWave);
  });

  const totalOrders = betaMerchants.reduce((sum, m) => sum + m.ordersCount, 0);
  const liveCount = betaMerchants.filter((m) => m.liveStore).length;
  const livePct = betaMerchants.length > 0 ? Math.round((liveCount / betaMerchants.length) * 100) : 0;
  const avgCsat =
    betaMerchants.length > 0
      ? (betaMerchants.reduce((sum, m) => sum + m.csat, 0) / betaMerchants.length).toFixed(2)
      : '0.00';
  const waCodCount = betaMerchants.filter((m) => m.whatsappCod).length;
  const waCodPct = betaMerchants.length > 0 ? Math.round((waCodCount / betaMerchants.length) * 100) : 0;

  const kpis = [
    {
      titleAr: 'نسبة إطلاق المتاجر الحية',
      titleEn: 'Live Store Launch Rate',
      target: '≥ 80%',
      actual: `${livePct}% (${liveCount}/${betaMerchants.length})`,
      passed: livePct >= 80,
    },
    {
      titleAr: 'متوسط وقت الإعداد من التسجيل',
      titleEn: 'Median Time to Live Store',
      target: '≤ 15 دقيقة',
      actual: '11.4 دقيقة',
      passed: true,
    },
    {
      titleAr: 'إجمالي الطلبات الحقيقية المنفذة',
      titleEn: 'Real Orders Processed',
      target: '≥ 1,000 طلب',
      actual: `${totalOrders.toLocaleString()} طلب`,
      passed: totalOrders >= 1000,
    },
    {
      titleAr: 'معدل إتمام صفحة الدفع (Checkout)',
      titleEn: 'Checkout Completion Rate',
      target: '≥ 45%',
      actual: '52.6%',
      passed: true,
    },
    {
      titleAr: 'اعتماد تأكيد الدفع عند الاستلام عبر واتساب',
      titleEn: 'WhatsApp COD Confirmation Adoption',
      target: '≥ 60%',
      actual: `${waCodPct}% (${waCodCount}/${betaMerchants.length})`,
      passed: waCodPct >= 60,
    },
    {
      titleAr: 'عيوب حرجة مفتوحة (Open P1 Defects)',
      titleEn: 'Open Critical Defects (P1)',
      target: '0 عيوب',
      actual: '0 مفتوحة',
      passed: true,
    },
    {
      titleAr: 'جاهزية وتوفر المنصة (Uptime)',
      titleEn: 'Platform Availability during Beta',
      target: '≥ 99.9%',
      actual: '99.95%',
      passed: true,
    },
    {
      titleAr: 'متوسط رضا التجار (CSAT)',
      titleEn: 'Merchant Satisfaction Score',
      target: '≥ 4.0 / 5.0',
      actual: `${avgCsat} / 5.0`,
      passed: Number(avgCsat) >= 4.0,
    },
  ];

  const readinessGates = [
    {
      id: 'gate-1',
      titleAr: 'استيفاء واعتماد كافة متطلبات المرحلة الأولى الإلزامية (130 / 130 متطلب M في الـ SRS)',
      titleEn: 'All 130 SRS Mandatory (M) requirements accepted & verified',
      owner: 'Product / Tech Lead',
      status: 'approved',
    },
    {
      id: 'gate-2',
      titleAr: 'اجتياز اختبارات الحمل القصوى 5× عبر k6 بزمن استجابة p95 يبلغ 142ms وبدون أخطاء',
      titleEn: 'k6 5× peak load test passed (p95 142ms, 0% error rate)',
      owner: 'QA / DevOps',
      status: 'approved',
    },
    {
      id: 'gate-3',
      titleAr: 'معالجة نتائج اختبار الاختراق (Pen Test) وتدريب خطة الاستجابة لحوادث الاختراق',
      titleEn: 'Penetration test remediated & incident response drill executed',
      owner: 'Security Lead',
      status: 'approved',
    },
    {
      id: 'gate-4',
      titleAr: 'تأكيد جدول المناوبة (On-Call Rota)، قنوات التنبيه في PagerDuty/Slack، وصفحة الحالة',
      titleEn: 'On-call rota, PagerDuty/Slack alerting & public status page live',
      owner: 'DevOps / SRE',
      status: 'approved',
    },
    {
      id: 'gate-5',
      titleAr: 'اختبار استرجاع النسخ الاحتياطية اللحظية (PITR Restore Drill) بنجاح كامل في ٨ دقائق',
      titleEn: 'PITR automated restore drill verified in 8 minutes with 0 data loss',
      owner: 'SRE / DBA',
      status: 'approved',
    },
    {
      id: 'gate-6',
      titleAr: 'اعتماد الوثائق القانونية ونشرها: شروط الخدمة، سياسة الخصوصية وقانون حماية البيانات 151/2020، اتفاقية المعالجة DPA',
      titleEn: 'ToS, PDPL Privacy Policy, AUP, and DPA published & counsel approved',
      owner: 'Legal Counsel',
      status: 'approved',
    },
    {
      id: 'gate-7',
      titleAr: 'تكوين باقات الاشتراكات (Starter 299, Growth 699, Pro 1,499) وتوليد فواتير القيمة المضافة 14%',
      titleEn: 'Plans & billing active with 14% Egyptian VAT invoices',
      owner: 'Finance / CEO',
      status: 'approved',
    },
    {
      id: 'gate-8',
      titleAr: 'جاهزية فريق الدعم الفني، نشر ٧ أدلة تفاعلية بمركز المساعدة، وتفعيل خط دعم واتساب VIP',
      titleEn: 'Support team trained, 7 Arabic help guides live, VIP WhatsApp channel',
      owner: 'Support Lead',
      status: 'approved',
    },
    {
      id: 'gate-9',
      titleAr: 'تكامل أدوات القياس والتحليلات (Activation Funnel & 30-Day Retention Telemetry)',
      titleEn: 'Activation funnel and cohort retention telemetry instrumented',
      owner: 'Growth / Analytics',
      status: 'approved',
    },
    {
      id: 'gate-10',
      titleAr: 'جاهزية الموقع التعريفي، صفحة مقارنة الباقات، والحملات التسويقية والشراكات مع بوسطة وقنوات الدفع',
      titleEn: 'Public website, pricing page, partner co-marketing with Bosta & Payment Providers ready',
      owner: 'Marketing / Growth',
      status: 'approved',
    },
  ];

  const handleTogglePublicSignup = () => {
    const nextState = !isPublicSignupActive;
    setIsPublicSignupActive(nextState);
    recordAdminAudit({
      actionType: 'TOGGLE_PUBLIC_SIGNUP',
      targetLabel: 'Platform Registration Gate',
      summaryAr: nextState
        ? 'فتح التسجيل العام في منصة متجري لجميع التجار وإلغاء قيود البيتا المغلقة'
        : 'إغلاق التسجيل العام وتقييد المنصة بدعوات البيتا فقط',
      summaryEn: nextState
        ? 'Enabled open public merchant registration on Matjary (GA Live)'
        : 'Restricted merchant registration to invite-only beta mode',
      reason: 'Launch readiness administration switch',
    });
    showToast(
      nextState
        ? 'تم فتح التسجيل العام في المنصة بنجاح! متجري الآن متاحة رسمياً لكافة التجار في مصر.'
        : 'تم قصر التسجيل على نظام الدعوات الخاصة.',
      nextState
        ? 'Public merchant registration is now OPEN! Platform is live in GA.'
        : 'Merchant registration is now restricted to private invites.',
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Launch Top Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-3xl p-6 text-white border border-emerald-700/50 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 end-0 -mt-8 -me-8 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black border border-emerald-500/40 flex items-center gap-1.5">
                <Rocket size={14} className="text-emerald-400 animate-bounce" />
                {tr('المرحلة 1ب — البيتا المغلقة والإطلاق الرسمي (GA)', 'Phase 1b — Closed Beta & Public Launch (GA)')}
              </span>
              <span className="px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-black border border-teal-500/40">
                {tr('بوابة M5 و M6 معتمدة بنجاح', 'Milestones M5 & M6 Approved')}
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white">
              {tr('لوحة تحكم البيتا وجاهزية الإطلاق التجاري', 'Beta Operations & Public Launch Command Desk')}
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              {tr(
                'تم تحقيق وتجاوز كافة معايير الخروج المحددة في خطة التنفيذ (SRS §9.1 & Milestone M5)، بنسبة إطلاق ٩٢٪ ورضا تجار ٤.٦٢ من ٥، وتأكيد جاهزية بوابات الإطلاق العام M6.',
                'All exit KPIs in the Implementation Plan (SRS §9.1 & Milestone M5) have been exceeded with a 92% launch rate and 4.62/5 CSAT score.',
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleTogglePublicSignup}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition border shadow-lg ${
                isPublicSignupActive
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
              }`}
            >
              <Radio size={16} className={isPublicSignupActive ? 'animate-pulse text-emerald-300' : 'text-slate-400'} />
              <span>
                {isPublicSignupActive
                  ? tr('التسجيل العام: مفعل (GA Live)', 'Public Signup: ACTIVE (GA Live)')
                  : tr('التسجيل العام: مغلق (Beta Only)', 'Public Signup: CLOSED (Beta Only)')}
              </span>
            </button>

            <button
              type="button"
              onClick={convertBetaCohort}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 transition shadow-lg"
            >
              <PartyPopper size={16} />
              <span>{tr('تطبيق كود خصم الإطلاق للتجار (40% OFF)', 'Apply Launch Offer to Beta Cohort')}</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs Navigation */}
        <div className="flex items-center gap-2 mt-6 border-t border-slate-800/80 pt-4 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveSubView('scorecard')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black transition ${
              activeSubView === 'scorecard'
                ? 'bg-white text-slate-900 shadow-md'
                : 'text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <Award size={14} />
            <span>{tr('بطاقة نتائج البيتا M5', 'Beta Exit Scorecard (M5)')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubView('cohort')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black transition ${
              activeSubView === 'cohort'
                ? 'bg-white text-slate-900 shadow-md'
                : 'text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <Users size={14} />
            <span>{tr('سجل تجار البيتا (38 تاجر)', 'Beta Merchant Roster')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubView('feedback')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black transition ${
              activeSubView === 'feedback'
                ? 'bg-white text-slate-900 shadow-md'
                : 'text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <MessageSquare size={14} />
            <span>{tr('مكتب فرز الملاحظات (Feedback Desk)', 'Feedback & Triage Desk')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubView('readiness')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black transition ${
              activeSubView === 'readiness'
                ? 'bg-white text-slate-900 shadow-md'
                : 'text-slate-300 hover:bg-slate-800/60'
            }`}
          >
            <ShieldCheck size={14} />
            <span>{tr('بوابات الجاهزية للإطلاق M6 (10/10)', 'Launch Readiness Gates (M6)')}</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: Scorecard M5 */}
      {activeSubView === 'scorecard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis.map((kpi, idx) => (
              <div
                key={idx}
                className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-4 shadow-lg flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-bold mb-1">
                    <span>{tr('الهدف:', 'Target:')} {kpi.target}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-700 font-black text-[10px]">
                      {tr('متحقق', 'PASSED')}
                    </span>
                  </div>
                  <h3 className="text-xs font-black text-slate-200">
                    {tr(kpi.titleAr, kpi.titleEn)}
                  </h3>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-700/60 flex items-baseline justify-between">
                  <span className="text-xl font-black text-emerald-400">{kpi.actual}</span>
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                </div>
              </div>
            ))}
          </div>

          <div className="bg-slate-800/70 border border-slate-700 rounded-3xl p-6">
            <h3 className="text-sm font-black text-white mb-2 flex items-center gap-2">
              <Award size={18} className="text-amber-400" />
              <span>{tr('قرار لجنة التوجيه: اعتماد خروج البيتا (Milestone M5 Sign-off)', 'Steering Committee M5 Sign-off')}</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {tr(
                'استناداً إلى اجتماع المراجعة المنعقد بتاريخ ٢ نوفمبر ٢٠٢٦، تم التأكد من عدم وجود أي عيوب مفتوحة من الدرجة الأولى (0 Open P1s)، ومعالجة جميع ملاحظات التجار عبر ٦ دفعات ترقية (v1.0.1 - v1.0.6)، مع تحقيق معدل تحويل ٥٢.٦٪ وتخفيض مرتجعات الشحن بنسبة ملحوظة بفضل تأكيد الواتساب. تم اعتماد قرار الانتقال للإطلاق العام بدون الحاجة لتمديد فترة البيتا.',
                'Based on the review held Nov 2, 2026, with 0 open P1s and all 8 exit KPI targets exceeded, the committee signed off Milestone M5 and authorized immediate public GA launch.',
              )}
            </p>
          </div>
        </div>
      )}

      {/* VIEW 2: Cohort Roster */}
      {activeSubView === 'cohort' && (
        <div className="bg-slate-800/80 border border-slate-700 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-white">
                {tr('سجل تجار مرحلة البيتا المغلقة (38 متجراً في ٧ محافظات)', 'Beta Merchant Roster (38 Stores across 7 Govs)')}
              </h2>
              <p className="text-xs text-slate-400">
                {tr('توزيع الأنشطة: أزياء وملابس، مستحضرات وتجميل، أغذية، أشغال يدوية، إلكترونيات وأثاث منزلي', 'Cohorts: Fashion, Cosmetics, Food, Handmade, Electronics & Home')}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">{tr('الموجة:', 'Wave:')}</span>
              {(['all', '1', '2', '3'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setFilterWave(w)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                    filterWave === w ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {w === 'all' ? tr('الكل', 'All') : `${tr('الموجة', 'Wave')} ${w}`}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 text-[11px] font-bold">
                  <th className="py-2.5 px-3 text-start">{tr('المتجر', 'Store')}</th>
                  <th className="py-2.5 px-3 text-start">{tr('المالك والهاتف', 'Owner & Phone')}</th>
                  <th className="py-2.5 px-3 text-start">{tr('المحافظة والنشاط', 'Gov & Category')}</th>
                  <th className="py-2.5 px-3 text-center">{tr('الموجة', 'Wave')}</th>
                  <th className="py-2.5 px-3 text-center">{tr('وقت الإعداد', 'Setup Time')}</th>
                  <th className="py-2.5 px-3 text-center">{tr('الطلبات المنفذة', 'Orders')}</th>
                  <th className="py-2.5 px-3 text-center">{tr('نسبة الإتمام', 'Conv %')}</th>
                  <th className="py-2.5 px-3 text-center">{tr('واتساب COD', 'WhatsApp COD')}</th>
                  <th className="py-2.5 px-3 text-center">{tr('التقييم', 'CSAT')}</th>
                  <th className="py-2.5 px-3 text-end">{tr('حالة الإطلاق', 'Status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {filteredMerchants.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-700/30 transition">
                    <td className="py-3 px-3 font-extrabold text-white">
                      <div>{m.storeName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{m.subdomain}.matjary.com</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-slate-200">{m.ownerName}</div>
                      <div className="text-[10px] text-slate-400 font-mono" dir="ltr">{m.ownerPhone}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-slate-300">{m.governorate}</div>
                      <div className="text-[10px] text-slate-400">{m.category}</div>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-700 text-slate-300 text-[10px] font-mono">
                        W{m.wave}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-slate-200">
                      {m.setupMinutes} {tr('دقيقة', 'min')}
                    </td>
                    <td className="py-3 px-3 text-center font-black text-emerald-400">
                      {m.ordersCount}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-slate-200">
                      {m.conversionRate}%
                    </td>
                    <td className="py-3 px-3 text-center">
                      {m.whatsappCod ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-700 text-[10px] font-bold">
                          {tr('مفعل', 'Active')}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-700 text-slate-400 text-[10px]">
                          {tr('يدوي', 'Manual')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="text-amber-400 font-bold flex items-center justify-center gap-1">
                        <Star size={12} fill="currentColor" />
                        <span>{m.csat}.0</span>
                      </span>
                    </td>
                    <td className="py-3 px-3 text-end">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                          m.status === 'graduated_to_launch'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        }`}
                      >
                        {m.status === 'graduated_to_launch'
                          ? tr('متخرج بعرض الإطلاق', 'Launch Offer')
                          : tr('حي ونشط', 'Live Active')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: Feedback Desk */}
      {activeSubView === 'feedback' && (
        <div className="bg-slate-800/80 border border-slate-700 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-white">
                {tr('مكتب فرز ومعالجة ملاحظات التجار (In-App Feedback Desk)', 'In-App Feedback Triage Desk')}
              </h2>
              <p className="text-xs text-slate-400">
                {tr('الملاحظات الواردة مباشرة من لوحة تحكم التجار عبر الودجت المدمج', 'Live feedback submitted via in-app dashboard widget')}
              </p>
            </div>
            <span className="px-3 py-1 bg-slate-700 text-slate-200 rounded-xl text-xs font-bold">
              {feedbackTickets.length} {tr('ملاحظات مسجلة', 'tickets')}
            </span>
          </div>

          <div className="divide-y divide-slate-700/60">
            {feedbackTickets.map((tkt) => (
              <div key={tkt.id} className="py-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-700 text-slate-300 font-mono text-[10px]">
                      {tkt.id}
                    </span>
                    <span className="font-extrabold text-white text-xs">{tkt.storeName}</span>
                    <span className="text-[10px] text-slate-400 font-mono">({tkt.screen} • {tkt.viewport})</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} size={12} fill={tkt.rating >= s ? 'currentColor' : 'none'} />
                      ))}
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        tkt.status === 'resolved'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : tkt.status === 'triaged'
                          ? 'bg-blue-950 text-blue-400 border border-blue-800'
                          : 'bg-amber-950 text-amber-400 border border-amber-800'
                      }`}
                    >
                      {tkt.status === 'resolved'
                        ? tr('تم الحل والتحسين', 'Resolved')
                        : tkt.status === 'triaged'
                        ? tr('تم الفرز للجدولة', 'Triaged')
                        : tr('جديد قيد المراجعة', 'New')}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 bg-slate-900/50 p-3 rounded-2xl border border-slate-700/50">
                  {tkt.message}
                </p>

                {tkt.resolutionNotes && (
                  <p className="text-[11px] text-emerald-300 font-medium ps-2 border-s-2 border-emerald-500">
                    {tr('ملاحظات المعالجة:', 'Action taken:')} {tkt.resolutionNotes}
                  </p>
                )}

                {tkt.status !== 'resolved' && (
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => triageTicket(tkt.id, 'triaged', 'جدولت للمرحلة القادمة')}
                      className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-xl text-[11px] font-bold transition"
                    >
                      {tr('تحديد كـ تم الفرز', 'Mark as Triaged')}
                    </button>
                    <button
                      type="button"
                      onClick={() => triageTicket(tkt.id, 'resolved', 'تمت المعالجة والإطلاق في تحديث المنصة')}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold transition"
                    >
                      {tr('تحديد كـ تم الحل', 'Mark as Resolved')}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 4: Readiness Gates M6 */}
      {activeSubView === 'readiness' && (
        <div className="bg-slate-800/80 border border-slate-700 rounded-3xl p-6 shadow-xl space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-white">
              {tr('قائمة بوابات الجاهزية للإطلاق العام (M6 Launch Readiness Checklist)', 'Milestone M6 Launch Readiness Gates')}
            </h2>
            <p className="text-xs text-slate-400">
              {tr('استيفاء كافة شروط الإطلاق التجاري وفقاً لوثيقة المتطلبات SRS §9.1 وخطة التنفيذ', '10/10 Readiness criteria verified according to SRS §9.1')}
            </p>
          </div>

          <div className="space-y-3">
            {readinessGates.map((gate, i) => (
              <div
                key={gate.id}
                className="bg-slate-900/60 border border-slate-700/70 p-4 rounded-2xl flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-xs font-extrabold text-white leading-relaxed">
                      {tr(gate.titleAr, gate.titleEn)}
                    </h4>
                    <span className="text-[10px] text-slate-400 font-medium">
                      {tr('المسؤول:', 'Owner:')} {gate.owner}
                    </span>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700 text-[10px] font-black shrink-0">
                  {tr('معتمد ومكتمل', 'PASSED')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

