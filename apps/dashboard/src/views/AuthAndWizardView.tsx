import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Rocket,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react';
import { ReservedSubdomains, SubdomainSchema } from '@matjary/schemas';
import { isValidEgyptianPhone, normalizeEgyptianPhone } from '@matjary/eg-geo';
import { CORE_THEMES } from '@matjary/themes';
import { useDashboard } from '../state/DashboardContext';

type AuthMode = 'otp' | 'email_password' | 'reset_password' | 'wizard';

export function AuthAndWizardView() {
  const { locale, tr, storeSettings, updateStoreSettings, setActiveSection, showToast, appendAuditLog } =
    useDashboard();

  const [mode, setMode] = useState<AuthMode>('wizard');

  // Mobile OTP state (FR-ONB-001)
  const [otpPhone, setOtpPhone] = useState('٠١٠١٢٣٤٥٦٧٨');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('482910');

  // Email + Password state (FR-ONB-002)
  const [authTab, setAuthTab] = useState<'login' | 'register'>('register');
  const [fullName, setFullName] = useState('أحمد محمود');
  const [email, setEmail] = useState('ahmed@anaka-eg.com');
  const [password, setPassword] = useState('Matjary@2026');
  const [rememberMe, setRememberMe] = useState(true);

  // Password Reset state (FR-ONB-005)
  const [resetIdentifier, setResetIdentifier] = useState('ahmed@anaka-eg.com');
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // 5-Step Guided Store Setup Wizard state (FR-ONB-006, FR-ONB-010)
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [wizNameAr, setWizNameAr] = useState(storeSettings.storeNameAr);
  const [wizNameEn, setWizNameEn] = useState(storeSettings.storeNameEn);
  const [wizSubdomain, setWizSubdomain] = useState(storeSettings.subdomain);
  const [wizCategory, setWizCategory] = useState<
    'fashion' | 'beauty' | 'grocery' | 'electronics' | 'handmade' | 'other'
  >(storeSettings.category);
  const [wizLang, setWizLang] = useState<'ar' | 'en'>(storeSettings.primaryLanguage);
  const [wizWhatsapp, setWizWhatsapp] = useState(storeSettings.whatsappClickToChatPhone);
  const [wizThemeId, setWizThemeId] = useState(storeSettings.activeThemeId);
  const [wizCod, setWizCod] = useState(true);
  const [wizInstapay, setWizInstapay] = useState(true);
  const [wizPaymob, setWizPaymob] = useState(true);
  const [wizCairoRateEgp, setWizCairoRateEgp] = useState('55');
  const [wizOtherGovRateEgp, setWizOtherGovRateEgp] = useState('80');

  const takenDemoSubdomains = ['zamalek-shop', 'cairo-mart', 'nile-store'];

  const subdomainValidation = useMemo(() => {
    const cleaned = wizSubdomain.trim().toLowerCase();
    if (!cleaned) {
      return { valid: false, message: tr('أدخل الرابط الفرعي للمتجر', 'Enter a store subdomain') };
    }
    if (ReservedSubdomains.includes(cleaned)) {
      return {
        valid: false,
        isReserved: true,
        message: tr(
          `الكلمة "${cleaned}" محجوزة للنظام ولا يمكن استخدامها كرابط متجر (FR-ONB-010)`,
          `"${cleaned}" is a platform-reserved subdomain and cannot be claimed (FR-ONB-010)`,
        ),
      };
    }
    const parsed = SubdomainSchema.safeParse(cleaned);
    if (!parsed.success) {
      return {
        valid: false,
        message: parsed.error.issues[0]?.message ?? tr('صيغة الرابط غير صالحة', 'Invalid subdomain format'),
      };
    }
    if (takenDemoSubdomains.includes(cleaned)) {
      return {
        valid: false,
        message: tr('هذا الرابط مستخدم بالفعل من تاجر آخر — جرّب إضافة "-eg"', 'Subdomain already taken — try adding "-eg"'),
      };
    }
    return {
      valid: true,
      normalized: parsed.data,
      message: tr(`متاح للتسجيل الفوري: ${parsed.data}.matjary.com`, `Available: ${parsed.data}.matjary.com`),
    };
  }, [tr, wizSubdomain]);

  const handleOtpSubmit = () => {
    if (!isValidEgyptianPhone(otpPhone)) {
      showToast(
        'يرجى إدخال رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015',
        'Enter a valid Egyptian mobile number (010, 011, 012, 015)',
      );
      return;
    }
    if (!otpSent) {
      setOtpSent(true);
      const e164 = normalizeEgyptianPhone(otpPhone);
      showToast(`تم إرسال كود التحقق SMS إلى ${e164}`, `OTP SMS sent to ${e164}`);
      return;
    }
    if (otpCode.trim().length < 4) {
      showToast('أدخل كود التحقق المكون من 6 أرقام', 'Enter the 6-digit OTP code');
      return;
    }
    showToast('تم التحقق من رقم الموبايل بنجاح! جاري فتح معالج إعداد المتجر', 'Mobile OTP verified! Opening Setup Wizard');
    setMode('wizard');
  };

  const handleGoogleSignIn = () => {
    showToast(
      'تم تسجيل الدخول عبر حساب Google (ahmed@anaka-eg.com) وبدء الفترة التجريبية ١٤ يوماً!',
      'Signed in with Google OAuth (ahmed@anaka-eg.com) — 14-day free trial started!',
    );
    setMode('wizard');
  };

  const handleLaunchWizardStore = () => {
    if (!subdomainValidation.valid) {
      setWizardStep(1);
      showToast('يرجى اختيار رابط فرعي متاح أولاً', 'Please choose a valid subdomain first');
      return;
    }
    const normalizedWhatsapp = normalizeEgyptianPhone(wizWhatsapp);
    if (!normalizedWhatsapp) {
      setWizardStep(3);
      showToast('رقم واتساب غير صالح', 'Invalid Egyptian WhatsApp number');
      return;
    }
    const chosenTheme = CORE_THEMES.find((t) => t.id === wizThemeId) ?? CORE_THEMES[0];
    updateStoreSettings({
      storeNameAr: wizNameAr,
      storeNameEn: wizNameEn || wizNameAr,
      subdomain: wizSubdomain.trim().toLowerCase(),
      category: wizCategory,
      primaryLanguage: wizLang,
      whatsappClickToChatPhone: normalizedWhatsapp,
      activeThemeId: chosenTheme.id,
      branding: {
        ...storeSettings.branding,
        primaryColor: chosenTheme.defaultPrimaryColor,
        accentColor: chosenTheme.defaultAccentColor,
        buttonStyle: chosenTheme.defaultButtonStyle,
      },
      codEnabled: wizCod,
      instapayEnabled: wizInstapay,
      paymobConnected: wizPaymob,
    });
    appendAuditLog(
      `إتمام معالج إعداد المتجر (${wizSubdomain.trim().toLowerCase()}.matjary.com)`,
      `Completed 5-Step Store Setup Wizard (${wizSubdomain.trim().toLowerCase()}.matjary.com)`,
      'onboarding',
    );
    showToast('🎉 مبروك! تم إعداد وإطلاق متجرك بنجاح', '🎉 Store configured and launched!');
    setActiveSection('home');
  };

  return (
    <div className="space-y-6">
      {/* Top Mode Switcher */}
      <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-emerald-600 text-white rounded-2xl p-5 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/20 px-3 py-1 rounded-full mb-2">
              <Sparkles size={13} />
              {tr('تجربة مجانية ١٤ يوماً بدون بطاقة بنكية (FR-ONB-001–010)', '14-Day Free Trial — No Credit Card Required')}
            </span>
            <h2 className="text-xl font-extrabold">
              {tr('بوابة التسجيل ومعالج إطلاق المتجر في ٥ خطوات', 'Merchant Auth & 5-Step Guided Store Setup Wizard')}
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-slate-900/30 p-1.5 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('otp')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                mode === 'otp' ? 'bg-white text-indigo-900 shadow' : 'text-white/90 hover:bg-white/10'
              }`}
            >
              {tr('موبايل OTP', 'Mobile OTP')}
            </button>
            <button
              type="button"
              onClick={() => setMode('email_password')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                mode === 'email_password' ? 'bg-white text-indigo-900 shadow' : 'text-white/90 hover:bg-white/10'
              }`}
            >
              {tr('بريد / Google', 'Email & Google')}
            </button>
            <button
              type="button"
              onClick={() => setMode('reset_password')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                mode === 'reset_password' ? 'bg-white text-indigo-900 shadow' : 'text-white/90 hover:bg-white/10'
              }`}
            >
              {tr('استعادة كلمة المرور', 'Password Reset')}
            </button>
            <button
              type="button"
              onClick={() => setMode('wizard')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                mode === 'wizard' ? 'bg-emerald-400 text-slate-950 shadow' : 'text-white/90 hover:bg-white/10'
              }`}
            >
              {tr('معالج الـ ٥ خطوات', '5-Step Wizard')}
            </button>
          </div>
        </div>
      </div>

      {/* 1. MOBILE OTP AUTH (FR-ONB-001) */}
      {mode === 'otp' && (
        <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Phone size={22} />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                {tr('التسجيل السريع برقم الموبايل المصري (OTP)', 'Quick Sign-In via Egyptian Mobile OTP')}
              </h3>
              <p className="text-xs text-slate-500">
                {tr('يدعم الأرقام العربية (٠١٠...) والإنجليزية (010/011/012/015)', 'Supports Eastern (٠١٠) & Western digits')}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tr('رقم الموبايل المصري', 'Egyptian Mobile Number')}
            </label>
            <input
              type="text"
              value={otpPhone}
              onChange={(e) => {
                setOtpPhone(e.target.value);
                setOtpSent(false);
              }}
              placeholder="01012345678 / ٠١٠١٢٣٤٥٦٧٨"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {otpPhone && (
              <p className={`text-xs mt-1 font-medium ${isValidEgyptianPhone(otpPhone) ? 'text-emerald-600' : 'text-rose-600'}`}>
                {isValidEgyptianPhone(otpPhone)
                  ? `${tr('صيغة E.164 المعتمدة:', 'Normalized E.164:')} ${normalizeEgyptianPhone(otpPhone)}`
                  : tr('يجب أن يبدأ الرقم بـ 010 أو 011 أو 012 أو 015 (11 رقماً)', 'Must be a valid 11-digit 010/011/012/015 mobile number')}
              </p>
            )}
          </div>

          {otpSent && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('كود التحقق المرسل في رسالة SMS (6 أرقام)', '6-Digit SMS Verification Code')}
              </label>
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-400 bg-emerald-50/40 text-center font-mono text-lg tracking-widest font-bold"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleOtpSubmit}
            className="w-full min-h-[48px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition shadow-sm"
          >
            {otpSent ? tr('تأكيد الكود ومتابعة إعداد المتجر', 'Verify OTP & Continue') : tr('إرسال كود التحقق SMS', 'Send SMS OTP Code')}
          </button>

          <div className="relative py-2 text-center">
            <span className="text-xs text-slate-400 bg-white px-3">{tr('أو المتابعة عبر', 'Or continue with')}</span>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full min-h-[46px] bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold rounded-xl text-xs flex items-center justify-center gap-2"
          >
            <ShieldCheck size={16} className="text-indigo-600" />
            <span>{tr('المتابعة بحساب Google بضغطة واحدة (FR-ONB-003)', 'Continue with Google Sign-In (FR-ONB-003)')}</span>
          </button>
        </div>
      )}

      {/* 2. EMAIL + PASSWORD & GOOGLE SIGN-IN (FR-ONB-002, 003, 004) */}
      {mode === 'email_password' && (
        <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex gap-2 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setAuthTab('register')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                authTab === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {tr('إنشاء حساب تاجر جديد', 'Create Merchant Account')}
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('login')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                authTab === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {tr('تسجيل الدخول', 'Sign In')}
            </button>
          </div>

          {authTab === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{tr('الاسم بالكامل', 'Full Name')}</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tr('البريد الإلكتروني أو رقم الموبايل', 'Email Address or Mobile Number')}
            </label>
            <div className="relative">
              <Mail size={16} className="absolute top-3 start-3.5 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full ps-10 pe-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tr('كلمة المرور (٨ أحرف على الأقل)', 'Password (min 8 chars)')}
            </label>
            <div className="relative">
              <Lock size={16} className="absolute top-3 start-3.5 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full ps-10 pe-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2 text-slate-600 font-medium">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600"
              />
              <span>{tr('تذكرني لمدة ٣٠ يوماً', 'Remember session for 30 days')}</span>
            </label>
            <button
              type="button"
              onClick={() => setMode('reset_password')}
              className="text-emerald-600 font-bold hover:underline"
            >
              {tr('نسيت كلمة المرور؟', 'Forgot password?')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (password.length < 8) {
                showToast('كلمة المرور يجب ألا تقل عن ٨ أحرف', 'Password must be at least 8 characters');
                return;
              }
              showToast(
                authTab === 'register'
                  ? 'تم إنشاء الحساب بنجاح! لنكمل إعداد متجرك'
                  : 'تم تسجيل الدخول بنجاح!',
                authTab === 'register' ? 'Account created! Starting Setup Wizard' : 'Signed in successfully!',
              );
              setMode('wizard');
            }}
            className="w-full min-h-[48px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm"
          >
            {authTab === 'register' ? tr('إنشاء الحساب وبدء التجربة المجانية', 'Create Account & Start Trial') : tr('دخول للوحة التحكم', 'Sign In')}
          </button>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full min-h-[46px] bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold rounded-xl text-xs flex items-center justify-center gap-2"
          >
            <ShieldCheck size={16} className="text-indigo-600" />
            <span>{tr('تسجيل الدخول عبر Google OAuth', 'Sign in with Google')}</span>
          </button>
        </div>
      )}

      {/* 3. PASSWORD RESET (FR-ONB-005) */}
      {mode === 'reset_password' && (
        <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <KeyRound size={22} />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                {tr('استعادة وتعيين كلمة مرور جديدة (FR-ONB-005)', 'Password Reset Flow (FR-ONB-005)')}
              </h3>
              <p className="text-xs text-slate-500">
                {tr('عبر كود SMS للموبايل أو رابط استعادة للبريد الإلكتروني', 'Reset via SMS OTP or Email recovery token')}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tr('البريد الإلكتروني أو رقم الموبايل المسجل', 'Registered Email or Mobile Phone')}
            </label>
            <input
              type="text"
              value={resetIdentifier}
              onChange={(e) => setResetIdentifier(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          {resetStep === 2 && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('كود الاستعادة المرسل', 'Recovery OTP / Token')}
                </label>
                <input
                  type="text"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="994210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('كلمة المرور الجديدة (٨ أحرف على الأقل)', 'New Password (min 8 chars)')}
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              if (resetStep === 1) {
                setResetStep(2);
                setResetToken('994210');
                showToast('تم إرسال رمز استعادة كلمة المرور (صالح لمدة ١٥ دقيقة)', 'Recovery code sent (valid for 15 minutes)');
              } else {
                if (newPassword.length < 8) {
                  showToast('كلمة المرور الجديدة يجب أن تكون ٨ أحرف على الأقل', 'New password must be at least 8 characters');
                  return;
                }
                showToast('تم تغيير كلمة المرور وإلغاء الجلسات القديمة بنجاح!', 'Password updated and old sessions revoked!');
                setResetStep(1);
                setMode('email_password');
              }
            }}
            className="w-full min-h-[48px] bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-sm"
          >
            {resetStep === 1 ? tr('إرسال كود الاستعادة', 'Send Recovery Code') : tr('تأكيد كلمة المرور الجديدة', 'Confirm New Password')}
          </button>
        </div>
      )}

      {/* 4. 5-STEP GUIDED STORE SETUP WIZARD (FR-ONB-006, FR-ONB-010) */}
      {mode === 'wizard' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-6">
          {/* Stepper Indicator */}
          <div className="grid grid-cols-5 gap-2">
            {[
              { step: 1 as const, ar: '١. الاسم والرابط', en: '1. Name & URL' },
              { step: 2 as const, ar: '٢. النشاط والقالب', en: '2. Category & Theme' },
              { step: 3 as const, ar: '٣. واتساب والهوية', en: '3. WhatsApp & Brand' },
              { step: 4 as const, ar: '٤. وسائل الدفع', en: '4. Payments' },
              { step: 5 as const, ar: '٥. الشحن والإطلاق', en: '5. Shipping & Launch' },
            ].map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => setWizardStep(s.step)}
                className={`p-2.5 rounded-xl text-center border text-xs font-bold transition ${
                  wizardStep === s.step
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : wizardStep > s.step
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}
              >
                {locale === 'ar' ? s.ar : s.en}
              </button>
            ))}
          </div>

          {/* STEP 1: Store Name & Real-Time Subdomain Validation */}
          {wizardStep === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
                <Store size={20} className="text-emerald-600" />
                <h3>{tr('الخطوة ١: اسم المتجر والرابط الفرعي المجاني', 'Step 1: Store Name & Free Subdomain')}</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {tr('اسم المتجر (بالعربية) *', 'Store Name (Arabic) *')}
                  </label>
                  <input
                    type="text"
                    value={wizNameAr}
                    onChange={(e) => setWizNameAr(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {tr('اسم المتجر (بالإنجليزية)', 'Store Name (English)')}
                  </label>
                  <input
                    type="text"
                    value={wizNameEn}
                    onChange={(e) => setWizNameEn(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('رابط المتجر المجاني الفوري (SubdomainSchema + فحص الكلمات المحجوزة)', 'Free Storefront Subdomain (Real-time SubdomainSchema validation)')}
                </label>
                <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500" dir="ltr">
                  <span className="bg-slate-100 text-slate-500 px-3 py-2.5 text-xs font-mono border-r border-slate-300">
                    https://
                  </span>
                  <input
                    type="text"
                    value={wizSubdomain}
                    onChange={(e) => setWizSubdomain(e.target.value)}
                    className="flex-1 px-3 py-2.5 text-sm font-mono focus:outline-none"
                    placeholder="anaka"
                  />
                  <span className="bg-slate-100 text-slate-600 px-3 py-2.5 text-xs font-mono font-bold border-l border-slate-300">
                    .matjary.com
                  </span>
                </div>

                {/* Live Subdomain Feedback */}
                <div
                  className={`mt-2 p-3 rounded-xl border flex items-center gap-2 text-xs font-bold ${
                    subdomainValidation.valid
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {subdomainValidation.valid ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  <span>{subdomainValidation.message}</span>
                </div>

                {/* Quick Test Chips for Reserved Words Rejection (FR-ONB-010) */}
                <div className="mt-3">
                  <span className="text-[11px] text-slate-500 block mb-1.5">
                    {tr('اختبر رفض الكلمات المحجوزة للنظام تلقائياً (FR-ONB-010):', 'Test reserved subdomain rejection (FR-ONB-010):')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {['admin', 'api', 'checkout', 'www', 'matjary', 'anaka-cotton'].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => setWizSubdomain(sample)}
                        className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border ${
                          ReservedSubdomains.includes(sample)
                            ? 'bg-rose-50/70 text-rose-700 border-rose-200 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Category, Language & Recommended Theme */}
          {wizardStep === 2 && (
            <div className="space-y-4">
              <h3 className="font-bold text-base text-slate-900">
                {tr('الخطوة ٢: نشاط المتجر واللغة والقالب المقترح', 'Step 2: Business Category, Primary Language & Theme')}
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'fashion', ar: 'ملابس وأزياء', en: 'Fashion & Apparel', theme: 'theme-rawnaq' },
                    { id: 'grocery', ar: 'سوبر ماركت وأغذية', en: 'Grocery & Food', theme: 'theme-baqala' },
                    { id: 'electronics', ar: 'إلكترونيات وموبايل', en: 'Electronics', theme: 'theme-tekno' },
                    { id: 'handmade', ar: 'مشغولات يدوية وهدايا', en: 'Handmade & Leather', theme: 'theme-sanaa' },
                    { id: 'beauty', ar: 'تجميل وعناية', en: 'Beauty & Skincare', theme: 'theme-nawaem' },
                    { id: 'other', ar: 'نشاط تجاري آخر', en: 'General Retail', theme: 'theme-rawnaq' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setWizCategory(cat.id);
                      setWizThemeId(cat.theme);
                    }}
                    className={`p-3.5 rounded-xl border text-start transition ${
                      wizCategory === cat.id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <p className="font-bold text-xs sm:text-sm">{locale === 'ar' ? cat.ar : cat.en}</p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {tr('اللغة الأساسية لواجهة المتجر', 'Primary Storefront Language')}
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setWizLang('ar')}
                      className={`flex-1 py-2.5 rounded-xl border text-xs font-bold ${
                        wizLang === 'ar' ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-300'
                      }`}
                    >
                      العربية (RTL)
                    </button>
                    <button
                      type="button"
                      onClick={() => setWizLang('en')}
                      className={`flex-1 py-2.5 rounded-xl border text-xs font-bold ${
                        wizLang === 'en' ? 'bg-emerald-600 text-white border-emerald-600' : 'border-slate-300'
                      }`}
                    >
                      English (LTR)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {tr('القالب المقترح تلقائياً لنشاطك', 'Auto-Matched Storefront Theme')}
                  </label>
                  <select
                    value={wizThemeId}
                    onChange={(e) => setWizThemeId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {CORE_THEMES.map((th) => (
                      <option key={th.id} value={th.id}>
                        {locale === 'ar' ? `${th.nameAr} (${th.name})` : `${th.name} (${th.nameAr})`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Customer WhatsApp & Brand */}
          {wizardStep === 3 && (
            <div className="space-y-4">
              <h3 className="font-bold text-base text-slate-900">
                {tr('الخطوة ٣: رقم واتساب خدمة العملاء وشعار المتجر', 'Step 3: Customer WhatsApp Number & Brand Identity')}
              </h3>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('رقم واتساب لاستقبال استفسارات وطلبات العملاء *', 'Customer-Facing WhatsApp Number *')}
                </label>
                <input
                  type="text"
                  value={wizWhatsapp}
                  onChange={(e) => setWizWhatsapp(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  placeholder="+201001112233"
                />
                <p className="text-xs text-slate-500 mt-1">
                  {isValidEgyptianPhone(wizWhatsapp)
                    ? `✅ E.164: ${normalizeEgyptianPhone(wizWhatsapp)}`
                    : tr('يرجى إدخال رقم موبايل مصري صحيح', 'Please enter a valid Egyptian mobile number')}
                </p>
              </div>
            </div>
          )}

          {/* STEP 4: Payment Methods */}
          {wizardStep === 4 && (
            <div className="space-y-3">
              <h3 className="font-bold text-base text-slate-900">
                {tr('الخطوة ٤: تفعيل طرق الدفع المناسبة للسوق المصري', 'Step 4: Enable Egyptian Payment Methods')}
              </h3>
              {[
                {
                  checked: wizCod,
                  onChange: setWizCod,
                  titleAr: 'الدفع نقداً عند الاستلام (COD) — مفعّل افتراضياً',
                  titleEn: 'Cash on Delivery (COD) — Recommended Default in Egypt',
                  descAr: 'يدعم تأكيد الطلب التلقائي برسالة واتساب لتقليل المرتجعات',
                  descEn: 'Includes automated 2-way WhatsApp COD confirmation',
                },
                {
                  checked: wizInstapay,
                  onChange: setWizInstapay,
                  titleAr: 'تحويل إنستاباي (InstaPay) مع إرفاق صورة الإيصال',
                  titleEn: 'InstaPay Manual Transfer with Receipt Upload',
                  descAr: 'تحويل لحظي لحسابك البنكي أو عنوان IPA بدون عمولة بوابة دفع',
                  descEn: 'Zero-fee instant IPA transfer with dashboard receipt verification',
                },
                {
                  checked: wizPaymob,
                  onChange: setWizPaymob,
                  titleAr: 'الدفع الإلكتروني عبر Paymob (بطاقات بنكية، ميزة، محافظ فودافون كاش وفوري)',
                  titleEn: 'Paymob Online Payments (Visa/Mastercard, Meeza, Mobile Wallets, Fawry)',
                  descAr: 'تحصيل فوري بالبطاقات والمحافظ الإلكترونية',
                  descEn: 'Accept cards, Meeza, Vodafone Cash & Fawry reference codes',
                },
              ].map((pm, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={pm.checked}
                    onChange={(e) => pm.onChange(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded text-emerald-600"
                  />
                  <div>
                    <p className="font-bold text-sm text-slate-900">{locale === 'ar' ? pm.titleAr : pm.titleEn}</p>
                    <p className="text-xs text-slate-500">{locale === 'ar' ? pm.descAr : pm.descEn}</p>
                  </div>
                </label>
              ))}
            </div>
          )}

          {/* STEP 5: Default Shipping & Launch */}
          {wizardStep === 5 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 font-bold text-base text-slate-900">
                <Truck size={20} className="text-emerald-600" />
                <h3>{tr('الخطوة ٥: أسعار الشحن المبدئية وإطلاق المتجر', 'Step 5: Quick Governorate Shipping Rates & Launch')}</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {tr('سعر شحن القاهرة والجيزة (ج.م)', 'Cairo & Giza Flat Rate (EGP)')}
                  </label>
                  <input
                    type="number"
                    value={wizCairoRateEgp}
                    onChange={(e) => setWizCairoRateEgp(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {tr('سعر شحن باقي المحافظات (ج.م)', 'Other 25 Governorates Rate (EGP)')}
                  </label>
                  <input
                    type="number"
                    value={wizOtherGovRateEgp}
                    onChange={(e) => setWizOtherGovRateEgp(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <p className="font-bold text-sm">
                  {tr('ملخص جاهزية متجرك للإطلاق:', 'Your Store Launch Summary:')}
                </p>
                <p>
                  • {tr('الرابط:', 'URL:')} <strong className="font-mono">https://{wizSubdomain}.matjary.com</strong>
                </p>
                <p>
                  • {tr('وسائل الدفع:', 'Payments:')}{' '}
                  {[wizCod && 'COD', wizInstapay && 'InstaPay', wizPaymob && 'Paymob'].filter(Boolean).join(' • ')}
                </p>
              </div>
            </div>
          )}

          {/* Wizard Navigation Footer */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              disabled={wizardStep === 1}
              onClick={() => setWizardStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4 | 5) : s))}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 disabled:opacity-40"
            >
              {tr('السابق', 'Previous')}
            </button>

            {wizardStep < 5 ? (
              <button
                type="button"
                onClick={() => setWizardStep((s) => (s < 5 ? ((s + 1) as 1 | 2 | 3 | 4 | 5) : s))}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <span>{tr('الخطوة التالية', 'Next Step')}</span>
                <ArrowRight size={14} className={locale === 'ar' ? 'rotate-180' : ''} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLaunchWizardStore}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-md"
              >
                <Rocket size={16} />
                <span>{tr('حفظ الإعدادات وإطلاق المتجر الآن!', 'Save & Launch Store Now!')}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
