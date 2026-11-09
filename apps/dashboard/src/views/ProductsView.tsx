import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FolderTree,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { t } from '@matjary/i18n';
import { egpToPiasters, formatEgp, piastersToEgp } from '@matjary/money';
import { fuzzyArabicMatch } from '@matjary/eg-geo';
import { useDashboard } from '../state/DashboardContext';
import type {
  DashboardCategory,
  DashboardProduct,
  ProductOptionDef,
  ProductVariant,
} from '../state/types';
import { downloadCsvFile } from '../utils/csv';

const DRAFT_STORAGE_KEY = 'matjary_product_editor_draft_v1';

export function ProductsView() {
  const {
    locale,
    tr,
    products,
    setProducts,
    categories,
    setCategories,
    storeSettings,
    showToast,
    appendAuditLog,
    createProductInApi,
    updateProductInApi,
    deleteProductInApi,
    currentPlanLimits,
    triggerPlanUpgrade,
  } = useDashboard();

  const [subTab, setSubTab] = useState<'products' | 'categories'>('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft' | 'archived'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkPctInput, setBulkPctInput] = useState('10');
  const [bulkTagInput, setBulkTagInput] = useState('عرض خاص');

  // Product Editor Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('cat-1');
  const [tagsStr, setTagsStr] = useState('');
  const [prodStatus, setProdStatus] = useState<'active' | 'draft' | 'archived'>('active');
  const [images, setImages] = useState<Array<{ url: string; altText: string }>>([]);
  const [optionDefs, setOptionDefs] = useState<Array<{ name: string; valuesCsv: string }>>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  // 3-Level Category Manager State (FR-CAT-005)
  const [catNameAr, setCatNameAr] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catParentId, setCatParentId] = useState('');

  // CSV Import/Export Modal State (FR-CAT-009)
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState(
    'title_ar,title_en,sku,price_egp,stock_qty,status\nشال قطن مصري يدوي,Handwoven Cotton Shawl,SHW-EG-01,320,15,active\nحزام جلد طبيعي كلاسيك,Classic Leather Belt,BLT-LTH-02,240,22,active\n,Missing Arabic Title Row,BAD-SKU-99,-50,10,active',
  );
  const [csvProgress, setCsvProgress] = useState(0);
  const [csvReport, setCsvReport] = useState<{
    importedCount: number;
    errors: Array<{ row: number; reason: string }>;
  } | null>(null);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!searchQuery.trim()) return true;
      return (
        fuzzyArabicMatch(p.titleAr, searchQuery) ||
        fuzzyArabicMatch(p.titleEn, searchQuery) ||
        p.variants.some((v) => (v?.sku || '').toLowerCase().includes((searchQuery || '').trim().toLowerCase()))
      );
    });
  }, [products, searchQuery, statusFilter]);

  // Live Draft Autosave while Product Editor is open (UI-008)
  useEffect(() => {
    if (!editorOpen) return;
    const timer = window.setTimeout(() => {
      try {
        const draftPayload = {
          editingId,
          titleAr,
          titleEn,
          descriptionAr,
          descriptionEn,
          slug,
          categoryId,
          tagsStr,
          prodStatus,
          images,
          optionDefs,
          variants,
          seoTitle,
          seoDescription,
          savedAt: new Date().toLocaleTimeString(locale === 'ar' ? 'ar-EG' : 'en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        };
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftPayload));
        setDraftSavedAt(draftPayload.savedAt);
      } catch {
        // Ignore storage quota issues
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [
    categoryId,
    descriptionAr,
    descriptionEn,
    editingId,
    editorOpen,
    images,
    locale,
    optionDefs,
    prodStatus,
    seoDescription,
    seoTitle,
    slug,
    tagsStr,
    titleAr,
    titleEn,
    variants,
  ]);

  const openNewProductEditor = () => {
    if (products.length >= currentPlanLimits.maxProducts) {
      triggerPlanUpgrade(
        locale === 'ar'
          ? `لقد بلغت الحد الأقصى للمنتجات (${currentPlanLimits.maxProducts}) في باقتك الحالية (${storeSettings.currentPlanCode.toUpperCase()}). يرجى الترقية لإضافة منتجات جديدة.`
          : `Product limit (${currentPlanLimits.maxProducts}) reached on ${storeSettings.currentPlanCode.toUpperCase()} plan. Upgrade to add more.`,
      );
      return;
    }
    setEditingId(null);
    setTitleAr('');
    setTitleEn('');
    setDescriptionAr('');
    setDescriptionEn('');
    setSlug('');
    setCategoryId(categories[0]?.id ?? 'cat-1');
    setTagsStr('قطن مصري, جديد');
    setProdStatus('active');
    setImages([
      {
        url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=400&q=80',
        altText: 'صورة المنتج',
      },
    ]);
    setOptionDefs([{ name: 'Size', valuesCsv: 'M, L' }]);
    setVariants([
      {
        id: `var-new-${Date.now()}-1`,
        sku: 'NEW-SKU-M',
        options: { Size: 'M' },
        pricePiasters: 39000,
        compareAtPricePiasters: 45000,
        costPricePiasters: 21000,
        weightGrams: 400,
        stockQty: 12,
        lowStockThreshold: 4,
        trackInventory: true,
        allowBackorder: false,
      },
      {
        id: `var-new-${Date.now()}-2`,
        sku: 'NEW-SKU-L',
        options: { Size: 'L' },
        pricePiasters: 39000,
        compareAtPricePiasters: 45000,
        costPricePiasters: 21000,
        weightGrams: 400,
        stockQty: 10,
        lowStockThreshold: 4,
        trackInventory: true,
        allowBackorder: false,
      },
    ]);
    setSeoTitle('');
    setSeoDescription('');
    setDraftSavedAt(null);
    setEditorOpen(true);
  };

  const restoreSavedDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) {
        showToast('لا توجد مسودة محفوظة مسبقاً', 'No saved draft found');
        return;
      }
      const d = JSON.parse(raw);
      setEditingId(d.editingId ?? null);
      setTitleAr(d.titleAr ?? '');
      setTitleEn(d.titleEn ?? '');
      setDescriptionAr(d.descriptionAr ?? '');
      setDescriptionEn(d.descriptionEn ?? '');
      setSlug(d.slug ?? '');
      setCategoryId(d.categoryId ?? 'cat-1');
      setTagsStr(d.tagsStr ?? '');
      setProdStatus(d.prodStatus ?? 'draft');
      setImages(d.images ?? []);
      setOptionDefs(d.optionDefs ?? []);
      setVariants(d.variants ?? []);
      setSeoTitle(d.seoTitle ?? '');
      setSeoDescription(d.seoDescription ?? '');
      setEditorOpen(true);
      showToast('تم استرجاع المسودة المحفوظة تلقائياً', 'Restored autosaved draft');
    } catch {
      showToast('تعذر قراءة المسودة', 'Failed to read draft');
    }
  };

  const openEditProduct = (prod: DashboardProduct) => {
    setEditingId(prod.id);
    setTitleAr(prod.titleAr);
    setTitleEn(prod.titleEn);
    setDescriptionAr(prod.descriptionAr);
    setDescriptionEn(prod.descriptionEn);
    setSlug(prod.slug);
    setCategoryId(prod.categoryId);
    setTagsStr(prod.tags.join(', '));
    setProdStatus(prod.status);
    setImages(prod.images.map((img) => ({ ...img })));
    setOptionDefs(
      prod.optionDefinitions.map((od) => ({ name: od.name, valuesCsv: od.values.join(', ') })),
    );
    setVariants(prod.variants.map((v) => ({ ...v, options: { ...v.options } })));
    setSeoTitle(prod.seoTitle);
    setSeoDescription(prod.seoDescription);
    setDraftSavedAt(null);
    setEditorOpen(true);
  };

  // Auto-generate Cartesian Variants Matrix from up to 3 Option Types (FR-CAT-002)
  const regenerateVariantsMatrix = () => {
    const cleanDefs: ProductOptionDef[] = optionDefs
      .slice(0, 3)
      .map((od) => ({
        name: od.name.trim(),
        values: od.valuesCsv
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      }))
      .filter((od) => od.name && od.values.length > 0);

    if (cleanDefs.length === 0) {
      setVariants([
        {
          id: `var-${Date.now()}`,
          sku: 'DEFAULT-01',
          options: {},
          pricePiasters: 35000,
          weightGrams: 400,
          stockQty: 10,
          lowStockThreshold: 4,
          trackInventory: true,
          allowBackorder: false,
        },
      ]);
      return;
    }

    let combos: Array<Record<string, string>> = [{}];
    for (const def of cleanDefs) {
      const next: Array<Record<string, string>> = [];
      for (const prefix of combos) {
        for (const val of def.values) {
          next.push({ ...prefix, [def.name]: val });
        }
      }
      combos = next;
    }

    const basePrice = variants[0]?.pricePiasters ?? 45000;
    const baseCost = variants[0]?.costPricePiasters ?? 24000;
    const generated: ProductVariant[] = combos.map((opts, idx) => ({
      id: `var-gen-${Date.now()}-${idx}`,
      sku: `SKU-${idx + 101}`,
      options: opts,
      pricePiasters: basePrice,
      costPricePiasters: baseCost,
      weightGrams: 400,
      stockQty: 10,
      lowStockThreshold: 4,
      trackInventory: true,
      allowBackorder: false,
    }));
    setVariants(generated);
    showToast(
      `تم توليد مصفوفة (${generated.length}) متغيرات تلقائياً`,
      `Auto-generated ${generated.length} variant combinations`,
    );
  };

  // Camera / Gallery Image Upload Preview (HW-003)
  const handleImageFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) =>
            prev.length < 10
              ? [...prev, { url: reader.result as string, altText: titleAr || file.name }]
              : prev,
          );
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSaveProduct = () => {
    if (titleAr.trim().length < 2 || variants.length === 0) {
      showToast('يرجى إدخال اسم المنتج بالعربية ومتغير واحد على الأقل', 'Enter Arabic product title & at least 1 variant');
      return;
    }
    const computedSlug =
      slug.trim() ||
      ((titleEn || titleAr || '') as string)
        .toLowerCase()
        .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
        .replace(/^-|-$/g, '') ||
      `product-${Date.now()}`;

    const cleanOptionDefs: ProductOptionDef[] = optionDefs
      .slice(0, 3)
      .map((od) => ({
        name: od.name.trim(),
        values: od.valuesCsv
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean),
      }))
      .filter((od) => od.name && od.values.length > 0);

    const record: DashboardProduct = {
      id: editingId ?? `prod-${Date.now()}`,
      titleAr: titleAr.trim(),
      titleEn: titleEn.trim() || titleAr.trim(),
      descriptionAr: descriptionAr.trim(),
      descriptionEn: descriptionEn.trim(),
      slug: computedSlug,
      categoryId,
      tags: tagsStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      status: prodStatus,
      images,
      optionDefinitions: cleanOptionDefs,
      variants,
      seoTitle: seoTitle.trim() || titleAr.trim(),
      seoDescription: seoDescription.trim() || descriptionAr.trim().slice(0, 160),
      updatedAt: new Date().toISOString(),
    };

    if (editingId) {
      updateProductInApi(editingId, record);
    } else {
      createProductInApi(record);
    }
    setEditorOpen(false);
  };

  // Duplicate Product (FR-CAT-010)
  const handleDuplicateProduct = (prod: DashboardProduct) => {
    const copy: DashboardProduct = {
      ...prod,
      id: `prod-copy-${Date.now()}`,
      titleAr: `${prod.titleAr} (نسخة)`,
      titleEn: `${prod.titleEn} (Copy)`,
      slug: `${prod.slug}-copy-${Math.floor(Math.random() * 900 + 100)}`,
      status: 'draft',
      variants: prod.variants.map((v, i) => ({
        ...v,
        id: `var-copy-${Date.now()}-${i}`,
        sku: `${v.sku}-CPY`,
      })),
      updatedAt: new Date().toISOString(),
    };
    setProducts((prev) => [copy, ...prev]);
    showToast('تم نسخ المنتج كمسودة جاهزة للتعديل (FR-CAT-010)', 'Product duplicated as draft (FR-CAT-010)');
  };

  // Bulk Actions (FR-CAT-008)
  const runBulkAction = (action: 'activate' | 'deactivate' | 'delete' | 'price_pct' | 'add_tag') => {
    if (selectedIds.length === 0) return;
    if (action === 'delete') {
      selectedIds.forEach((id) => deleteProductInApi(id).catch(() => {}));
      setProducts((prev) => prev.filter((p) => !selectedIds.includes(p.id)));
      appendAuditLog(`حذف جماعي لعدد (${selectedIds.length}) منتجات`, `Bulk deleted ${selectedIds.length} products`, 'products');
    } else if (action === 'activate' || action === 'deactivate') {
      const nextSt = action === 'activate' ? 'active' : 'draft';
      setProducts((prev) =>
        prev.map((p) => (selectedIds.includes(p.id) ? { ...p, status: nextSt } : p)),
      );
    } else if (action === 'price_pct') {
      const pct = Number(bulkPctInput) || 0;
      setProducts((prev) =>
        prev.map((p) =>
          selectedIds.includes(p.id)
            ? {
                ...p,
                variants: p.variants.map((v) => ({
                  ...v,
                  pricePiasters: Math.max(100, Math.round(v.pricePiasters * (1 + pct / 100))),
                })),
              }
            : p,
        ),
      );
    } else if (action === 'add_tag' && bulkTagInput.trim()) {
      const tg = bulkTagInput.trim();
      setProducts((prev) =>
        prev.map((p) =>
          selectedIds.includes(p.id) && !p.tags.includes(tg)
            ? { ...p, tags: [...p.tags, tg] }
            : p,
        ),
      );
    }
    setSelectedIds([]);
    showToast('تم تنفيذ الإجراء الجماعي على المنتجات المحددة', 'Bulk product action applied');
  };

  // Add 3-Level Category (FR-CAT-005)
  const handleAddCategory = () => {
    if (catNameAr.trim().length < 2) {
      showToast('أدخل اسم القسم بالعربية', 'Enter Arabic category name');
      return;
    }
    const parent = categories.find((c) => c.id === catParentId);
    if (parent && parent.level >= 3) {
      showToast('الحد الأقصى للتصنيفات الفرعية هو ٣ مستويات فقط (FR-CAT-005)', 'Max category hierarchy depth is 3 levels');
      return;
    }
    const level = parent ? ((parent.level + 1) as 1 | 2 | 3) : 1;
    const newCat: DashboardCategory = {
      id: `cat-${Date.now()}`,
      nameAr: catNameAr.trim(),
      nameEn: catNameEn.trim() || catNameAr.trim(),
      slug: ((catNameEn || catNameAr || 'category') as string).toLowerCase().replace(/\s+/g, '-'),
      parentId: parent?.id,
      level,
    };
    setCategories((prev) => [...prev, newCat]);
    setCatNameAr('');
    setCatNameEn('');
    showToast(`تم إنشاء القسم في المستوى ${level}`, `Created Level-${level} category`);
  };

  // CSV Template Download, Export & Validated Import (FR-CAT-009)
  const handleDownloadCsvTemplate = () => {
    downloadCsvFile(
      'matjary-products-template.csv',
      ['title_ar', 'title_en', 'sku', 'price_egp', 'stock_qty', 'status'],
      [
        ['قميص كتان مصري', 'Egyptian Linen Shirt', 'LIN-SH-01', 520, 20, 'active'],
        ['بنطلون قطن كاجوال', 'Casual Cotton Chinos', 'CHN-CT-02', 640, 15, 'draft'],
      ],
    );
  };

  const handleExportCatalogCsv = () => {
    downloadCsvFile(
      `matjary-catalog-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Product ID', 'Title AR', 'Title EN', 'SKU', 'Variant', 'Price EGP', 'Stock Qty', 'Status'],
      products.flatMap((p) =>
        p.variants.map((v) => [
          p.id,
          p.titleAr,
          p.titleEn,
          v.sku,
          Object.values(v.options).join(' / '),
          piastersToEgp(v.pricePiasters).toFixed(2),
          v.stockQty,
          p.status,
        ]),
      ),
    );
    showToast('تم تصدير كتالوج المنتجات بصيغة CSV', 'Exported product catalog CSV');
  };

  const handleRunCsvImport = () => {
    setCsvProgress(35);
    window.setTimeout(() => {
      setCsvProgress(100);
      const lines = csvText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const errors: Array<{ row: number; reason: string }> = [];
      const importedProducts: DashboardProduct[] = [];

      lines.slice(1).forEach((line, idx) => {
        const rowNum = idx + 2;
        const cols = line.split(',').map((c) => c.trim());
        const [tAr, tEn, skuVal, priceStr, stockStr, stStr] = cols;
        const priceNum = Number(priceStr);
        const stockNum = Number(stockStr);

        if (!tAr || tAr.length < 2) {
          errors.push({
            row: rowNum,
            reason: tr('اسم المنتج بالعربية مفقود أو قصير جداً', 'Missing or invalid title_ar'),
          });
          return;
        }
        if (!skuVal) {
          errors.push({ row: rowNum, reason: tr('كود SKU مفقود', 'Missing SKU') });
          return;
        }
        if (Number.isNaN(priceNum) || priceNum <= 0) {
          errors.push({
            row: rowNum,
            reason: tr('السعر يجب أن يكون رقماً موجباً بالجنيه', 'Price must be positive EGP'),
          });
          return;
        }

        importedProducts.push({
          id: `prod-csv-${Date.now()}-${idx}`,
          titleAr: tAr,
          titleEn: tEn || tAr,
          descriptionAr: '',
          descriptionEn: '',
          slug: `${(skuVal || 'sku').toLowerCase()}-${Date.now()}`,
          categoryId: categories[0]?.id ?? 'cat-1',
          tags: ['CSV'],
          status: stStr === 'draft' ? 'draft' : 'active',
          images: [],
          optionDefinitions: [],
          variants: [
            {
              id: `var-csv-${Date.now()}-${idx}`,
              sku: skuVal,
              options: {},
              pricePiasters: egpToPiasters(priceNum),
              weightGrams: 400,
              stockQty: Number.isNaN(stockNum) ? 0 : Math.max(0, Math.round(stockNum)),
              lowStockThreshold: 5,
              trackInventory: true,
              allowBackorder: false,
            },
          ],
          seoTitle: tAr,
          seoDescription: tAr,
          updatedAt: new Date().toISOString(),
        });
      });

      if (importedProducts.length > 0) {
        setProducts((prev) => [...importedProducts, ...prev]);
      }
      setCsvReport({ importedCount: importedProducts.length, errors });
    }, 350);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            {tr('كتالوج المنتجات والتصنيفات', 'Products, Variants & 3-Level Categories')}
          </h2>
          <p className="text-xs text-slate-500">
            {tr(
              'حفظ تلقائي للمسودات، توليد مصفوفة المقاسات والألوان، رفع بالكاميرا، واستيراد CSV',
              'Live draft autosave, 3-option variants matrix, camera upload & CSV import/export',
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={restoreSavedDraft}
            className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
          >
            {tr('استرجاع المسودة التلقائية', 'Restore Draft')}
          </button>
          <button
            type="button"
            onClick={() => {
              setCsvReport(null);
              setCsvProgress(0);
              setCsvModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <Upload size={14} />
            <span>CSV {tr('استيراد / تصدير', 'Import / Export')}</span>
          </button>
          <button
            type="button"
            onClick={openNewProductEditor}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
          >
            <Plus size={16} />
            <span>{t(locale, 'catalog.addProduct')}</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex gap-2 bg-white p-1.5 rounded-xl border border-slate-200 w-fit">
        <button
          type="button"
          onClick={() => setSubTab('products')}
          className={`px-4 py-2 rounded-lg text-xs font-bold ${
            subTab === 'products' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {tr(`المنتجات (${products.length})`, `Products (${products.length})`)}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('categories')}
          className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
            subTab === 'categories' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FolderTree size={14} />
          <span>{tr('الأقسام (٣ مستويات — FR-CAT-005)', '3-Level Categories (FR-CAT-005)')}</span>
        </button>
      </div>

      {subTab === 'products' && (
        <>
          {/* Search & Status Filter */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute top-3 start-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr('ابحث باسم المنتج أو كود SKU...', 'Search product title or SKU...')}
                className="w-full ps-10 pe-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'draft' | 'archived')}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
            >
              <option value="all">{tr('كل الحالات', 'All Statuses')}</option>
              <option value="active">{t(locale, 'common.status.active')}</option>
              <option value="draft">{t(locale, 'common.status.draft')}</option>
              <option value="archived">{t(locale, 'common.status.archived')}</option>
            </select>
          </div>

          {/* Bulk Actions Bar (FR-CAT-008) */}
          {selectedIds.length > 0 && (
            <div className="bg-slate-900 text-white p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold">
                {tr(`محدد: ${selectedIds.length} منتج`, `${selectedIds.length} selected`)}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => runBulkAction('activate')}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-xs font-bold"
                >
                  {tr('تفعيل', 'Activate')}
                </button>
                <button
                  type="button"
                  onClick={() => runBulkAction('deactivate')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-700 text-xs font-bold"
                >
                  {tr('تحويل لمسودة', 'Deactivate')}
                </button>
                <div className="inline-flex items-center bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
                  <input
                    type="number"
                    value={bulkPctInput}
                    onChange={(e) => setBulkPctInput(e.target.value)}
                    className="w-14 px-2 py-1 bg-transparent text-xs text-center font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => runBulkAction('price_pct')}
                    className="px-2.5 py-1.5 bg-indigo-600 text-xs font-bold"
                  >
                    % {tr('تعديل السعر', 'Price %')}
                  </button>
                </div>
                <div className="inline-flex items-center bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
                  <input
                    type="text"
                    value={bulkTagInput}
                    onChange={(e) => setBulkTagInput(e.target.value)}
                    className="w-24 px-2 py-1 bg-transparent text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => runBulkAction('add_tag')}
                    className="px-2.5 py-1.5 bg-teal-600 text-xs font-bold"
                  >
                    + Tag
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => runBulkAction('delete')}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-xs font-bold inline-flex items-center gap-1"
                >
                  <Trash2 size={13} />
                  <span>{t(locale, 'common.delete')}</span>
                </button>
              </div>
            </div>
          )}

          {/* Products List */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-start">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="p-3.5 w-10">
                      <input
                        type="checkbox"
                        checked={
                          filteredProducts.length > 0 && selectedIds.length === filteredProducts.length
                        }
                        onChange={(e) =>
                          setSelectedIds(e.target.checked ? filteredProducts.map((p) => p.id) : [])
                        }
                        className="rounded border-slate-300 text-emerald-600"
                      />
                    </th>
                    <th className="p-3.5 text-start">{tr('المنتج', 'Product')}</th>
                    <th className="p-3.5 text-start">{tr('الحالة', 'Status')}</th>
                    <th className="p-3.5 text-start">{tr('المتغيرات والمخزون', 'Variants & Stock')}</th>
                    <th className="p-3.5 text-start">{tr('السعر', 'Price')}</th>
                    <th className="p-3.5 text-end">{tr('إجراءات', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        <p className="font-bold text-sm text-slate-700">{tr('لا توجد منتجات حتى الآن', 'No products yet')}</p>
                        <p className="text-xs text-slate-400 mt-1">{tr('ابدأ بإضافة أول منتج لمتجرك لتفعيله للعملاء', 'Start by adding your first product to launch your store')}</p>
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((prod) => {
                    const totalStock = prod.variants.reduce((s, v) => s + v.stockQty, 0);
                    const minPrice = Math.min(...prod.variants.map((v) => v.pricePiasters));
                    const cat = categories.find((c) => c.id === prod.categoryId);
                    return (
                      <tr key={prod.id} className="hover:bg-slate-50/70">
                        <td className="p-3.5">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(prod.id)}
                            onChange={(e) =>
                              setSelectedIds((prev) =>
                                e.target.checked
                                  ? [...prev, prod.id]
                                  : prev.filter((id) => id !== prod.id),
                              )
                            }
                            className="rounded border-slate-300 text-emerald-600"
                          />
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                              {prod.images[0] ? (
                                <img
                                  src={prod.images[0].url}
                                  alt={prod.images[0].altText}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Camera size={18} className="text-slate-400" />
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">
                                {locale === 'ar' ? prod.titleAr : prod.titleEn}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {cat ? (locale === 'ar' ? cat.nameAr : cat.nameEn) : ''} •{' '}
                                {prod.tags.slice(0, 3).join(' · ')}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                              prod.status === 'active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : prod.status === 'draft'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {t(locale, `common.status.${prod.status}`)}
                          </span>
                        </td>
                        <td className="p-3.5 text-xs">
                          <span className="font-bold text-slate-800">{totalStock}</span>{' '}
                          {tr(`قطعة في ${prod.variants.length} متغير`, `in stock across ${prod.variants.length} variants`)}
                        </td>
                        <td className="p-3.5 font-extrabold text-slate-900">
                          {formatEgp(minPrice, locale)}
                        </td>
                        <td className="p-3.5 text-end">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDuplicateProduct(prod)}
                              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                              title={t(locale, 'common.duplicate')}
                            >
                              <Copy size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditProduct(prod)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold"
                            >
                              <Edit3 size={13} />
                              <span>{t(locale, 'common.edit')}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* 3-LEVEL CATEGORIES & COLLECTIONS MANAGER (FR-CAT-005) */}
      {subTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3 h-fit">
            <h3 className="font-bold text-sm text-slate-900">
              {tr('إضافة قسم جديد (حتى ٣ مستويات فرعية)', 'Add Category (Up to 3 Hierarchy Levels)')}
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('اسم القسم بالعربية *', 'Category Name (Arabic) *')}
              </label>
              <input
                type="text"
                value={catNameAr}
                onChange={(e) => setCatNameAr(e.target.value)}
                placeholder="ملابس شتوية"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('اسم القسم بالإنجليزية', 'Category Name (English)')}
              </label>
              <input
                type="text"
                value={catNameEn}
                onChange={(e) => setCatNameEn(e.target.value)}
                placeholder="Winter Wear"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('القسم الأب (اختياري — المستوى ١ أو ٢)', 'Parent Category (L1 or L2)')}
              </label>
              <select
                value={catParentId}
                onChange={(e) => setCatParentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                <option value="">{tr('قسم رئيسي (المستوى ١)', 'Root Category (Level 1)')}</option>
                {categories
                  .filter((c) => c.level < 3)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {'—'.repeat(c.level)} {locale === 'ar' ? c.nameAr : c.nameEn} (L{c.level})
                    </option>
                  ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleAddCategory}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              {tr('إضافة القسم', 'Create Category')}
            </button>
          </div>

          <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 space-y-2.5">
            <h3 className="font-bold text-sm text-slate-900 mb-2">
              {tr('شجرة الأقسام الحالية (L1 → L2 → L3)', 'Category Hierarchy Tree (L1 → L2 → L3)')}
            </h3>
            {categories.map((cat) => (
              <div
                key={cat.id}
                style={{ marginInlineStart: `${(cat.level - 1) * 22}px` }}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between"
              >
                <div>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 me-2">
                    L{cat.level}
                  </span>
                  <span className="font-bold text-xs text-slate-900">
                    {locale === 'ar' ? cat.nameAr : cat.nameEn}
                  </span>
                  <span className="text-[11px] text-slate-400 ms-2 font-mono">/{cat.slug}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCategories((prev) =>
                      prev.filter((c) => c.id !== cat.id && c.parentId !== cat.id),
                    )
                  }
                  className="text-rose-500 hover:text-rose-700 p-1"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PRODUCT EDITOR MODAL WITH LIVE AUTOSAVE, CAMERA UPLOAD & 3-OPTION MATRIX */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  {editingId
                    ? tr('تعديل بيانات المنتج', 'Edit Product')
                    : t(locale, 'catalog.addProduct')}
                </h3>
                {/* Live Draft Autosave Indicator (UI-008) */}
                <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                  <CheckCircle2 size={12} />
                  <span>
                    {draftSavedAt
                      ? `${t(locale, 'common.savedDraft')} (${draftSavedAt} — UI-008)`
                      : tr('الحفظ التلقائي للمسودة نشط (UI-008)', 'Live draft autosave active (UI-008)')}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Bilingual AR/EN Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(locale, 'catalog.titleAr')} *
                </label>
                <input
                  type="text"
                  value={titleAr}
                  onChange={(e) => setTitleAr(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t(locale, 'catalog.titleEn')}
                </label>
                <input
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('الوصف التفصيلي (بالعربية)', 'Description (Arabic)')}
                </label>
                <textarea
                  rows={2}
                  value={descriptionAr}
                  onChange={(e) => setDescriptionAr(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('الوصف التفصيلي (بالإنجليزية)', 'Description (English)')}
                </label>
                <textarea
                  rows={2}
                  value={descriptionEn}
                  onChange={(e) => setDescriptionEn(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('القسم', 'Category')}
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {'—'.repeat(c.level - 1)} {locale === 'ar' ? c.nameAr : c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('الحالة', 'Status')}
                </label>
                <select
                  value={prodStatus}
                  onChange={(e) => setProdStatus(e.target.value as 'active' | 'draft' | 'archived')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  <option value="active">{t(locale, 'common.status.active')}</option>
                  <option value="draft">{t(locale, 'common.status.draft')}</option>
                  <option value="archived">{t(locale, 'common.status.archived')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('الوسوم (Tags مفصولة بفاصلة)', 'Tags (comma-separated)')}
                </label>
                <input
                  type="text"
                  value={tagsStr}
                  onChange={(e) => setTagsStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            {/* Camera / Gallery Image Upload Preview (HW-003) */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-800">
                  {tr('صور المنتج (التقاط مباشر بالكاميرا أو المعرض — HW-003)', 'Product Images (Mobile Camera Capture or Gallery — HW-003)')}
                </p>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                  <Camera size={14} />
                  <span>{tr('التقاط / رفع صورة', 'Camera / Upload')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    multiple
                    onChange={handleImageFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-3">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className="relative w-20 h-20 rounded-xl border border-slate-300 overflow-hidden bg-white"
                  >
                    <img src={img.url} alt={img.altText} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 end-1 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center text-[10px]"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Up to 3 Option Types Auto-Generating Variants Matrix (FR-CAT-002) */}
            <div className="p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-slate-900">
                    {tr('خيارات المنتج وتوليد مصفوفة المتغيرات تلقائياً (حتى ٣ خيارات — FR-CAT-002)', 'Up to 3 Option Types & Auto Variants Matrix (FR-CAT-002)')}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {tr('مثال: المقاس (S, M, L) + اللون (أسود, أبيض) + الخامة', 'e.g., Size (S, M, L) × Color (Black, White) × Material')}
                  </p>
                </div>
                <div className="flex gap-2">
                  {optionDefs.length < 3 && (
                    <button
                      type="button"
                      onClick={() =>
                        setOptionDefs((prev) => [...prev, { name: 'Color', valuesCsv: 'أسود, أبيض' }])
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
                    >
                      + {tr('خيار جديد', 'Add Option')} ({optionDefs.length}/3)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={regenerateVariantsMatrix}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold"
                  >
                    <Sparkles size={13} />
                    <span>{tr('توليد مصفوفة المتغيرات', 'Generate Matrix')}</span>
                  </button>
                </div>
              </div>

              {optionDefs.map((od, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={od.name}
                    onChange={(e) =>
                      setOptionDefs((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)),
                      )
                    }
                    placeholder="Size / المقاس"
                    className="w-32 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={od.valuesCsv}
                    onChange={(e) =>
                      setOptionDefs((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, valuesCsv: e.target.value } : r)),
                      )
                    }
                    placeholder="S, M, L, XL"
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setOptionDefs((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-500 p-1.5"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}

              {/* Variants Editable Matrix */}
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr>
                      <th className="p-2 text-start">{tr('المتغير', 'Variant')}</th>
                      <th className="p-2 text-start">SKU</th>
                      <th className="p-2 text-start">{tr('سعر البيع (ج.م)', 'Price EGP')}</th>
                      <th className="p-2 text-start">{tr('التكلفة (ج.م)', 'Cost EGP')}</th>
                      <th className="p-2 text-start">{tr('المخزون', 'Stock')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {variants.map((v, idx) => (
                      <tr key={v.id}>
                        <td className="p-2 font-bold">
                          {Object.values(v.options).join(' / ') || tr('افتراضي', 'Default')}
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={v.sku}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) => (i === idx ? { ...row, sku: e.target.value } : row)),
                              )
                            }
                            className="w-28 px-2 py-1 rounded border border-slate-300 font-mono"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            value={piastersToEgp(v.pricePiasters)}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? { ...row, pricePiasters: egpToPiasters(Number(e.target.value) || 0) }
                                    : row,
                                ),
                              )
                            }
                            className="w-24 px-2 py-1 rounded border border-slate-300 font-bold"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            value={piastersToEgp(v.costPricePiasters ?? 0)}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? {
                                        ...row,
                                        costPricePiasters: egpToPiasters(Number(e.target.value) || 0),
                                      }
                                    : row,
                                ),
                              )
                            }
                            className="w-24 px-2 py-1 rounded border border-slate-300"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            value={v.stockQty}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? { ...row, stockQty: Math.max(0, Number(e.target.value) || 0) }
                                    : row,
                                ),
                              )
                            }
                            className="w-20 px-2 py-1 rounded border border-slate-300 text-center font-bold"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SEO Slug & Google Preview */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
              <h4 className="font-bold text-xs text-slate-800">
                {tr('تحسين محركات البحث ومعاينة جوجل (SEO Slug & Meta)', 'SEO URL Slug & Search Snippet Preview')}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="product-url-slug"
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-mono bg-white"
                />
                <input
                  type="text"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder={tr('عنوان SEO', 'SEO Meta Title')}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
                <input
                  type="text"
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder={tr('وصف SEO', 'SEO Meta Description')}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
              <div className="p-3 rounded-lg bg-white border border-slate-200">
                <p className="text-xs text-emerald-700 font-mono">
                  https://{storeSettings.subdomain}.matjary.com/products/{slug || 'new-product'}
                </p>
                <p className="text-sm font-bold text-indigo-700 mt-0.5">
                  {seoTitle || titleAr || tr('عنوان المنتج على جوجل', 'Product Title')}
                </p>
                <p className="text-xs text-slate-600 line-clamp-2">
                  {seoDescription || descriptionAr || tr('وصف المنتج الترويجي يظهر هنا في نتائج البحث...', 'Meta description preview...')}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold"
              >
                {t(locale, 'common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleSaveProduct}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                {t(locale, 'common.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV IMPORT / EXPORT MODAL WITH TEMPLATE, PROGRESS BAR & VALIDATION REPORT (FR-CAT-009) */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-base text-slate-900">
                {tr('استيراد وتصدير المنتجات عبر CSV (FR-CAT-009)', 'Bulk CSV Import & Export (FR-CAT-009)')}
              </h3>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadCsvTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
              >
                <Download size={14} />
                <span>{tr('تحميل نموذج CSV فارغ', 'Download CSV Template')}</span>
              </button>
              <button
                type="button"
                onClick={handleExportCatalogCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-800"
              >
                <Download size={14} />
                <span>{tr('تصدير المنتجات الحالية CSV', 'Export Current Catalog CSV')}</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('بيانات CSV للاستيراد (يتضمن سطراً تجريبياً خاطئاً لاختبار تقرير الفحص):', 'CSV Rows to Validate & Import:')}
              </label>
              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                dir="ltr"
                className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs"
              />
            </div>

            {csvProgress > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-700">
                  <span>{tr('تقدم الفحص والاستيراد', 'Validation & Import Progress')}</span>
                  <span>{csvProgress}%</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-600 h-full transition-all duration-300"
                    style={{ width: `${csvProgress}%` }}
                  />
                </div>
              </div>
            )}

            {csvReport && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <p className="font-extrabold text-emerald-700">
                  ✅ {tr(`تم استيراد ${csvReport.importedCount} منتجات صالحة بنجاح`, `Imported ${csvReport.importedCount} valid products`)}
                </p>
                {csvReport.errors.length > 0 && (
                  <div className="space-y-1 text-rose-700">
                    <p className="font-bold">
                      ⚠️ {tr(`تم استبعاد ${csvReport.errors.length} أسطر لوجود أخطاء:`, `Rejected ${csvReport.errors.length} invalid rows:`)}
                    </p>
                    {csvReport.errors.map((err, i) => (
                      <p key={i}>
                        • {tr(`سطر #${err.row}:`, `Row #${err.row}:`)} {err.reason}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                {tr('إغلاق', 'Close')}
              </button>
              <button
                type="button"
                onClick={handleRunCsvImport}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                {tr('بدء الفحص والاستيراد', 'Validate & Import CSV')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
