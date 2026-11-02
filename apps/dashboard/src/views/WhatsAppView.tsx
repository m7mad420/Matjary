import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  ShieldCheck,
  Smartphone,
  UserX,
  X,
} from 'lucide-react';
import { formatCairoDateTime } from '@matjary/i18n';
import { formatEgp } from '@matjary/money';
import { isValidEgyptianPhone, normalizeEgyptianPhone } from '@matjary/eg-geo';
import { DEFAULT_PLANS } from '@matjary/schemas';
import { useDashboard } from '../state/DashboardContext';

export function WhatsAppView() {
  const {
    locale,
    tr,
    storeSettings,
    updateStoreSettings,
    whatsappTemplates,
    setWhatsappTemplates,
    whatsappOptOuts,
    setWhatsappOptOuts,
    orders,
    setOrders,
    showToast,
  } = useDashboard();

  const [wabaWizardOpen, setWabaWizardOpen] = useState(false);
  const [wabaStep, setWabaStep] = useState<1 | 2 | 3>(1);
  const [wabaDisplayNameDraft, setWabaDisplayNameDraft] = useState(storeSettings.wabaDisplayName);
  const [codSimDecision, setCodSimDecision] = useState<'pending' | 'confirmed' | 'cancelled'>('pending');
  const [testOptOutPhone, setTestOptOutPhone] = useState('01066554433');
  const [testOptOutKeyword, setTestOptOutKeyword] = useState<'إيقاف' | 'STOP'>('إيقاف');

  const currentPlan =
    DEFAULT_PLANS.find((p) => p.code === storeSettings.currentPlanCode) ?? DEFAULT_PLANS[2];
  const quota = currentPlan.limits.whatsappIncludedQuota;
  const used = storeSettings.whatsappSentThisMonth;
  const usagePct = Math.min(100, Math.round((used / Math.max(1, quota)) * 100));
  const overageCount = Math.max(0, used - quota);

  const pendingCodOrder = orders.find((o) => o.status === 'pending_confirmation') ?? orders[0];

  const handleInteractiveCodReply = (decision: 'confirmed' | 'cancelled') => {
    setCodSimDecision(decision);
    updateStoreSettings({ whatsappSentThisMonth: storeSettings.whatsappSentThisMonth + 1 });
    if (pendingCodOrder && pendingCodOrder.status === 'pending_confirmation') {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === pendingCodOrder.id
            ? {
                ...o,
                status: decision,
                timeline: [
                  ...o.timeline,
                  {
                    id: `ev-wacod-${Date.now()}`,
                    timestamp: new Date().toISOString(),
                    actor: 'WhatsApp 2-Way Webhook',
                    titleAr:
                      decision === 'confirmed'
                        ? 'قام العميل بالضغط على زر [تأكيد الطلب] في واتساب — تم اعتماد الطلب تلقائياً'
                        : 'قام العميل بالضغط على زر [إلغاء الطلب] في واتساب',
                    titleEn:
                      decision === 'confirmed'
                        ? 'Customer tapped [Confirm Order] in WhatsApp — order auto-confirmed'
                        : 'Customer tapped [Cancel Order] in WhatsApp',
                  },
                ],
              }
            : o,
        ),
      );
    }
    showToast(
      decision === 'confirmed'
        ? 'تم تأكيد طلب COD تلقائياً عبر رد العميل في واتساب!'
        : 'تم إلغاء الطلب بناءً على رد العميل في واتساب',
      decision === 'confirmed'
        ? 'COD order auto-confirmed via 2-way WhatsApp reply!'
        : 'COD order cancelled via WhatsApp reply',
    );
  };

  const handleSimulateOptOut = () => {
    if (!isValidEgyptianPhone(testOptOutPhone)) {
      showToast('أدخل رقم موبايل مصري صحيح', 'Enter valid Egyptian mobile');
      return;
    }
    const e164 = normalizeEgyptianPhone(testOptOutPhone)!;
    setWhatsappOptOuts((prev) => [
      {
        id: `opt-${Date.now()}`,
        phoneE164: e164,
        customerName: 'عميل مشترك',
        keyword: testOptOutKeyword,
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
    showToast(
      `تم تسجيل أمر (${testOptOutKeyword}) وإيقاف الرسائل التسويقية للرقم ${e164} فوراً (FR-WAP-013)`,
      `Recorded (${testOptOutKeyword}) opt-out & suppressed marketing for ${e164}`,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tr('التجارة والأتمتة عبر واتساب (WhatsApp Cloud API)', 'WhatsApp Commerce & COD Automation')}
          </h2>
          <p className="text-xs text-slate-500">
            {tr(
              'زر المحادثة المباشرة، ربط Meta Embedded Signup، قوالب ثنائية اللغة، وتأكيد طلبات COD التفاعلي',
              'Click-to-chat, Meta WABA Embedded Signup, bilingual templates, 2-way COD & opt-out log',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setWabaStep(1);
            setWabaWizardOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#128C7E] text-white text-xs font-extrabold shadow-xs"
        >
          <MessageCircle size={16} />
          <span>{tr('معالج الربط الرسمي Meta Embedded Signup', 'Meta Embedded Signup Wizard')}</span>
        </button>
      </div>

      {/* Top Row: WABA Connection + Monthly Message Quota & Click-to-Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Meta WABA Status & Display Name Approval Badge (FR-WAP-004) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">
              Meta WhatsApp Business API (FR-WAP-004)
            </span>
            <span
              className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                storeSettings.wabaDisplayNameStatus === 'APPROVED'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {storeSettings.wabaDisplayNameStatus === 'APPROVED'
                ? tr('الاسم معتمد • Approved', 'Display Name Approved')
                : tr('قيد مراجعة ميتا', 'Pending Meta Review')}
            </span>
          </div>
          <p className="font-extrabold text-base text-slate-900">{storeSettings.wabaDisplayName}</p>
          <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold">
            <ShieldCheck size={15} />
            <span>{tr('جودة الرقم: مرتفعة (Green Tier • 10K/day)', 'Quality Rating: High (Green)')}</span>
          </div>
        </div>

        {/* Monthly Plan Quota & Overage Meter (FR-WAP-014) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700">
              {tr('حصة رسائل الباقة الشهرية (FR-WAP-014)', 'Monthly Plan Message Quota (FR-WAP-014)')}
            </span>
            <span className="font-extrabold text-slate-900">
              {used} / {quota}
            </span>
          </div>
          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${usagePct > 90 ? 'bg-amber-500' : 'bg-emerald-600'}`}
              style={{ width: `${usagePct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>
              {tr('الرسائل الإضافية:', 'Overage:')} {overageCount}
            </span>
            <span>
              {tr('رصيد محفظة الرسائل:', 'Overage Wallet:')}{' '}
              <strong className="text-emerald-700">
                {formatEgp(storeSettings.whatsappOverageWalletPiasters, locale)}
              </strong>
            </span>
          </div>
        </div>

        {/* Click-to-Chat Storefront Widget Config (FR-WAP-001) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              {tr('زر المحادثة العائم بالمتجر (FR-WAP-001)', 'Storefront Click-to-Chat Button (FR-WAP-001)')}
            </span>
            <input
              type="checkbox"
              checked={storeSettings.whatsappFloatingWidget}
              onChange={(e) =>
                updateStoreSettings({ whatsappFloatingWidget: e.target.checked })
              }
              className="w-4 h-4 rounded text-emerald-600"
            />
          </div>
          <div className="relative">
            <Phone size={14} className="absolute top-2.5 start-3 text-slate-400" />
            <input
              type="text"
              value={storeSettings.whatsappClickToChatPhone}
              onChange={(e) =>
                updateStoreSettings({ whatsappClickToChatPhone: e.target.value })
              }
              className="w-full ps-8 pe-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono"
            />
          </div>
          <p className="text-[11px] text-slate-500">
            {tr('يظهر للعملاء لطلب المساعدة الفورية في المقاسات والشحن', 'Floating WhatsApp chat icon on all storefront pages')}
          </p>
        </div>
      </div>

      {/* AR/EN Pre-Built Template Library & Event Toggles (FR-WAP-005, FR-WAP-007) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div>
          <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
            {tr(
              'مكتبة قوالب الإشعارات المعتمدة من ميتا وتفعيل الأحداث (FR-WAP-005, FR-WAP-007)',
              'AR/EN Meta-Approved Template Library & Lifecycle Event Toggles (FR-WAP-005, FR-WAP-007)',
            )}
          </h3>
          <p className="text-xs text-slate-500">
            {tr(
              'تحكم في تفعيل أو إيقاف كل إشعار تلقائي حسب مرحلة الطلب',
              'Toggle individual order lifecycle notifications independently',
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {whatsappTemplates.map((tpl) => (
            <div
              key={tpl.key}
              className={`p-4 rounded-xl border space-y-2 ${
                tpl.enabled
                  ? 'border-emerald-200 bg-emerald-50/30'
                  : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-xs text-slate-900">
                    {locale === 'ar' ? tpl.nameAr : tpl.nameEn}
                  </span>
                  <span className="block font-mono text-[10px] text-slate-400">{tpl.key}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      tpl.metaStatus === 'APPROVED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {tpl.metaStatus}
                  </span>
                  <input
                    type="checkbox"
                    checked={tpl.enabled}
                    onChange={(e) =>
                      setWhatsappTemplates((prev) =>
                        prev.map((x) =>
                          x.key === tpl.key ? { ...x, enabled: e.target.checked } : x,
                        ),
                      )
                    }
                    className="w-4 h-4 rounded text-emerald-600"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200/80 leading-relaxed">
                {locale === 'ar' ? tpl.bodyAr : tpl.bodyEn}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom 2-Column Grid: 2-Way COD Interactive Preview + Opt-Out Compliance Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 2-Way COD Confirmation Interactive Preview & Timeout Setting (FR-WAP-006) */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Smartphone size={18} className="text-emerald-600" />
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
              {tr(
                'معاينة تفاعلية لتأكيد طلبات COD بالاتجاهين ومهلة عدم الرد (FR-WAP-006)',
                '2-Way COD Confirmation Interactive Preview & Unanswered Timeout (FR-WAP-006)',
              )}
            </h3>
          </div>

          {/* WhatsApp Phone Chat Bubble Mockup */}
          <div className="bg-[#ECE5DD] p-4 rounded-2xl border border-slate-300 space-y-2.5">
            <div className="bg-white p-3.5 rounded-xl shadow-xs text-xs text-slate-800 space-y-2 max-w-sm">
              <p className="font-bold text-emerald-800 text-[11px]">{storeSettings.wabaDisplayName}</p>
              <p>
                {tr(
                  `مرحباً ${pendingCodOrder?.customerName ?? 'سارة'}، استلمنا طلبك #${
                    pendingCodOrder?.orderNumber ?? '1044'
                  } بقيمة ${formatEgp(
                    pendingCodOrder?.totalPiasters ?? 95500,
                    'ar',
                  )} (الدفع عند الاستلام). يرجى الضغط لتأكيد الشحن:`,
                  `Hello ${pendingCodOrder?.customerName ?? 'Sara'}, please confirm your COD Order #${
                    pendingCodOrder?.orderNumber ?? '1044'
                  } (${formatEgp(pendingCodOrder?.totalPiasters ?? 95500, 'en')}):`,
                )}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleInteractiveCodReply('confirmed')}
                  className="py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-extrabold text-xs border border-emerald-200"
                >
                  ✅ {tr('تأكيد الطلب', 'Confirm Order')}
                </button>
                <button
                  type="button"
                  onClick={() => handleInteractiveCodReply('cancelled')}
                  className="py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-xs border border-rose-200"
                >
                  ❌ {tr('إلغاء الطلب', 'Cancel Order')}
                </button>
              </div>
            </div>

            {codSimDecision !== 'pending' && (
              <div className="bg-[#DCF8C6] ms-auto w-fit px-3 py-2 rounded-xl text-xs font-bold text-slate-900 shadow-xs">
                {codSimDecision === 'confirmed'
                  ? tr('رد العميل: ✅ تأكيد الطلب — تم تحديث الحالة إلى "مؤكد"', 'Customer replied: ✅ Confirmed')
                  : tr('رد العميل: ❌ إلغاء الطلب — تم تحديث الحالة إلى "ملغي"', 'Customer replied: ❌ Cancelled')}
              </div>
            )}
          </div>

          {/* Unanswered Timeout Configuration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                <Clock size={12} className="inline me-1" />
                {tr('مهلة انتظار رد العميل (ساعات)', 'Unanswered Timeout Window')}
              </label>
              <select
                value={storeSettings.codTimeoutHours}
                onChange={(e) =>
                  updateStoreSettings({ codTimeoutHours: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
              >
                <option value={6}>6 {tr('ساعات', 'Hours')}</option>
                <option value={12}>12 {tr('ساعة', 'Hours')}</option>
                <option value={24}>24 {tr('ساعة', 'Hours')}</option>
                <option value={48}>48 {tr('ساعة', 'Hours')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('الإجراء عند انتهاء المهلة بدون رد', 'Action on Timeout')}
              </label>
              <select
                value={storeSettings.codTimeoutAction}
                onChange={(e) =>
                  updateStoreSettings({
                    codTimeoutAction: e.target.value as 'keep_pending' | 'auto_cancel',
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
              >
                <option value="keep_pending">
                  {tr('إبقاء للمتابعة الهاتفية اليدوية', 'Flag for Manual Phone Call')}
                </option>
                <option value="auto_cancel">
                  {tr('إلغاء تلقائي وإرجاع المخزون', 'Auto-Cancel & Restock')}
                </option>
              </select>
            </div>
          </div>
        </section>

        {/* Opt-Out (STOP / إيقاف) Compliance Log (FR-WAP-013) */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-2">
            <UserX size={18} className="text-rose-500" />
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
              {tr('سجل الامتثال لإلغاء الاشتراك (STOP / إيقاف — FR-WAP-013)', 'Opt-Out (STOP / إيقاف) Compliance Log (FR-WAP-013)')}
            </h3>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={testOptOutPhone}
              onChange={(e) => setTestOptOutPhone(e.target.value)}
              placeholder="010..."
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
            />
            <select
              value={testOptOutKeyword}
              onChange={(e) => setTestOptOutKeyword(e.target.value as 'إيقاف' | 'STOP')}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
            >
              <option value="إيقاف">إيقاف</option>
              <option value="STOP">STOP</option>
            </select>
            <button
              type="button"
              onClick={handleSimulateOptOut}
              className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              {tr('محاكاة إيقاف', 'Simulate Opt-Out')}
            </button>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {whatsappOptOuts.map((entry) => (
              <div key={entry.id} className="p-3 flex items-center justify-between text-xs bg-slate-50/50">
                <div>
                  <span className="font-mono font-bold text-slate-900">{entry.phoneE164}</span>
                  <span className="text-slate-500 ms-2">({entry.customerName})</span>
                  <span className="block text-[11px] text-slate-400">
                    {formatCairoDateTime(entry.timestamp, locale)}
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 font-extrabold text-[11px]">
                  "{entry.keyword}" • Suppressed
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* META EMBEDDED SIGNUP WABA WIZARD MODAL (FR-WAP-004) */}
      {wabaWizardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-sm text-slate-900">
                {tr('معالج الربط المباشر مع Meta WhatsApp Cloud API (FR-WAP-004)', 'Meta Embedded Signup WABA Wizard (FR-WAP-004)')}
              </h3>
              <button
                type="button"
                onClick={() => setWabaWizardOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {wabaStep === 1 && (
              <div className="space-y-3 text-xs text-slate-700">
                <p className="font-bold text-sm text-slate-900">
                  {tr('١. تسجيل الدخول بحساب Meta Business Portfolio', '1. Authenticate Meta Business Portfolio')}
                </p>
                <p>
                  {tr(
                    'يتيح لك الربط المدمج إرسال رسائل القوالب الرسمية باسم متجرك التجاري مباشرة بدون وسيط خارجي.',
                    'Connect your Facebook Business account directly via Meta Embedded Signup OAuth.',
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setWabaStep(2)}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  {tr('المتابعة مع Facebook Business', 'Continue with Facebook Business')}
                </button>
              </div>
            )}

            {wabaStep === 2 && (
              <div className="space-y-3 text-xs">
                <p className="font-bold text-sm text-slate-900">
                  {tr('٢. اسم العرض التجاري ورقم WABA', '2. WABA Display Name & Phone Verification')}
                </p>
                <input
                  type="text"
                  value={wabaDisplayNameDraft}
                  onChange={(e) => setWabaDisplayNameDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={() => setWabaStep(3)}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold"
                >
                  {tr('إرسال للمراجعة وتأكيد الرقم', 'Verify Number & Submit Display Name')}
                </button>
              </div>
            )}

            {wabaStep === 3 && (
              <div className="space-y-3 text-center py-2">
                <CheckCircle2 size={36} className="text-emerald-600 mx-auto" />
                <p className="font-extrabold text-sm text-slate-900">
                  {tr('تم ربط حساب WABA واعتماد اسم العرض بنجاح!', 'WABA Connected & Display Name Approved!')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    updateStoreSettings({
                      wabaConnected: true,
                      wabaDisplayName: wabaDisplayNameDraft,
                      wabaDisplayNameStatus: 'APPROVED',
                    });
                    setWabaWizardOpen(false);
                    showToast('تم تفعيل ربط Meta WhatsApp Cloud API بنجاح', 'Meta WABA active');
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  {tr('إنهاء وحفظ', 'Done')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
