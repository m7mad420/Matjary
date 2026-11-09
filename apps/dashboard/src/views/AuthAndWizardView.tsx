import { useState, useMemo } from 'react';
import {
  Store,
  UserCheck,
  Globe,
  Image as ImageIcon,
  MessageCircle,
  PackagePlus,
  Rocket,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  KeyRound,
  Mail,
  Lock,
  Phone,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { ReservedSubdomains, SubdomainSchema } from '@matjary/schemas';
import { isValidEgyptianPhone, normalizeEgyptianPhone } from '@matjary/eg-geo';
import { useDashboard } from '../state/DashboardContext';
import { apiClient, resolveLiveStorefrontUrl } from '../services/apiClient';
import {
  auth as firebaseAuth,
  googleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from '../services/firebase';

type OnboardingStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export function AuthAndWizardView() {
  const {
    locale,
    tr,
    storeSettings,
    updateStoreSettingsInApi,
    createProductInApi,
    setProducts,
    setOrders,
    syncWithApi,
    setActiveSection,
    showToast,
    setSession,
    session,
    setIsGuestMode,
  } = useDashboard();

  const [authMode, setAuthMode] = useState<'onboarding' | 'login'>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      if (p.get('storeName') || p.get('phone') || p.get('mode') === 'onboarding') {
        return 'onboarding';
      }
    }
    return session?.token ? 'onboarding' : 'login';
  });
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(1);
  const [loading, setLoading] = useState(false);
  const [publishComplete, setPublishComplete] = useState(false);

  // Step 1: Account
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('phone') || '';
    }
    return '';
  });

  // Login Mode State
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Step 2: Business Name
  const [storeNameAr, setStoreNameAr] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('storeName') || '';
    }
    return '';
  });
  const [storeNameEn, setStoreNameEn] = useState('');
  const [category, setCategory] = useState<'fashion' | 'beauty' | 'grocery' | 'electronics' | 'handmade' | 'other'>(
    'fashion',
  );

  // Step 3: Store URL
  const [subdomain, setSubdomain] = useState('');
  const [isSubdomainAvailable, setIsSubdomainAvailable] = useState<boolean | null>(null);

  // Step 4: Logo & Colors
  const [logoUrl, setLogoUrl] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#059669');

  // Step 5: WhatsApp
  const [whatsappPhone, setWhatsappPhone] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('phone') || '';
    }
    return '';
  });

  // Step 6: First Product
  const [prodTitleAr, setProdTitleAr] = useState('');
  const [prodTitleEn, setProdTitleEn] = useState('');
  const [prodPriceEgp, setProdPriceEgp] = useState('');
  const [prodStock, setProdStock] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState('');

  // Subdomain Validation
  const subdomainValidation = useMemo(() => {
    const cleaned = (subdomain || '').trim().toLowerCase();
    if (!cleaned) {
      return { valid: false, message: tr('أدخل رابط متجرك', 'Enter a store subdomain') };
    }
    if (ReservedSubdomains.includes(cleaned)) {
      return {
        valid: false,
        message: tr(`الكلمة "${cleaned}" محجوزة للنظام`, `"${cleaned}" is reserved by the platform`),
      };
    }
    const parsed = SubdomainSchema.safeParse(cleaned);
    if (!parsed.success) {
      return {
        valid: false,
        message: parsed.error.issues[0]?.message ?? tr('صيغة الرابط غير صالحة', 'Invalid subdomain format'),
      };
    }
    return {
      valid: true,
      normalized: parsed.data,
      message: tr(`متاح للتسجيل: ${parsed.data}.matjary.com`, `Available: ${parsed.data}.matjary.com`),
    };
  }, [subdomain, tr]);

  // Handle Quick 1-Click Demo Login
  const handleQuickDemoLogin = async () => {
    setLoginIdentifier('merchant@matjary.com');
    setLoginPassword('demo123456');
    setLoading(true);
    try {
      const res = await apiClient.login({
        identifier: 'merchant@matjary.com',
        password: 'demo123456',
      });

      if (res.ok && res.data) {
        setSession({
          token: res.data.sessionToken,
          storeId: res.data.storeId,
          user: res.data.user,
        });
        showToast('تم تسجيل الدخول كتاجر تجريبي بنجاح', 'Demo merchant logged in successfully');
        setActiveSection('home');
      } else {
        // Fallback demo session if API is in offline sandbox
        const fallbackSession = {
          token: 'demo-seeded-session-token',
          storeId: '00000000-0000-4000-8000-000000000101',
          user: {
            id: '00000000-0000-4000-8000-000000000001',
            email: 'merchant@matjary.com',
            fullName: 'أحمد محمود',
            phone: '+201012345678',
            role: 'owner',
          },
        };
        setSession(fallbackSession);
        showToast('تم الدخول كتاجر تجريبي (الوضع المحلي)', 'Demo merchant logged in (local mode)');
        setActiveSection('home');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGuestExplore = () => {
    setIsGuestMode(true);
    setActiveSection('home');
    showToast('أنت الآن تتصفح لوحة التحكم كزائر', 'Exploring dashboard as guest');
  };

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // 1. Try backend API login
      const res = await apiClient.login({
        identifier: loginIdentifier.trim(),
        password: loginPassword,
      });

      if (res.ok && res.data) {
        // Also sync Firebase session in background if identifier is email
        if (loginIdentifier.includes('@')) {
          signInWithEmailAndPassword(firebaseAuth, loginIdentifier.trim(), loginPassword).catch(() => {});
        }
        setSession({
          token: res.data.sessionToken,
          storeId: res.data.storeId,
          user: res.data.user,
        });
        showToast('تم تسجيل الدخول بنجاح', 'Logged in successfully');
        setActiveSection('home');
        return;
      }

      // 2. If backend credentials failed and identifier is an email, attempt Firebase Auth
      if (loginIdentifier.includes('@')) {
        try {
          const cred = await signInWithEmailAndPassword(firebaseAuth, loginIdentifier.trim(), loginPassword);
          const idToken = await cred.user.getIdToken();
          const syncRes = await apiClient.loginGoogle({
            idToken,
            email: cred.user.email || loginIdentifier.trim(),
            name: cred.user.displayName || loginIdentifier.split('@')[0],
          });
          if (syncRes.ok && syncRes.data) {
            setSession({
              token: syncRes.data.sessionToken,
              storeId: syncRes.data.storeId,
              user: syncRes.data.user,
            });
            showToast('تم تسجيل الدخول عبر Firebase بنجاح', 'Signed in via Firebase successfully');
            if (syncRes.data.storeId) {
              setActiveSection('home');
            } else {
              setCurrentStep(2);
              setAuthMode('onboarding');
            }
            return;
          }
        } catch (fbErr: any) {
          console.warn('Firebase login attempt:', fbErr.code);
        }
      }

      showToast(
        res.error || 'بيانات الدخول غير صحيحة، يرجى المحاولة مرة أخرى',
        res.error || 'Invalid credentials, please try again',
      );
    } finally {
      setLoading(false);
    }
  };

  // Google Sign-In with Firebase Auth
  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const cred = await signInWithPopup(firebaseAuth, googleAuthProvider);
      const user = cred.user;
      const idToken = await user.getIdToken();

      const res = await apiClient.loginGoogle({
        idToken,
        email: user.email || '',
        name: user.displayName || user.email?.split('@')[0] || 'تاجر متجري',
        phone: user.phoneNumber || undefined,
      });

      if (res.ok && res.data) {
        setSession({
          token: res.data.sessionToken,
          storeId: res.data.storeId,
          user: res.data.user,
        });
        showToast('تم تسجيل الدخول بحساب Google بنجاح', 'Signed in with Google successfully');
        if (res.data.storeId) {
          setActiveSection('home');
        } else {
          setCurrentStep(2);
          setAuthMode('onboarding');
        }
      } else {
        // Fallback using verified Firebase ID token (backend AuthGuard now natively accepts it)
        setSession({
          token: idToken,
          storeId: undefined,
          user: {
            id: user.uid,
            email: user.email || '',
            fullName: user.displayName || 'تاجر متجري',
            name: user.displayName || 'تاجر متجري',
          },
        });
        showToast('تم تسجيل الدخول عبر Google', 'Logged in via Google');
        setCurrentStep(2);
        setAuthMode('onboarding');
      }
    } catch (err: any) {
      if (err.code === 'auth/popup-blocked') {
        showToast(
          'تم حظر النافذة المنبثقة من قبل المتصفح، يرجى السماح بالنوافذ المنبثقة',
          'Popup blocked by browser. Please allow popups to sign in with Google',
        );
      } else if (err.code === 'auth/unauthorized-domain') {
        showToast(
          'هذا النطاق غير مصرح به في إعدادات Firebase Auth',
          'Domain not authorized in Firebase Auth settings',
        );
      } else if (err.code !== 'auth/popup-closed-by-user') {
        showToast(
          err.message || 'فشل تسجيل الدخول بحساب Google',
          err.message || 'Google sign-in failed',
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Create Account
  const handleCreateAccount = async () => {
    if (!fullName.trim() || !email.trim() || !password.trim()) {
      showToast('يرجى ملء كافة بيانات الحساب', 'Please fill all account fields');
      return;
    }
    setLoading(true);
    try {
      const normalizedMobile = isValidEgyptianPhone(phone) ? (normalizeEgyptianPhone(phone) ?? undefined) : undefined;
      if (phone.trim() && !whatsappPhone.trim()) {
        setWhatsappPhone(phone.trim());
      }

      // 1. Create user in Firebase Auth
      let firebaseUser = null;
      try {
        const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
        firebaseUser = cred.user;
      } catch (fbErr: any) {
        if (fbErr.code === 'auth/email-already-in-use') {
          try {
            const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
            firebaseUser = cred.user;
          } catch {
            // Existing Firebase account
          }
        } else {
          console.warn('Firebase registration notice:', fbErr.message);
        }
      }

      // 2. Create account on Matjary backend
      const res = await apiClient.signupEmail({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        phone: normalizedMobile,
      });

      if (res.ok && res.data) {
        setSession({
          token: res.data.sessionToken,
          storeId: undefined,
          user: {
            ...res.data.user,
            name: fullName.trim(),
            fullName: fullName.trim(),
          },
        });
        showToast('تم إنشاء الحساب بنجاح', 'Account created successfully');
        setCurrentStep(2);
      } else if (firebaseUser) {
        // If backend creation hit duplicate email, log in via Firebase token
        const idToken = await firebaseUser.getIdToken();
        const googleRes = await apiClient.loginGoogle({
          idToken,
          email: email.trim(),
          name: fullName.trim(),
          phone: normalizedMobile,
        });
        if (googleRes.ok && googleRes.data) {
          setSession({
            token: googleRes.data.sessionToken,
            storeId: googleRes.data.storeId,
            user: googleRes.data.user,
          });
          showToast('تم إنشاء الحساب بنجاح', 'Account created successfully');
          setCurrentStep(2);
          return;
        }
      } else {
        showToast(
          res.error || 'فشل إنشاء الحساب، يرجى المحاولة مرة أخرى',
          res.error || 'Failed to create account, please try again',
        );
      }
    } catch (err: any) {
      showToast(err.message || 'حدث خطأ أثناء إنشاء الحساب', err.message || 'Error creating account');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Check Subdomain
  const handleVerifySubdomain = async () => {
    if (!subdomainValidation.valid) {
      showToast(subdomainValidation.message, subdomainValidation.message);
      return;
    }
    setLoading(true);
    try {
      const cleanSub = (subdomain || '').trim().toLowerCase();
      const res = await apiClient.checkSubdomainAvailability(cleanSub);
      if (res.ok && res.data && !res.data.available) {
        setIsSubdomainAvailable(false);
        showToast('هذا الرابط مستخدم بالفعل، اختر اسماً آخر', 'Subdomain is already taken, pick another');
        return;
      }
      setSubdomain(cleanSub);
      setIsSubdomainAvailable(true);
      setCurrentStep(4);
    } finally {
      setLoading(false);
    }
  };

  // Step 5: Verify WhatsApp Phone
  const handleValidateWhatsApp = () => {
    if (!isValidEgyptianPhone(whatsappPhone)) {
      showToast(
        'يرجى إدخال رقم واتساب مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015',
        'Enter a valid Egyptian WhatsApp phone (010, 011, 012, 015)',
      );
      return;
    }
    setCurrentStep(6);
  };

  // Step 6: Save First Product & Proceed to Step 7
  const handleSaveFirstProduct = async () => {
    if (!prodTitleAr.trim() && !prodTitleEn.trim()) {
      showToast('يرجى إدخال اسم المنتج على الأقل', 'Please enter a product title');
      return;
    }
    setCurrentStep(7);
  };

  // Step 7: Final Launch
  const handlePublishStore = async () => {
    setLoading(true);
    try {
      const e164Wa = normalizeEgyptianPhone(whatsappPhone) || normalizeEgyptianPhone(phone) || '+201012345678';
      const finalNameAr = (storeNameAr || storeNameEn || 'متجر جديد').trim();
      const finalNameEn = (storeNameEn || storeNameAr || 'New Store').trim();
      const cleanSubdomain = (subdomain || '').trim().toLowerCase();

      const themeByCategory: Record<string, string> = {
        fashion: 'theme-rawnaq',
        grocery: 'theme-baqala',
        electronics: 'theme-tekno',
        handmade: 'theme-sanaa',
        beauty: 'theme-nawaem',
        other: 'theme-rawnaq',
      };
      const chosenThemeId = themeByCategory[category] || 'theme-rawnaq';

      // 1. Provision the store on the backend first so storeId exists and binds to the session
      const wizardRes = await apiClient.completeWizard({
        name: finalNameAr,
        storeNameAr: finalNameAr,
        storeNameEn: finalNameEn,
        subdomain: cleanSubdomain,
        category,
        primaryLanguage: locale,
        whatsappNumber: e164Wa,
        whatsappPhone: e164Wa,
        logoUrl: logoUrl.trim() || undefined,
        primaryColor,
        activeThemeId: chosenThemeId,
        codEnabled: true,
      });

      const resolvedStoreId = wizardRes.data?.storeId || wizardRes.data?.store?.id;
      if (wizardRes.ok && resolvedStoreId) {
        apiClient.setStoreId(resolvedStoreId);
        const cur = apiClient.getSession();
        setSession({
          token: cur?.token || '',
          storeId: resolvedStoreId,
          user: cur?.user,
        });
      }

      // 2. Reset local demo products & orders so only this merchant's data appears
      setProducts([]);
      setOrders([]);

      // 3. Update Store branding and settings in Context and API
      await updateStoreSettingsInApi({
        storeNameAr: finalNameAr,
        storeNameEn: finalNameEn,
        subdomain: cleanSubdomain,
        category,
        activeThemeId: chosenThemeId,
        whatsappClickToChatPhone: e164Wa,
        branding: {
          ...storeSettings.branding,
          logoUrl: logoUrl.trim(),
          primaryColor,
        },
      });

      // 4. Create the merchant's first product from Step 6 now that the store is provisioned
      if (prodTitleAr.trim() || prodTitleEn.trim()) {
        const priceNum = Math.round(parseFloat(prodPriceEgp) * 100) || 25000;
        const stockNum = parseInt(prodStock, 10) || 10;
        const pTitleAr = (prodTitleAr || prodTitleEn).trim();
        const pTitleEn = (prodTitleEn || prodTitleAr).trim();
        await createProductInApi({
          titleAr: pTitleAr,
          titleEn: pTitleEn,
          slug: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          pricePiasters: priceNum,
          stockQty: stockNum,
          images: prodImageUrl.trim() ? [{ url: prodImageUrl.trim(), altText: pTitleAr }] : [],
          sku: `SKU-${Date.now().toString().slice(-4)}`,
          status: 'active',
        });
      }

      // 5. Launch the store live
      await apiClient.launchStore();
      await syncWithApi();

      setPublishComplete(true);
      showToast('🎉 مبروك! تم إطلاق متجرك الإلكتروني بنجاح', '🎉 Congratulations! Your store is now live');
    } finally {
      setLoading(false);
    }
  };

  // Dynamically resolve live storefront link based on environment (Vercel vs Localhost vs Custom Domain)
  const storefrontUrl = resolveLiveStorefrontUrl(subdomain);

  const stepLabels = [
    { num: 1, ar: 'إنشاء الحساب', en: 'Account' },
    { num: 2, ar: 'اسم المتجر', en: 'Business' },
    { num: 3, ar: 'رابط المتجر', en: 'Store URL' },
    { num: 4, ar: 'الشعار والألوان', en: 'Branding' },
    { num: 5, ar: 'رقم الواتساب', en: 'WhatsApp' },
    { num: 6, ar: 'أول منتج', en: 'First Product' },
    { num: 7, ar: 'إطلاق المتجر', en: 'Publish' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4 px-2 sm:px-4">
      {/* Top Toggle: Onboarding Wizard vs Merchant Login */}
      <div className="flex justify-between items-center bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2">
          <Store className="text-emerald-600" size={24} />
          <div>
            <h2 className="font-black text-sm sm:text-base text-slate-900">
              {authMode === 'onboarding'
                ? tr('تهيئة متجرك الإلكتروني الجديد', 'New Merchant Onboarding')
                : tr('تسجيل الدخول للوحة التحكم', 'Merchant Login')}
            </h2>
            <p className="text-xs text-slate-500">
              {authMode === 'onboarding'
                ? tr('٧ خطوات بسيطة لإطلاق متجرك واستقبال أول طلب', '7 easy steps to launch and sell')
                : tr('سجل الدخول لإدارة المنتجات والطلبات', 'Sign in to manage store')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAuthMode((m) => (m === 'onboarding' ? 'login' : 'onboarding'))}
          className="px-3.5 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
        >
          {authMode === 'onboarding' ? tr('لديك حساب بالفعل؟ سجل دخولك', 'Already have account? Log In') : tr('إنشاء متجر جديد', 'Create Store')}
        </button>
      </div>

      {/* LOGIN MODE */}
      {authMode === 'login' ? (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 max-w-md mx-auto space-y-5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <KeyRound size={24} />
            </div>
            <h3 className="text-xl font-black text-slate-900">{tr('تسجيل الدخول للوحة التحكم', 'Merchant Login')}</h3>
            <p className="text-xs text-slate-500">{tr('أدخل بيانات حسابك للمتابعة أو سجّل دخولك التجريبي فوراً', 'Enter credentials or use 1-click demo login')}</p>
          </div>

          {/* 1-Click Demo Login Button */}
          <button
            type="button"
            onClick={handleQuickDemoLogin}
            disabled={loading}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition cursor-pointer active:scale-98 disabled:opacity-50"
          >
            <Sparkles size={18} className="text-amber-300" />
            <span>{tr('تسجيل الدخول التجريبي بنقرة واحدة (متجر الأناقة)', '1-Click Demo Login (Anaka Store)')}</span>
          </button>

          {/* Google Sign-In with Firebase */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-sm flex items-center justify-center gap-2.5 shadow-xs hover:shadow-sm transition cursor-pointer active:scale-98 disabled:opacity-50"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>{tr('تسجيل الدخول السريع باستخدام Google', 'Sign in with Google')}</span>
          </button>

          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 space-y-1.5">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <UserCheck size={14} className="text-emerald-600" />
              <span>{tr('بيانات الحساب التجريبي المسبقة:', 'Pre-seeded Demo Credentials:')}</span>
            </div>
            <div className="font-mono flex justify-between">
              <span>{tr('البريد:', 'Email:')}</span>
              <span className="font-bold text-slate-900">merchant@matjary.com</span>
            </div>
            <div className="font-mono flex justify-between">
              <span>{tr('كلمة المرور:', 'Password:')}</span>
              <span className="font-bold text-slate-900">demo123456</span>
            </div>
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink mx-3 text-slate-400 text-xs font-bold">{tr('أو باستخدام بياناتك', 'or sign in with credentials')}</span>
            <div className="flex-grow border-t border-slate-200"></div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('البريد الإلكتروني أو رقم الموبايل', 'Email or Mobile Number')}
              </label>
              <div className="relative">
                <Mail className="absolute top-3 left-3 rtl:left-auto rtl:right-3 text-slate-400" size={18} />
                <input
                  type="text"
                  required
                  placeholder="merchant@matjary.com"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  className="w-full py-2.5 px-10 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('كلمة المرور', 'Password')}
              </label>
              <div className="relative">
                <Lock className="absolute top-3 left-3 rtl:left-auto rtl:right-3 text-slate-400" size={18} />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full py-2.5 px-10 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm transition shadow-md disabled:opacity-50"
            >
              {loading ? tr('جارٍ تسجيل الدخول...', 'Signing in...') : tr('تسجيل الدخول', 'Sign In')}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={handleGuestExplore}
              className="text-slate-500 hover:text-slate-800 font-bold underline cursor-pointer"
            >
              {tr('تصفح كزائر (بدون تسجيل)', 'Explore as Guest')}
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('onboarding')}
              className="text-emerald-600 hover:underline font-bold cursor-pointer"
            >
              {tr('إنشاء حساب متجر جديد', 'Create new store')}
            </button>
          </div>
        </div>
      ) : (
        /* 7-STEP ONBOARDING WIZARD */
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6">
          {/* Stepper Progress Bar */}
          <div className="overflow-x-auto pb-2">
            <div className="flex items-center justify-between min-w-[580px] gap-1">
              {stepLabels.map((s, idx) => {
                const isPassed = currentStep > s.num || publishComplete;
                const isCurrent = currentStep === s.num && !publishComplete;
                return (
                  <div key={s.num} className="flex-1 flex flex-col items-center relative text-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition ${
                        isCurrent
                          ? 'bg-emerald-600 text-white ring-4 ring-emerald-100 shadow-sm'
                          : isPassed
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {isPassed ? <CheckCircle2 size={16} /> : s.num}
                    </div>
                    <span
                      className={`text-[11px] font-bold mt-1.5 ${
                        isCurrent ? 'text-emerald-700' : isPassed ? 'text-slate-800' : 'text-slate-400'
                      }`}
                    >
                      {locale === 'ar' ? s.ar : s.en}
                    </span>
                    {idx < stepLabels.length - 1 && (
                      <div
                        className={`hidden sm:block absolute top-4 left-1/2 w-full h-[2px] -z-10 ${
                          currentStep > s.num ? 'bg-emerald-400' : 'bg-slate-200'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* STEP 1: Create Account */}
          {currentStep === 1 && (
            <div className="space-y-4 max-w-xl mx-auto py-2">
              <div className="text-center space-y-1">
                <UserCheck className="mx-auto text-emerald-600" size={32} />
                <h3 className="text-lg font-black text-slate-900">
                  {tr('الخطوة ١: إنشاء حساب التاجر', 'Step 1: Create Your Merchant Account')}
                </h3>
                <p className="text-xs text-slate-500">
                  {tr('سجل حسابك لإنشاء متجرك الإلكتروني تلقائياً', 'Register your account to auto-provision your store')}
                </p>
              </div>

              {/* Quick Google Sign-Up via Firebase */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-xs hover:shadow-sm transition cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>{tr('التسجيل الفوري باستخدام Google', 'Instant Sign Up with Google')}</span>
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink mx-3 text-slate-400 text-xs font-bold">{tr('أو بالبيانات اليدوية', 'or with credentials')}</span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{tr('الاسم الكامل *', 'Full Name *')}</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    placeholder="أحمد محمود"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{tr('رقم الموبايل *', 'Mobile Number *')}</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                    placeholder="01012345678"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{tr('البريد الإلكتروني *', 'Email Address *')}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  placeholder="merchant@example.com"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{tr('كلمة المرور *', 'Password *')}</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleCreateAccount}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition"
                >
                  <span>{loading ? tr('جارٍ إنشاء الحساب...', 'Creating Account...') : tr('متابعة لاسم المتجر', 'Continue to Business Name')}</span>
                  <ArrowRight size={16} className="rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Enter Business Name */}
          {currentStep === 2 && (
            <div className="space-y-4 max-w-xl mx-auto py-2">
              <div className="text-center space-y-1">
                <Store className="mx-auto text-emerald-600" size={32} />
                <h3 className="text-lg font-black text-slate-900">
                  {tr('الخطوة ٢: ما هو اسم نشاطك التجاري؟', 'Step 2: What is your Business Name?')}
                </h3>
                <p className="text-xs text-slate-500">
                  {tr('الاسم الذي سيظهر لعملائك في رأس صفحة المتجر', 'The name your customers will see on storefront')}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{tr('اسم المتجر (بالعربية) *', 'Store Name (Arabic) *')}</label>
                <input
                  type="text"
                  value={storeNameAr}
                  onChange={(e) => setStoreNameAr(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  placeholder="مثال: متجر النخبة"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{tr('اسم المتجر (بالإنجليزية)', 'Store Name (English)')}</label>
                <input
                  type="text"
                  value={storeNameEn}
                  onChange={(e) => setStoreNameEn(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  placeholder="e.g. Elite Store"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">{tr('مجال أو نشاط المتجر', 'Store Category')}</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'fashion', label: 'أزياء وملابس' },
                      { id: 'beauty', label: 'تجميل وعناية' },
                      { id: 'electronics', label: 'إلكترونيات' },
                      { id: 'grocery', label: 'أغذية وسوبرماركت' },
                      { id: 'handmade', label: 'مشغولات وهدايا' },
                      { id: 'other', label: 'نشاط تجاري عام' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition ${
                        category === cat.id
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="px-4 py-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-600"
                >
                  {tr('السابق', 'Back')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!storeNameAr.trim() && !storeNameEn.trim()) {
                      showToast('يرجى إدخال اسم المتجر', 'Please enter your store name');
                      return;
                    }
                    if (!(subdomain || '').trim() && (storeNameEn || '').trim()) {
                      const suggested = (storeNameEn || '')
                        .trim()
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-+|-+$/g, '');
                      if (suggested.length >= 3) {
                        setSubdomain(suggested.slice(0, 40));
                      }
                    }
                    setCurrentStep(3);
                  }}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center gap-2"
                >
                  <span>{tr('متابعة لاختيار رابط المتجر', 'Continue to Store URL')}</span>
                  <ArrowRight size={16} className="rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Choose Store URL */}
          {currentStep === 3 && (
            <div className="space-y-4 max-w-xl mx-auto py-2">
              <div className="text-center space-y-1">
                <Globe className="mx-auto text-emerald-600" size={32} />
                <h3 className="text-lg font-black text-slate-900">
                  {tr('الخطوة ٣: اختر رابط متجرك المجاني', 'Step 3: Choose Your Store URL')}
                </h3>
                <p className="text-xs text-slate-500">
                  {tr('رابط دائم ومجاني لمتجرك مع شهادة أمان SSL تلقائية', 'Free permanent URL with instant SSL')}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('الرابط الفرعي (Subdomain)', 'Store Subdomain')}
                </label>
                <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden" dir="ltr">
                  <span className="bg-slate-100 text-slate-500 px-3 py-2.5 text-xs font-mono">https://</span>
                  <input
                    type="text"
                    value={subdomain}
                    onChange={(e) => {
                      setSubdomain(e.target.value);
                      setIsSubdomainAvailable(null);
                    }}
                    className="flex-1 px-3 py-2.5 text-sm font-mono focus:outline-none"
                    placeholder="my-store"
                  />
                  <span className="bg-slate-100 text-slate-600 px-3 py-2.5 text-xs font-mono font-bold">.matjary.com</span>
                </div>

                <div
                  className={`mt-2 p-2.5 rounded-xl border flex items-center gap-2 text-xs font-bold ${
                    subdomainValidation.valid && isSubdomainAvailable !== false
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {subdomainValidation.valid && isSubdomainAvailable !== false ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <AlertCircle size={16} />
                  )}
                  <span>
                    {isSubdomainAvailable === false
                      ? tr('الرابط محجوز مسبقاً، يرجى اختيار اسم آخر', 'Subdomain is already taken, please choose another')
                      : subdomainValidation.message}
                  </span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="px-4 py-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-600"
                >
                  {tr('السابق', 'Back')}
                </button>
                <button
                  type="button"
                  disabled={!subdomainValidation.valid || loading}
                  onClick={handleVerifySubdomain}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <span>{loading ? tr('جارٍ التحقق...', 'Checking...') : tr('تأكيد الرابط ومتابعة للوجو', 'Confirm & Continue')}</span>
                  <ArrowRight size={16} className="rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Upload Logo & Brand Colors */}
          {currentStep === 4 && (
            <div className="space-y-4 max-w-xl mx-auto py-2">
              <div className="text-center space-y-1">
                <ImageIcon className="mx-auto text-emerald-600" size={32} />
                <h3 className="text-lg font-black text-slate-900">
                  {tr('الخطوة ٤: شعار المتجر واللون الرئيسي', 'Step 4: Upload Logo & Brand Color')}
                </h3>
                <p className="text-xs text-slate-500">
                  {tr('صمم هوية بصرية تناسب ذوق عملائك', 'Set your store visual identity')}
                </p>
              </div>

              <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="w-20 h-20 rounded-2xl border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
                  {logoUrl ? (
                    <img src={logoUrl} alt="Store Logo" className="w-full h-full object-contain p-1" />
                  ) : (
                    <Store className="text-slate-300" size={32} />
                  )}
                </div>
                <div className="flex-1 space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">{tr('رابط صورة الشعار (Logo URL)', 'Logo Image URL')}</label>
                  <input
                    type="text"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">{tr('اللون الرئيسي للمتجر (الأزرار والروابط)', 'Primary Brand Color')}</label>
                <div className="flex items-center gap-3">
                  {[
                    { color: '#059669', name: 'زمردي مصري' },
                    { color: '#2563eb', name: 'أزرق ملكي' },
                    { color: '#d97706', name: 'ذهبي دافئ' },
                    { color: '#7c3aed', name: 'بنفسجي راقٍ' },
                    { color: '#0f172a', name: 'أسود فاخر' },
                  ].map((c) => (
                    <button
                      key={c.color}
                      type="button"
                      onClick={() => setPrimaryColor(c.color)}
                      style={{ backgroundColor: c.color }}
                      className={`w-9 h-9 rounded-full transition-transform ${
                        primaryColor === c.color ? 'scale-125 ring-4 ring-slate-300 shadow-md' : 'opacity-85 hover:opacity-100'
                      }`}
                      title={c.name}
                    />
                  ))}
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-9 h-9 rounded-xl border border-slate-300 p-0.5 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="px-4 py-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-600"
                >
                  {tr('السابق', 'Back')}
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentStep(5)}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center gap-2"
                >
                  <span>{tr('متابعة لإضافة رقم الواتساب', 'Continue to WhatsApp')}</span>
                  <ArrowRight size={16} className="rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: Add WhatsApp Number */}
          {currentStep === 5 && (
            <div className="space-y-4 max-w-xl mx-auto py-2">
              <div className="text-center space-y-1">
                <MessageCircle className="mx-auto text-emerald-600" size={32} />
                <h3 className="text-lg font-black text-slate-900">
                  {tr('الخطوة ٥: رقم الواتساب للتواصل والطلبات', 'Step 5: WhatsApp Number for Orders')}
                </h3>
                <p className="text-xs text-slate-500">
                  {tr('الرقم الذي سيراسلك عليه عملاؤك لتأكيد واستقبال الطلبات', 'The number customers use to chat & confirm orders')}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('رقم موبايل مصري (010, 011, 012, 015) *', 'Egyptian Mobile Phone (010, 011, 012, 015) *')}
                </label>
                <div className="relative">
                  <Phone className="absolute top-3 left-3 rtl:left-auto rtl:right-3 text-slate-400" size={18} />
                  <input
                    type="tel"
                    value={whatsappPhone}
                    onChange={(e) => setWhatsappPhone(e.target.value)}
                    className="w-full py-2.5 px-10 rounded-xl border border-slate-300 text-sm font-mono"
                    placeholder="01012345678"
                  />
                </div>

                {isValidEgyptianPhone(whatsappPhone) && (
                  <p className="text-xs text-emerald-700 font-bold mt-1.5 flex items-center gap-1">
                    <CheckCircle2 size={14} />
                    <span>{tr('رقم صحيح: ', 'Valid format: ')} {normalizeEgyptianPhone(whatsappPhone)}</span>
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <p className="font-bold mb-1">💡 {tr('ميزة الطلب بنقرة واحدة عبر واتساب:', 'WhatsApp 1-Click Buying:')}</p>
                <p>
                  {tr(
                    'سيتم تفعيل زر واتساب العائم في متجرك لتسهيل الشراء المباشر للعملاء الذين يفضلون المحادثة.',
                    'A floating WhatsApp button will be enabled on your store for instant buyer interaction.',
                  )}
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(4)}
                  className="px-4 py-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-600"
                >
                  {tr('السابق', 'Back')}
                </button>
                <button
                  type="button"
                  onClick={handleValidateWhatsApp}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center gap-2"
                >
                  <span>{tr('متابعة لإضافة أول منتج', 'Continue to First Product')}</span>
                  <ArrowRight size={16} className="rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 6: Add First Product */}
          {currentStep === 6 && (
            <div className="space-y-4 max-w-xl mx-auto py-2">
              <div className="text-center space-y-1">
                <PackagePlus className="mx-auto text-emerald-600" size={32} />
                <h3 className="text-lg font-black text-slate-900">
                  {tr('الخطوة ٦: أضف أول منتج إلى متجرك', 'Step 6: Add Your First Product')}
                </h3>
                <p className="text-xs text-slate-500">
                  {tr('سيظهر هذا المنتج فوراً لعملائك بمجرد إطلاق المتجر', 'This product will immediately appear on your storefront')}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{tr('اسم المنتج (بالعربية) *', 'Product Title (Arabic) *')}</label>
                <input
                  type="text"
                  value={prodTitleAr}
                  onChange={(e) => setProdTitleAr(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  placeholder="مثال: فستان سهرة حرير"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{tr('اسم المنتج (بالإنجليزية)', 'Product Title (English)')}</label>
                <input
                  type="text"
                  value={prodTitleEn}
                  onChange={(e) => setProdTitleEn(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  placeholder="e.g. Silk Evening Dress"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{tr('السعر بالجنيه (ج.م) *', 'Price in EGP *')}</label>
                  <input
                    type="number"
                    value={prodPriceEgp}
                    onChange={(e) => setProdPriceEgp(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold"
                    placeholder="350"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{tr('الكمية المتوفرة في المخزون *', 'Stock Quantity *')}</label>
                  <input
                    type="number"
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                    placeholder="25"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{tr('رابط صورة المنتج', 'Product Image URL')}</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={prodImageUrl}
                    onChange={(e) => setProdImageUrl(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                    placeholder="https://..."
                  />
                  {prodImageUrl && (
                    <img src={prodImageUrl} alt="Product Preview" className="w-10 h-10 rounded-xl object-cover border" />
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(5)}
                  className="px-4 py-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-600"
                >
                  {tr('السابق', 'Back')}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSaveFirstProduct}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center gap-2"
                >
                  <span>{loading ? tr('جارٍ الحفظ...', 'Saving...') : tr('حفظ ومتابعة لمراجعة الإطلاق', 'Save & Review Launch')}</span>
                  <ArrowRight size={16} className="rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 7: Publish Store (Celebratory Screen) */}
          {currentStep === 7 && (
            <div className="space-y-6 max-w-xl mx-auto py-2 text-center">
              {!publishComplete ? (
                <div className="space-y-5">
                  <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                    <Rocket size={32} />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-xl font-black text-slate-900">
                      {tr('الخطوة ٧: مراجعة وإطلاق المتجر رسمياً!', 'Step 7: Ready to Launch Your Store!')}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {tr('اضغط على الزر أدناه لبدء استقبال الطلبات ومزامنة الواجهة', 'Click below to publish live')}
                    </p>
                  </div>

                  {/* Summary Card */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-start text-xs space-y-2">
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-slate-500">{tr('اسم المتجر:', 'Store Name:')}</span>
                      <span className="font-extrabold text-slate-800">{storeNameAr} ({storeNameEn})</span>
                    </div>
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-slate-500">{tr('رابط المتجر:', 'Store URL:')}</span>
                      <span className="font-mono font-bold text-emerald-700">{subdomain}.matjary.com</span>
                    </div>
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-slate-500">{tr('رقم الواتساب:', 'WhatsApp Phone:')}</span>
                      <span className="font-mono font-bold text-slate-800">{whatsappPhone}</span>
                    </div>
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-slate-500">{tr('المنتج الأول:', 'First Product:')}</span>
                      <span className="font-bold text-slate-800">{prodTitleAr} — {prodPriceEgp} ج.م</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-slate-500">{tr('الباقة:', 'Subscription:')}</span>
                      <span className="font-extrabold text-emerald-800 uppercase">{tr('فترة تجريبية مجانية (١٤ يوماً)', 'Free Trial (14 Days)')}</span>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(6)}
                      className="px-4 py-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-600"
                    >
                      {tr('تعديل البيانات', 'Edit')}
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handlePublishStore}
                      className="flex-1 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition active:scale-98"
                    >
                      <Sparkles size={18} />
                      <span>{loading ? tr('جارٍ نشر المتجر...', 'Publishing...') : tr('إطلاق المتجر رسمياً الآن! 🚀', 'Launch Store Live Now! 🚀')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Celebration Complete View */
                <div className="space-y-5 animate-in zoom-in-95 duration-300">
                  <div className="w-20 h-20 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/30">
                    <Sparkles size={36} />
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-2xl font-black text-slate-900">
                      {tr('🎉 مبروك! متجرك الإلكتروني أصبح متاحاً الآن', '🎉 Congratulations! Your Store is Live')}
                    </h3>
                    <p className="text-xs text-slate-600 max-w-md mx-auto">
                      {tr(
                        `تم إنشاء المتجر وربط المنتجات والواتساب بنجاح. يمكنك الآن مشاركة الرابط مع عملائك وبدء استقبال الطلبات.`,
                        `Your store, products, and WhatsApp are synced and ready for customers.`,
                      )}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-start">
                    <div>
                      <span className="text-[11px] text-emerald-800 font-bold block">{tr('رابط واجهة متجرك المباشر:', 'Live Storefront Link:')}</span>
                      <a
                        href={storefrontUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs sm:text-sm font-mono font-extrabold text-emerald-900 underline flex items-center gap-1"
                      >
                        <span>{storefrontUrl}</span>
                        <ExternalLink size={14} />
                      </a>
                    </div>
                    <a
                      href={storefrontUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 transition"
                    >
                      {tr('فتح المتجر', 'View Store')}
                    </a>
                  </div>

                  <div className="pt-3">
                    <button
                      type="button"
                      onClick={() => setActiveSection('home')}
                      className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm transition shadow-md"
                    >
                      {tr('الدخول إلى لوحة التحكم الرئيسية (Dashboard)', 'Go to Merchant Dashboard')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
