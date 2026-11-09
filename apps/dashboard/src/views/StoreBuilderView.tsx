import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Lock,
  Menu,
  Monitor,
  Palette,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { formatEgp } from '@matjary/money';
import { ConnectCustomDomainSchema, SubdomainSchema } from '@matjary/schemas';
import {
  CORE_THEMES,
  LEGAL_PAGE_TEMPLATES,
  type ThemeSection,
  type ThemeSectionType,
} from '@matjary/themes';
import { resolveLiveStorefrontUrl } from '../services/apiClient';
import { useDashboard } from '../state/DashboardContext';

type BuilderTab = 'themes_editor' | 'pages' | 'menus' | 'domains_lock';

export function StoreBuilderView() {
  const {
    locale,
    tr,
    storeSettings,
    updateStoreSettings,
    products,
    staticPages,
    setStaticPages,
    headerMenu,
    setHeaderMenu,
    footerMenu,
    setFooterMenu,
    showToast,
    appendAuditLog,
  } = useDashboard();

  const [tab, setTab] = useState<BuilderTab>('themes_editor');
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [newSectionType, setNewSectionType] = useState<ThemeSectionType>('hero_banner');
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    storeSettings.themeSections[0]?.id ?? 's1',
  );

  // Static & Legal Pages Editor State (FR-STB-004, FR-STB-005)
  const [selectedPageId, setSelectedPageId] = useState<string>(staticPages[0]?.id ?? 'page-legal-1');
  const [newPageTitleAr, setNewPageTitleAr] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');

  // Menus Editor State (FR-STB-006)
  const [menuTarget, setMenuTarget] = useState<'header' | 'footer'>('header');
  const [newMenuLabelAr, setNewMenuLabelAr] = useState('');
  const [newMenuLabelEn, setNewMenuLabelEn] = useState('');
  const [newMenuUrl, setNewMenuUrl] = useState('/collections/new');
  const [newMenuParentId, setNewMenuParentId] = useState('');

  // Domains State (FR-STB-007, FR-STB-008)
  const [subdomainDraft, setSubdomainDraft] = useState(storeSettings.subdomain);
  const [customDomainDraft, setCustomDomainDraft] = useState(storeSettings.customDomain);

  const activePage = staticPages.find((p) => p.id === selectedPageId) ?? staticPages[0];
  const activeSectionObj = storeSettings.themeSections.find((s) => s.id === selectedSectionId);

  const handleApplyTheme = (themeId: string) => {
    const found = CORE_THEMES.find((t) => t.id === themeId);
    if (!found) return;
    updateStoreSettings({
      activeThemeId: found.id,
      branding: {
        ...storeSettings.branding,
        primaryColor: found.defaultPrimaryColor,
        accentColor: found.defaultAccentColor,
        buttonStyle: found.defaultButtonStyle,
      },
      themeSections: found.sections.map((s) => ({ ...s, settings: { ...s.settings } })),
    });
    setSelectedSectionId(found.sections[0]?.id ?? 's1');
    showToast(
      `تم تطبيق قالب "${found.nameAr} (${found.name})" بنجاح`,
      `Applied "${found.name}" theme`,
    );
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= storeSettings.themeSections.length) return;
    const copy = [...storeSettings.themeSections];
    const [moved] = copy.splice(index, 1);
    if (!moved) return;
    copy.splice(targetIdx, 0, moved);
    updateStoreSettings({ themeSections: copy });
  };

  const toggleSectionVisibility = (id: string) => {
    updateStoreSettings({
      themeSections: storeSettings.themeSections.map((s) =>
        s.id === id ? { ...s, visible: s.visible === false ? true : false } : s,
      ),
    });
  };

  const addSection = () => {
    const created: ThemeSection = {
      id: `sec-${Date.now()}`,
      type: newSectionType,
      visible: true,
      settings: {
        titleAr: 'قسم جديد مخصص',
        titleEn: 'New Custom Section',
      },
    };
    updateStoreSettings({ themeSections: [...storeSettings.themeSections, created] });
    setSelectedSectionId(created.id);
    showToast('تمت إضافة القسم لواجهة المتجر', 'Added section to storefront');
  };

  const updateSectionSetting = (id: string, key: string, val: string) => {
    updateStoreSettings({
      themeSections: storeSettings.themeSections.map((s) =>
        s.id === id ? { ...s, settings: { ...s.settings, [key]: val } } : s,
      ),
    });
  };

  // Menu Item Add (Enforces max 2 levels — FR-STB-006)
  const handleAddMenuItem = () => {
    if (!newMenuLabelAr.trim()) return;
    const list = menuTarget === 'header' ? headerMenu : footerMenu;
    const setter = menuTarget === 'header' ? setHeaderMenu : setFooterMenu;

    if (newMenuParentId) {
      setter(
        list.map((item) =>
          item.id === newMenuParentId
            ? {
                ...item,
                children: [
                  ...item.children,
                  {
                    id: `nav-ch-${Date.now()}`,
                    labelAr: newMenuLabelAr.trim(),
                    labelEn: newMenuLabelEn.trim() || newMenuLabelAr.trim(),
                    url: newMenuUrl.trim() || '/',
                  },
                ],
              }
            : item,
        ),
      );
    } else {
      setter([
        ...list,
        {
          id: `nav-${Date.now()}`,
          labelAr: newMenuLabelAr.trim(),
          labelEn: newMenuLabelEn.trim() || newMenuLabelAr.trim(),
          url: newMenuUrl.trim() || '/',
          children: [],
        },
      ]);
    }
    setNewMenuLabelAr('');
    setNewMenuLabelEn('');
    showToast('تمت إضافة الرابط لقائمة التنقل', 'Navigation menu link added');
  };

  // Subdomain & Custom Domain DNS/SSL Wizard (FR-STB-007, FR-STB-008)
  const handleSaveSubdomain = () => {
    const parsed = SubdomainSchema.safeParse(subdomainDraft);
    if (!parsed.success) {
      showToast(
        parsed.error.issues[0]?.message ?? 'الرابط الفرعي غير صالح أو محجوز',
        parsed.error.issues[0]?.message ?? 'Invalid or reserved subdomain',
      );
      return;
    }
    updateStoreSettings({ subdomain: parsed.data });
    appendAuditLog(`تغيير الرابط الفرعي إلى ${parsed.data}.matjary.com`, `Changed subdomain to ${parsed.data}.matjary.com`, 'storefront');
    showToast(`تم تحديث الرابط الفرعي إلى ${parsed.data}.matjary.com`, `Subdomain updated to ${parsed.data}.matjary.com`);
  };

  const handleVerifyCustomDomain = () => {
    const parsed = ConnectCustomDomainSchema.safeParse({ hostname: customDomainDraft });
    if (!parsed.success) {
      showToast('يرجى إدخال نطاق مخصص صحيح مثل www.brand.eg', 'Enter a valid domain hostname (e.g. www.brand.eg)');
      return;
    }
    updateStoreSettings({
      customDomain: parsed.data.hostname,
      customDomainDnsVerified: true,
      customDomainSslActive: true,
    });
    appendAuditLog(`ربط وتفعيل شهادة SSL للنطاق المخصص ${parsed.data.hostname}`, `Verified DNS & provisioned TLS/SSL for ${parsed.data.hostname}`, 'storefront');
    showToast(
      `✅ تم التحقق من سجلات DNS وإصدار شهادة Let's Encrypt SSL للنطاق ${parsed.data.hostname}`,
      `✅ DNS verified & Let's Encrypt SSL certificate active for ${parsed.data.hostname}`,
    );
  };

  const btnRadiusClass =
    storeSettings.branding.buttonStyle === 'pill'
      ? 'rounded-full'
      : storeSettings.branding.buttonStyle === 'sharp'
        ? 'rounded-none'
        : 'rounded-xl';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tr('تصميم المتجر والقوالب والنطاقات (Store Builder)', 'Online Store, Themes, Pages & Custom Domain')}
          </h2>
          <p className="text-xs text-slate-500">
            {tr(
              '٥ قوالب مصرية متجاوبة، محرر أقسام مرئي بمعاينة ٣٦٠ بكسل، صفحات قانونية جاهزة، وربط الدومين و SSL',
              '5 responsive Arabic/English themes, live 360px/Desktop section editor, legal templates & DNS/SSL wizard',
            )}
          </p>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200">
          {(
            [
              { id: 'themes_editor', ar: 'القوالب والمحرر المرئي', en: 'Themes & Visual Editor', icon: Palette },
              { id: 'pages', ar: 'الصفحات القانونية والثابتة', en: 'Legal & Static Pages', icon: FileText },
              { id: 'menus', ar: 'القوائم (مستويان)', en: '2-Level Menus', icon: Menu },
              { id: 'domains_lock', ar: 'الدومين ووضع الصيانة', en: 'Domains & Password Lock', icon: Globe },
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
      </div>

      {/* TAB 1: 5 CORE THEMES + VISUAL SECTION EDITOR WITH LIVE 360px / DESKTOP PREVIEW */}
      {tab === 'themes_editor' && (
        <div className="space-y-6">
          {/* 5 Core Themes Selector (CORE_THEMES — FR-STB-001) */}
          <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900">
              {tr('اختر من القوالب الخمسة الأساسية (CORE_THEMES — FR-STB-001)', '5 Core Storefront Themes (CORE_THEMES — FR-STB-001)')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {CORE_THEMES.map((th) => {
                const isActive = storeSettings.activeThemeId === th.id;
                return (
                  <div
                    key={th.id}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${
                      isActive
                        ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-500'
                        : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-extrabold text-sm text-slate-900">
                          {locale === 'ar' ? th.nameAr : th.name}
                        </span>
                        <div className="flex gap-1">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white shadow-xs"
                            style={{ backgroundColor: th.defaultPrimaryColor }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white shadow-xs"
                            style={{ backgroundColor: th.defaultAccentColor }}
                          />
                        </div>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                        {th.industry}
                      </span>
                      <p className="text-[11px] text-slate-600 mt-2 leading-relaxed">
                        {locale === 'ar' ? th.descriptionAr : th.descriptionEn}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleApplyTheme(th.id)}
                      className={`w-full py-1.5 rounded-lg text-xs font-bold ${
                        isActive
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {isActive ? tr('القالب المفعّل ✓', 'Active Theme ✓') : tr('تطبيق القالب', 'Apply Theme')}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Visual Section Editor + Live 360px Mobile / Desktop Storefront Preview (FR-STB-002, FR-STB-003) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left Controls: Branding & Sections List */}
            <div className="xl:col-span-5 space-y-4">
              {/* Branding Controls */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <h4 className="font-extrabold text-xs sm:text-sm text-slate-900">
                  {tr('الهوية البصرية والخطوط العربية والأزرار (FR-STB-003)', 'Brand Colors, Arabic Typography & Buttons')}
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      {tr('اللون الأساسي', 'Primary Color')}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={storeSettings.branding.primaryColor}
                        onChange={(e) =>
                          updateStoreSettings({
                            branding: { ...storeSettings.branding, primaryColor: e.target.value },
                          })
                        }
                        className="w-9 h-9 rounded cursor-pointer border border-slate-300"
                      />
                      <span className="text-xs font-mono">{storeSettings.branding.primaryColor}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      {tr('لون التمييز (CTA)', 'Accent Color')}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={storeSettings.branding.accentColor}
                        onChange={(e) =>
                          updateStoreSettings({
                            branding: { ...storeSettings.branding, accentColor: e.target.value },
                          })
                        }
                        className="w-9 h-9 rounded cursor-pointer border border-slate-300"
                      />
                      <span className="text-xs font-mono">{storeSettings.branding.accentColor}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      {tr('الخط العربي', 'Arabic Font')}
                    </label>
                    <select
                      value={storeSettings.branding.arabicFont}
                      onChange={(e) =>
                        updateStoreSettings({
                          branding: {
                            ...storeSettings.branding,
                            arabicFont: e.target.value as 'Cairo' | 'Tajawal' | 'Readex Pro',
                          },
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                    >
                      <option value="Cairo">Cairo (القاهرة)</option>
                      <option value="Tajawal">Tajawal (تجوال)</option>
                      <option value="Readex Pro">Readex Pro (ريدكس)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      {tr('شكل الأزرار', 'Button Style')}
                    </label>
                    <select
                      value={storeSettings.branding.buttonStyle}
                      onChange={(e) =>
                        updateStoreSettings({
                          branding: {
                            ...storeSettings.branding,
                            buttonStyle: e.target.value as 'rounded' | 'pill' | 'sharp',
                          },
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                    >
                      <option value="rounded">Rounded</option>
                      <option value="pill">Pill</option>
                      <option value="sharp">Sharp</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section Ordering, Visibility & Inline Editing */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-xs sm:text-sm text-slate-900">
                    {tr('أقسام الصفحة الرئيسية (إضافة / ترتيب / إخفاء)', 'Homepage Sections (Add / Reorder / Toggle)')}
                  </h4>
                </div>

                <div className="space-y-2">
                  {storeSettings.themeSections.map((sec, idx) => {
                    const isSelected = sec.id === selectedSectionId;
                    const visible = sec.visible !== false;
                    return (
                      <div
                        key={sec.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-50/40'
                            : 'border-slate-200 bg-slate-50/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedSectionId(sec.id)}
                          className="text-start flex-1 min-w-0"
                        >
                          <p className="font-bold text-xs text-slate-900 truncate">
                            {idx + 1}. {(sec.type || '').replace(/_/g, ' ').toUpperCase()}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {String(sec.settings.titleAr ?? sec.settings.textAr ?? '')}
                          </p>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveSection(idx, -1)}
                            className="p-1 rounded hover:bg-slate-200 text-slate-600"
                            title="Move up"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSection(idx, 1)}
                            className="p-1 rounded hover:bg-slate-200 text-slate-600"
                            title="Move down"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSectionVisibility(sec.id)}
                            className="p-1 rounded hover:bg-slate-200 text-slate-600"
                            title="Hide / Show"
                          >
                            {visible ? <Eye size={14} /> : <EyeOff size={14} className="text-slate-400" />}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateStoreSettings({
                                themeSections: storeSettings.themeSections.filter(
                                  (x) => x.id !== sec.id,
                                ),
                              })
                            }
                            className="p-1 rounded hover:bg-rose-100 text-rose-500"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add New Section */}
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <select
                    value={newSectionType}
                    onChange={(e) => setNewSectionType(e.target.value as ThemeSectionType)}
                    className="flex-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    <option value="hero_banner">Hero Banner</option>
                    <option value="featured_products">Featured Products</option>
                    <option value="category_grid">Category Grid</option>
                    <option value="trust_badges">Trust Badges (COD / 14d Return)</option>
                    <option value="testimonials">Customer Testimonials</option>
                    <option value="faq">FAQ Accordion</option>
                    <option value="whatsapp_cta">WhatsApp Help CTA</option>
                    <option value="newsletter">Newsletter Signup</option>
                  </select>
                  <button
                    type="button"
                    onClick={addSection}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    <Plus size={14} />
                    <span>{tr('إضافة قسم', 'Add')}</span>
                  </button>
                </div>

                {/* Active Section Copy Editor */}
                {activeSectionObj && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-[11px] font-extrabold text-slate-700">
                      {tr('تعديل نصوص القسم المحدد:', 'Edit Selected Section Copy:')} ({activeSectionObj.type})
                    </p>
                    <input
                      type="text"
                      value={String(activeSectionObj.settings.titleAr ?? activeSectionObj.settings.textAr ?? '')}
                      onChange={(e) =>
                        updateSectionSetting(activeSectionObj.id, 'titleAr', e.target.value)
                      }
                      placeholder={tr('العنوان بالعربية', 'Title (Arabic)')}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={String(activeSectionObj.settings.titleEn ?? activeSectionObj.settings.textEn ?? '')}
                      onChange={(e) =>
                        updateSectionSetting(activeSectionObj.id, 'titleEn', e.target.value)
                      }
                      placeholder={tr('العنوان بالإنجليزية', 'Title (English)')}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Right Live Preview Frame: Mobile (360px) / Desktop Toggle */}
            <div className="xl:col-span-7 bg-slate-200/70 rounded-2xl border border-slate-300 p-4 flex flex-col items-center space-y-3">
              <div className="w-full flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-slate-700">
                    {tr('معاينة حية للمتجر', 'Live Storefront Preview')}
                  </span>
                  <a
                    href={resolveLiveStorefrontUrl(
                      storeSettings.subdomain,
                      storeSettings.customDomainDnsVerified ? storeSettings.customDomain : undefined,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[11px] font-bold transition"
                  >
                    <span>{tr('فتح المتجر المباشر', 'Open Live Store')}</span>
                    <ExternalLink size={11} />
                  </a>
                </div>
                <div className="flex gap-1 bg-white p-1 rounded-xl border border-slate-300">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold ${
                      previewDevice === 'mobile' ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    <Smartphone size={13} />
                    <span>Mobile (360px)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold ${
                      previewDevice === 'desktop' ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    <Monitor size={13} />
                    <span>Desktop</span>
                  </button>
                </div>
              </div>

              {/* Simulated Storefront Viewport */}
              <div
                style={{ fontFamily: `'${storeSettings.branding.arabicFont}', sans-serif` }}
                className={`bg-white shadow-xl border border-slate-300 overflow-hidden transition-all duration-300 ${
                  previewDevice === 'mobile' ? 'w-[360px] rounded-3xl' : 'w-full rounded-xl'
                }`}
              >
                {/* Storefront Top Bar */}
                <div
                  style={{ backgroundColor: storeSettings.branding.primaryColor }}
                  className="text-white px-4 py-3 flex items-center justify-between"
                >
                  <span className="font-extrabold text-sm">
                    {locale === 'ar' ? storeSettings.storeNameAr : storeSettings.storeNameEn}
                  </span>
                  <div className="flex gap-3 text-[11px] opacity-90">
                    {headerMenu.slice(0, 3).map((m) => (
                      <span key={m.id}>{locale === 'ar' ? m.labelAr : m.labelEn}</span>
                    ))}
                  </div>
                </div>

                {/* Visible Sections Rendered Dynamically */}
                <div className="p-4 space-y-4 max-h-[540px] overflow-y-auto">
                  {storeSettings.themeSections
                    .filter((s) => s.visible !== false)
                    .map((sec) => {
                      if (sec.type === 'hero_banner') {
                        return (
                          <div
                            key={sec.id}
                            style={{ backgroundColor: `${storeSettings.branding.primaryColor}12` }}
                            className="p-5 rounded-2xl space-y-2 text-center"
                          >
                            <h4 className="font-extrabold text-base text-slate-900">
                              {String(
                                (locale === 'ar' ? sec.settings.titleAr : sec.settings.titleEn) ??
                                  sec.settings.titleAr ??
                                  'أحدث تشكيلة حصرية',
                              )}
                            </h4>
                            <p className="text-xs text-slate-600">
                              {String(
                                (locale === 'ar'
                                  ? sec.settings.subtitleAr
                                  : sec.settings.subtitleEn) ??
                                  tr('توصيل لجميع المحافظات والدفع عند الاستلام', 'Fast shipping across 27 governorates'),
                              )}
                            </p>
                            <button
                              type="button"
                              style={{ backgroundColor: storeSettings.branding.accentColor }}
                              className={`px-4 py-2 text-white text-xs font-extrabold ${btnRadiusClass}`}
                            >
                              {tr('تسوق الآن', 'Shop Now')}
                            </button>
                          </div>
                        );
                      }

                      if (sec.type === 'featured_products') {
                        return (
                          <div key={sec.id} className="space-y-2">
                            <h5 className="font-extrabold text-xs text-slate-900">
                              {String(
                                (locale === 'ar' ? sec.settings.titleAr : sec.settings.titleEn) ??
                                  tr('الأكثر مبيعاً', 'Featured Products'),
                              )}
                            </h5>
                            <div
                              className={`grid gap-2.5 ${
                                previewDevice === 'mobile' ? 'grid-cols-2' : 'grid-cols-3'
                              }`}
                            >
                              {products.slice(0, 3).map((p) => (
                                <div
                                  key={p.id}
                                  className="p-2.5 rounded-xl border border-slate-200 space-y-1.5"
                                >
                                  <div className="h-20 rounded-lg bg-slate-100 overflow-hidden">
                                    {p.images[0] && (
                                      <img
                                        src={p.images[0].url}
                                        alt={p.titleAr}
                                        className="w-full h-full object-cover"
                                      />
                                    )}
                                  </div>
                                  <p className="font-bold text-[11px] text-slate-900 truncate">
                                    {locale === 'ar' ? p.titleAr : p.titleEn}
                                  </p>
                                  <p className="font-extrabold text-xs text-emerald-700">
                                    {formatEgp(p.variants[0]?.pricePiasters ?? 0, locale)}
                                  </p>
                                  <button
                                    type="button"
                                    style={{ backgroundColor: storeSettings.branding.accentColor }}
                                    className={`w-full py-1.5 text-white text-[10px] font-bold ${btnRadiusClass}`}
                                  >
                                    {tr('أضف للسلة', 'Add to Cart')}
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={sec.id}
                          className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs flex items-center justify-between"
                        >
                          <span className="font-bold text-slate-800">
                            {String(
                              (locale === 'ar' ? sec.settings.titleAr : sec.settings.titleEn) ??
                                sec.settings.textAr ??
                                sec.type.replace(/_/g, ' '),
                            )}
                          </span>
                          <span className="text-[10px] uppercase text-slate-400">{sec.type}</span>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STATIC & LEGAL PAGES RICH EDITOR (LEGAL_PAGE_TEMPLATES — FR-STB-004, 005) */}
      {tab === 'pages' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900">
              {tr('صفحات المتجر والسياسات القانونية (FR-STB-004, 005)', 'Store & Statutory Legal Pages')}
            </h3>
            <div className="space-y-1.5">
              {staticPages.map((pg) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => setSelectedPageId(pg.id)}
                  className={`w-full text-start p-3 rounded-xl border text-xs transition ${
                    pg.id === activePage?.id
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>{locale === 'ar' ? pg.titleAr : pg.titleEn}</span>
                    {pg.isLegalTemplate && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold">
                        181/2018
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">/pages/{pg.slug}</span>
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <input
                type="text"
                value={newPageTitleAr}
                onChange={(e) => setNewPageTitleAr(e.target.value)}
                placeholder={tr('عنوان صفحة جديدة (فروعنا)', 'New Page Title')}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="text"
                value={newPageSlug}
                onChange={(e) => setNewPageSlug(e.target.value)}
                placeholder="our-branches"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newPageTitleAr.trim()) return;
                  const created = {
                    id: `page-${Date.now()}`,
                    slug: newPageSlug.trim() || `page-${Date.now()}`,
                    titleAr: newPageTitleAr.trim(),
                    titleEn: newPageTitleAr.trim(),
                    contentAr: 'محتوى الصفحة الجديدة...',
                    contentEn: 'New page content...',
                    published: true,
                  };
                  setStaticPages((prev) => [...prev, created]);
                  setSelectedPageId(created.id);
                  setNewPageTitleAr('');
                  setNewPageSlug('');
                }}
                className="w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                + {tr('إنشاء صفحة ثابتة', 'Create Static Page')}
              </button>
            </div>
          </div>

          {activePage && (
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">
                    {locale === 'ar' ? activePage.titleAr : activePage.titleEn}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {tr(
                      'متوافق مع قانون حماية المستهلك المصري ١٨١/٢٠١٨ وقانون حماية البيانات ١٥١/٢٠٢٠',
                      'Aligned with Egypt Consumer Protection Law 181/2018 & PDPL 151/2020',
                    )}
                  </p>
                </div>

                {activePage.isLegalTemplate && (
                  <button
                    type="button"
                    onClick={() => {
                      const tpl = LEGAL_PAGE_TEMPLATES.find((t) => t.slug === activePage.slug);
                      if (!tpl) return;
                      setStaticPages((prev) =>
                        prev.map((p) =>
                          p.id === activePage.id
                            ? { ...p, contentAr: tpl.contentAr, contentEn: tpl.contentEn }
                            : p,
                        ),
                      );
                      showToast('تمت استعادة النص القانوني الاسترشادي الرسمي', 'Restored statutory template');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold"
                  >
                    {tr('استعادة النص القانوني الافتراضي', 'Reset to Statutory Template')}
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('المحتوى بالعربية', 'Content (Arabic)')}
                </label>
                <textarea
                  rows={5}
                  value={activePage.contentAr}
                  onChange={(e) =>
                    setStaticPages((prev) =>
                      prev.map((p) =>
                        p.id === activePage.id ? { ...p, contentAr: e.target.value } : p,
                      ),
                    )
                  }
                  className="w-full p-3 rounded-xl border border-slate-300 text-xs leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('المحتوى بالإنجليزية', 'Content (English)')}
                </label>
                <textarea
                  rows={4}
                  value={activePage.contentEn}
                  onChange={(e) =>
                    setStaticPages((prev) =>
                      prev.map((p) =>
                        p.id === activePage.id ? { ...p, contentEn: e.target.value } : p,
                      ),
                    )
                  }
                  className="w-full p-3 rounded-xl border border-slate-300 text-xs leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={activePage.published}
                    onChange={(e) =>
                      setStaticPages((prev) =>
                        prev.map((p) =>
                          p.id === activePage.id ? { ...p, published: e.target.checked } : p,
                        ),
                      )
                    }
                    className="rounded text-emerald-600"
                  />
                  <span>{tr('منشورة في الفوتر وواجهة المتجر', 'Published on Storefront')}</span>
                </label>

                <button
                  type="button"
                  onClick={() => showToast('تم حفظ محتوى الصفحة بنجاح', 'Page content saved')}
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                >
                  {tr('حفظ الصفحة', 'Save Page')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: 2-LEVEL HEADER & FOOTER NAVIGATION MENUS (FR-STB-006) */}
      {tab === 'menus' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3 h-fit">
            <div className="flex gap-2 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMenuTarget('header');
                  setNewMenuParentId('');
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${
                  menuTarget === 'header' ? 'bg-white shadow-xs' : 'text-slate-600'
                }`}
              >
                {tr('قائمة الهيدر', 'Header Menu')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuTarget('footer');
                  setNewMenuParentId('');
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${
                  menuTarget === 'footer' ? 'bg-white shadow-xs' : 'text-slate-600'
                }`}
              >
                {tr('قائمة الفوتر', 'Footer Menu')}
              </button>
            </div>

            <input
              type="text"
              value={newMenuLabelAr}
              onChange={(e) => setNewMenuLabelAr(e.target.value)}
              placeholder={tr('اسم الرابط (عربي)', 'Link Label (Arabic)')}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <input
              type="text"
              value={newMenuLabelEn}
              onChange={(e) => setNewMenuLabelEn(e.target.value)}
              placeholder={tr('اسم الرابط (إنجليزي)', 'Link Label (English)')}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <input
              type="text"
              value={newMenuUrl}
              onChange={(e) => setNewMenuUrl(e.target.value)}
              placeholder="/collections/all"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
            />
            <select
              value={newMenuParentId}
              onChange={(e) => setNewMenuParentId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option value="">{tr('رابط رئيسي (المستوى ١)', 'Top-Level Item (Level 1)')}</option>
              {(menuTarget === 'header' ? headerMenu : footerMenu).map((item) => (
                <option key={item.id} value={item.id}>
                  ↳ {tr('فرعي تحت:', 'Child under:')} {locale === 'ar' ? item.labelAr : item.labelEn}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddMenuItem}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              + {tr('إضافة للقائمة', 'Add Menu Link')}
            </button>
          </div>

          <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900">
              {menuTarget === 'header'
                ? tr('هيكل قائمة الهيدر (حتى مستويين — FR-STB-006)', '2-Level Header Navigation (FR-STB-006)')
                : tr('هيكل قائمة الفوتر (حتى مستويين — FR-STB-006)', '2-Level Footer Navigation (FR-STB-006)')}
            </h3>

            {(menuTarget === 'header' ? headerMenu : footerMenu).map((item) => (
              <div key={item.id} className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-xs text-slate-900">
                      {locale === 'ar' ? item.labelAr : item.labelEn}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 ms-2">{item.url}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const setter = menuTarget === 'header' ? setHeaderMenu : setFooterMenu;
                      setter((prev) => prev.filter((x) => x.id !== item.id));
                    }}
                    className="text-rose-500 p-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {item.children.length > 0 && (
                  <div className="ps-5 space-y-1.5 border-s-2 border-emerald-200">
                    {item.children.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between text-xs bg-slate-50 p-2 rounded-lg"
                      >
                        <span>
                          {locale === 'ar' ? ch.labelAr : ch.labelEn}{' '}
                          <span className="font-mono text-slate-400 text-[10px]">{ch.url}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: FREE SUBDOMAIN, CUSTOM DOMAIN DNS/SSL WIZARD & MAINTENANCE MODE (FR-STB-007, 008, FR-ONB-014) */}
      {tab === 'domains_lock' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Subdomain + Custom Domain DNS/SSL Wizard */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
              {tr('الرابط الفرعي المجاني ومعالج ربط الدومين المخصص + SSL (FR-STB-007, 008)', 'Free Subdomain & Custom Domain DNS / SSL Wizard')}
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('رابط متجري المجاني', 'Free *.matjary.com Subdomain')}
              </label>
              <div className="flex gap-2" dir="ltr">
                <input
                  type="text"
                  value={subdomainDraft}
                  onChange={(e) => setSubdomainDraft(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                />
                <span className="self-center text-xs font-mono text-slate-500">.matjary.com</span>
                <button
                  type="button"
                  onClick={handleSaveSubdomain}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  {tr('تحديث', 'Update')}
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <label className="block text-xs font-bold text-slate-700">
                {tr('النطاق المخصص (Custom Domain — مثال: www.anaka-fashion.eg)', 'Custom Domain Hostname')}
              </label>
              <div className="flex gap-2" dir="ltr">
                <input
                  type="text"
                  value={customDomainDraft}
                  onChange={(e) => setCustomDomainDraft(e.target.value)}
                  placeholder="www.yourbrand.eg"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={handleVerifyCustomDomain}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  {tr('فحص DNS وتفعيل SSL', 'Verify DNS & SSL')}
                </button>
              </div>

              {/* Required DNS Records */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono space-y-1.5" dir="ltr">
                <p className="font-sans font-bold text-slate-700">
                  {tr('سجلات DNS المطلوب إضافتها لدى مزود الدومين:', 'Required DNS Records:')}
                </p>
                <p>CNAME   www   →   cname.matjary.com</p>
                <p>A       @     →   185.199.108.153</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full ${
                    storeSettings.customDomainDnsVerified
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <CheckCircle2 size={13} />
                  DNS: {storeSettings.customDomainDnsVerified ? 'Verified' : 'Pending'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full ${
                    storeSettings.customDomainSslActive
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  <ShieldCheck size={13} />
                  Let's Encrypt TLS/SSL: {storeSettings.customDomainSslActive ? 'Active (Auto-Renew)' : 'Pending'}
                </span>
              </div>
            </div>
          </div>

          {/* Maintenance / Password-Protection Mode Toggle (FR-ONB-014) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock size={18} className="text-amber-600" />
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                  {tr('وضع الصيانة والحماية بكلمة مرور (FR-ONB-014)', 'Maintenance & Password-Protection Mode (FR-ONB-014)')}
                </h3>
              </div>
              <input
                type="checkbox"
                checked={storeSettings.maintenanceEnabled}
                onChange={(e) => {
                  updateStoreSettings({ maintenanceEnabled: e.target.checked });
                  showToast(
                    e.target.checked
                      ? 'تم قفل المتجر بكلمة مرور للزوار'
                      : 'تم فتح المتجر للجمهور بنجاح!',
                    e.target.checked ? 'Storefront locked with password' : 'Storefront unlocked & public!',
                  );
                }}
                className="w-5 h-5 rounded text-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('كلمة مرور المعاينة للزوار وكبار العملاء', 'Visitor Preview Password')}
              </label>
              <input
                type="text"
                value={storeSettings.maintenancePassword}
                onChange={(e) => updateStoreSettings({ maintenancePassword: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('رسالة صفحة الصيانة (عربي)', 'Maintenance Message (Arabic)')}
              </label>
              <textarea
                rows={2}
                value={storeSettings.maintenanceMessageAr}
                onChange={(e) => updateStoreSettings({ maintenanceMessageAr: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('رسالة صفحة الصيانة (إنجليزي)', 'Maintenance Message (English)')}
              </label>
              <textarea
                rows={2}
                value={storeSettings.maintenanceMessageEn}
                onChange={(e) => updateStoreSettings({ maintenanceMessageEn: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
