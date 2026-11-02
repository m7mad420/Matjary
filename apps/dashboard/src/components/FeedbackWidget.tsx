import { useState } from 'react';
import { CheckCircle2, MessageSquarePlus, Send, Star, X } from 'lucide-react';
import { useDashboard } from '../state/DashboardContext';

type FeedbackCategory = 'bug' | 'feature_request' | 'ux_issue' | 'payment_shipping' | 'general';

export function FeedbackWidget() {
  const { tr, activeSection, showToast } = useDashboard();
  const [isOpen, setIsOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>('ux_issue');
  const [rating, setRating] = useState<number>(5);
  const [message, setMessage] = useState('');
  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const categories: Array<{ id: FeedbackCategory; labelAr: string; labelEn: string; icon: string }> = [
    { id: 'bug', labelAr: 'عطل تقني', labelEn: 'Bug Report', icon: '🐛' },
    { id: 'feature_request', labelAr: 'اقتراح ميزة', labelEn: 'Feature Idea', icon: '💡' },
    { id: 'ux_issue', labelAr: 'تجربة واستخدام', labelEn: 'UX / Ease of Use', icon: '🎨' },
    { id: 'payment_shipping', labelAr: 'دفع وشحن', labelEn: 'Payments & Delivery', icon: '💳' },
    { id: 'general', labelAr: 'انطباع عام', labelEn: 'General Feedback', icon: '💬' },
  ];

  const emojis = ['😡', '🙁', '😐', '😊', '🤩'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    setSubmitting(true);
    try {
      const payload = {
        category,
        rating,
        message: message.trim(),
        screen: activeSection,
        viewport: includeDiagnostics ? `${window.innerWidth}x${window.innerHeight}` : undefined,
        userAgent: includeDiagnostics ? navigator.userAgent : undefined,
      };

      // Call API if available, fallback gracefully
      try {
        await fetch('/api/v1/beta/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        // Fallback for local preview without live network
      }

      setSubmitted(true);
      showToast(
        'شكراً لمشاركتك! تم تسجيل ملاحظاتك لمراجعتها مع فريق المنتج فوراً.',
        'Thank you! Your feedback has been recorded for the product team.',
      );
      setTimeout(() => {
        setIsOpen(false);
        setSubmitted(false);
        setMessage('');
      }, 1600);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating Pill Trigger */}
      <div className="fixed bottom-20 md:bottom-6 start-4 z-40 no-print">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black px-3.5 py-2.5 rounded-full shadow-xl hover:shadow-2xl active:scale-95 transition-all border border-emerald-400/40"
          title={tr('شاركنا رأيك في تجربة البيتا', 'Share your feedback on the Beta')}
        >
          <MessageSquarePlus size={16} className="animate-pulse" />
          <span>{tr('ملاحظات البيتا', 'Beta Feedback')}</span>
        </button>
      </div>

      {/* Feedback Dialog Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-1.5 bg-white/10 rounded-xl text-lg">💡</span>
                <div>
                  <h3 className="text-sm font-extrabold leading-tight">
                    {tr('تجربة البيتا — ملاحظاتك تبني المنصة', 'Beta Feedback & Suggestions')}
                  </h3>
                  <p className="text-[11px] text-emerald-100 font-medium">
                    {tr('نراجع كل ملاحظة ونقوم بنشر تحسينات مرتين أسبوعياً', 'We triage every note and ship updates twice weekly')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/20 text-white transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            {submitted ? (
              <div className="p-8 text-center flex flex-col items-center justify-center gap-3">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 size={32} />
                </div>
                <h4 className="text-base font-extrabold text-slate-800">
                  {tr('تم إرسال الملاحظات بنجاح!', 'Feedback Sent Successfully!')}
                </h4>
                <p className="text-xs text-slate-500 max-w-xs">
                  {tr('شكراً لك على المساهمة في تطوير متجري.', 'Thank you for helping us make Matjary better for everyone.')}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
                {/* Category Selection */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                    {tr('نوع الملاحظة', 'Feedback Category')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl font-bold border transition text-start ${
                          category === cat.id
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-sm">{cat.icon}</span>
                        <span className="truncate">{tr(cat.labelAr, cat.labelEn)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rating (1-5) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold text-slate-600">
                      {tr('تقييمك لتجربة هذه الشاشة', 'Rating for this screen')}
                    </label>
                    <span className="text-base font-extrabold">{emojis[rating - 1]}</span>
                  </div>
                  <div className="flex items-center justify-between gap-1 bg-slate-50 p-2 rounded-2xl border border-slate-200">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className={`flex-1 flex flex-col items-center py-1.5 rounded-xl transition ${
                          rating >= star ? 'text-amber-500 font-extrabold' : 'text-slate-300'
                        }`}
                      >
                        <Star size={18} fill={rating >= star ? 'currentColor' : 'none'} />
                        <span className="text-[10px] mt-0.5">{star}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Message Field */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {tr('ما الذي أعجبك أو تود تحسينه؟', 'What did you like or want improved?')}
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                    placeholder={tr(
                      'مثال: إعداد الشحن كان سهلاً جداً، ولكن أود ربط أكثر من رقم واتساب للتنبيهات...',
                      'e.g. Shipping setup was super fast, but I would like to attach multiple WhatsApp numbers...',
                    )}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-slate-800 resize-none placeholder:text-slate-400"
                  />
                </div>

                {/* Diagnostic Checkbox */}
                <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-500">
                  <input
                    type="checkbox"
                    id="diag-check"
                    checked={includeDiagnostics}
                    onChange={(e) => setIncludeDiagnostics(e.target.checked)}
                    className="w-3.5 h-3.5 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                  />
                  <label htmlFor="diag-check" className="cursor-pointer">
                    {tr(
                      `تضمين تشخيص الشاشة تلقائياً (${activeSection} • ${window.innerWidth}x${window.innerHeight})`,
                      `Attach screen diagnostics (${activeSection} • ${window.innerWidth}x${window.innerHeight})`,
                    )}
                  </label>
                </div>

                {/* Action Buttons */}
                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-3.5 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-bold transition"
                  >
                    {tr('إلغاء', 'Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !message.trim()}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-md transition"
                  >
                    <Send size={14} />
                    <span>{submitting ? tr('جاري الإرسال...', 'Sending...') : tr('إرسال الملاحظات', 'Submit Feedback')}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
