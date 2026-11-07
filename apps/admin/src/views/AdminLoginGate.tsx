import { useState, type FormEvent } from 'react';
import { AlertTriangle, Check, Globe, KeyRound, Lock, Server, Shield, Terminal } from 'lucide-react';
import {
  DEFAULT_LIVE_API_URL,
  getAdminApiBaseUrl,
  setAdminApiBaseUrl,
} from '../services/adminApiClient';
import { useAdmin } from '../state/AdminContext';

export function AdminLoginGate() {
  const { locale, setLocale, tr, signInOperator } = useAdmin();
  const [token, setToken] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [allowOfflineSandbox, setAllowOfflineSandbox] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeApiUrl, setActiveApiUrl] = useState(() => getAdminApiBaseUrl());
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [customApiUrl, setCustomApiUrl] = useState(() => getAdminApiBaseUrl());
  const [saveSuccess, setSaveSuccess] = useState(false);

  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const handleApplyServer = (urlToSet: string) => {
    setAdminApiBaseUrl(urlToSet);
    const updated = getAdminApiBaseUrl();
    setActiveApiUrl(updated);
    setCustomApiUrl(updated);
    setError(null);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token.trim() || !twoFactorCode.trim()) {
      setError(
        tr(
          'يرجى إدخال رمز المشغّل السري وكود التحقق الثنائي (6 أرقام)',
          'Please enter both your Operator Access Token and 6-digit TOTP 2FA code',
        ),
      );
      return;
    }

    setLoading(true);
    try {
      await signInOperator(token.trim(), twoFactorCode.trim(), allowOfflineSandbox);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr(
              'فشل التحقق من صلاحيات المشغّل أو تعذر الاتصال بالخادم الرئيسي',
              'Operator authentication failed or Platform API is unreachable',
            ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between px-4 py-8">
      <div className="max-w-md w-full mx-auto flex justify-end">
        <button
          type="button"
          onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold border border-slate-800"
        >
          <Globe size={14} />
          <span>{locale === 'ar' ? 'English' : 'العربية'}</span>
        </button>
      </div>

      <div className="max-w-md w-full mx-auto bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30 shrink-0">
            <Shield size={26} />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800/70 mb-1">
              FR-ADM-010 • Zero-Trust Operator Gate
            </span>
            <h1 className="text-lg font-extrabold text-white">
              {tr('بوابة الإدارة السيادية — متجري', 'Matjary Sovereign Admin Gate')}
            </h1>
            <p className="text-xs text-slate-400">
              {tr(
                'الدخول مقيد بمشغلي المنصة المعتمدين عبر رمز الوصول + المصادقة الثنائية TOTP',
                'Restricted to authorized platform operators via Access Token + TOTP 2FA',
              )}
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-950/70 border border-rose-800 p-4 text-xs text-rose-200 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={16} className="text-rose-400 shrink-0 mt-0.5" />
              <span className="font-bold leading-relaxed">{error}</span>
            </div>
            {activeApiUrl !== DEFAULT_LIVE_API_URL && (
              <div className="pt-2 border-t border-rose-900/60 flex items-center justify-between gap-2">
                <span className="text-[11px] text-rose-300">
                  {tr('التبديل إلى خادم ريلواي المباشر؟', 'Switch to live Railway server?')}
                </span>
                <button
                  type="button"
                  onClick={() => handleApplyServer(DEFAULT_LIVE_API_URL)}
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] shadow transition cursor-pointer"
                >
                  {tr('⚡ استخدام Railway', '⚡ Connect to Railway')}
                </button>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-300">
              {tr('رمز مشغّل المنصة (x-admin-token)', 'Operator Access Token (x-admin-token)')}
            </label>
            <div className="relative">
              <Lock size={15} className="absolute top-3.5 start-3.5 text-slate-500" />
              <input
                type="password"
                autoComplete="off"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder={tr('أدخل رمز المشغّل السري...', 'Enter operator secret token...')}
                className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl ps-10 pe-3.5 py-2.5 text-sm text-white font-mono focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-300">
              {tr(
                'رمز التحقق الثنائي 2FA (Google Authenticator — ٦ أرقام)',
                'TOTP 2FA Code (Google Authenticator — 6 digits)',
              )}
            </label>
            <div className="relative">
              <KeyRound size={15} className="absolute top-3.5 start-3.5 text-slate-500" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl ps-10 pe-3.5 py-2.5 text-sm tracking-[0.35em] text-emerald-300 font-mono font-bold focus:outline-none"
              />
            </div>
          </div>

          {isLocalHost && (
            <label className="flex items-center gap-2 text-[11px] text-slate-400 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={allowOfflineSandbox}
                onChange={(e) => setAllowOfflineSandbox(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-indigo-600"
              />
              <span>
                {tr(
                  'السماح بوضع المحاكاة المحلي عند إيقاف خادم API (بيئة التطوير فقط)',
                  'Allow offline sandbox fallback if local API is stopped (localhost dev only)',
                )}
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-extrabold text-sm shadow-lg shadow-indigo-600/25 transition cursor-pointer"
          >
            {loading
              ? tr('جارٍ التحقق من الجلسة ومزامنة البيانات...', 'Verifying 2FA & Syncing Live Ledger...')
              : tr('تسجيل الدخول السيادي الموثّق', 'Verify 2FA & Unlock Console')}
          </button>
        </form>

        {showServerConfig && (
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-300 flex items-center gap-1.5">
                <Server size={14} className="text-indigo-400" />
                {tr('عنوان خادم المنصة (API Endpoint)', 'Platform API Endpoint')}
              </span>
              {saveSuccess && (
                <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                  <Check size={12} />
                  {tr('تم الحفظ', 'Saved')}
                </span>
              )}
            </div>
            <input
              type="text"
              value={customApiUrl}
              onChange={(e) => setCustomApiUrl(e.target.value)}
              placeholder="https://..."
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleApplyServer(DEFAULT_LIVE_API_URL)}
                  className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-mono cursor-pointer"
                >
                  Railway Live
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyServer('http://localhost:4000/api/v1')}
                  className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-mono cursor-pointer"
                >
                  Localhost
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleApplyServer(customApiUrl)}
                className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow cursor-pointer"
              >
                {tr('حفظ الرابط', 'Apply URL')}
              </button>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-500 font-mono">
          <span className="inline-flex items-center gap-1.5 truncate">
            <Terminal size={12} className="text-indigo-400 shrink-0" />
            <span className="truncate">{activeApiUrl}</span>
          </span>
          <button
            type="button"
            onClick={() => setShowServerConfig(!showServerConfig)}
            className="shrink-0 text-indigo-400 hover:text-indigo-300 underline font-sans text-xs cursor-pointer"
          >
            {showServerConfig
              ? tr('إخفاء', 'Hide')
              : tr('تعديل الخادم', 'Change Server')}
          </button>
        </div>
      </div>

      <div className="text-center text-[11px] text-slate-600 font-mono">
        Matjary (متجري) Sovereign Operations • All sign-in attempts are logged with IP & timestamp
      </div>
    </div>
  );
}

