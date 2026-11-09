'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  EGYPTIAN_GOVERNORATES,
  getCityById,
  getGovernorateById,
  isValidEgyptianPhone,
  normalizeEgyptianPhone,
} from '@matjary/eg-geo';
import { calculateVatPiasters, formatEgp, piastersToEgp } from '@matjary/money';
import { submitGuestOrder } from '@/lib/api-client';
import {
  calculateShippingQuote,
  type CheckoutPaymentMethod,
  type CheckoutShippingMethod,
  type MobileWalletProvider,
  type TrackedOrder,
} from '@/lib/demo-catalog';
import { useStore } from '@/lib/store-context';

export default function GuestCheckoutPage() {
  const {
    locale,
    activeTheme,
    storeProfile,
    buttonRadiusClass,
    catalogSource,
    cart,
    cartSubtotalPiasters,
    clearCart,
    decrementLocalVariantStock,
    appliedDiscountCode,
    applyDiscountCode,
    removeDiscountCode,
    evaluateDiscount,
    trackPixelEvent,
  } = useStore();

  const isAr = locale === 'ar';

  // Form State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [governorateId, setGovernorateId] = useState<string>(EGYPTIAN_GOVERNORATES[0].id);
  const [cityId, setCityId] = useState<string>(EGYPTIAN_GOVERNORATES[0].cities[0].id);
  const [streetAddress, setStreetAddress] = useState('');
  const [building, setBuilding] = useState('');
  const [floor, setFloor] = useState('');
  const [apartment, setApartment] = useState('');
  const [landmark, setLandmark] = useState('');
  const [notes, setNotes] = useState('');

  // Shipping & Payment
  const [shippingMethod, setShippingMethod] = useState<CheckoutShippingMethod>('courier');
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>('cod');
  const [walletProvider, setWalletProvider] = useState<MobileWalletProvider>('vodafone_cash');
  const [walletNumber, setWalletNumber] = useState('');
  const [walletReceiptName, setWalletReceiptName] = useState('');
  const [walletReference, setWalletReference] = useState('');
  const [bankReceiptName, setBankReceiptName] = useState('');
  const [bankReference, setBankReference] = useState('');
  const [instapayReference, setInstapayReference] = useState('');
  const [instapayReceiptName, setInstapayReceiptName] = useState('');
  const [copiedInstapay, setCopiedInstapay] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState(false);
  const [copiedBank, setCopiedBank] = useState(false);

  // Keep payment method synchronized with merchant availability
  useEffect(() => {
    const isCodAvail = storeProfile.codEnabled !== false;
    const isInstapayAvail = storeProfile.instapayEnabled !== false;
    const isWalletAvail = storeProfile.walletTransferEnabled !== false;
    const isCardAvail = storeProfile.onlineCardEnabled !== false;
    const isBankAvail = storeProfile.bankTransferEnabled === true;

    if (paymentMethod === 'cod' && !isCodAvail) {
      if (isInstapayAvail) setPaymentMethod('instapay_manual');
      else if (isWalletAvail) setPaymentMethod('wallet');
      else if (isCardAvail) setPaymentMethod('card');
      else if (isBankAvail) setPaymentMethod('bank_transfer');
    } else if (paymentMethod === 'instapay_manual' && !isInstapayAvail) {
      if (isCodAvail) setPaymentMethod('cod');
      else if (isWalletAvail) setPaymentMethod('wallet');
      else if (isCardAvail) setPaymentMethod('card');
      else if (isBankAvail) setPaymentMethod('bank_transfer');
    } else if (paymentMethod === 'wallet' && !isWalletAvail) {
      if (isCodAvail) setPaymentMethod('cod');
      else if (isInstapayAvail) setPaymentMethod('instapay_manual');
      else if (isCardAvail) setPaymentMethod('card');
      else if (isBankAvail) setPaymentMethod('bank_transfer');
    } else if (paymentMethod === 'card' && !isCardAvail) {
      if (isCodAvail) setPaymentMethod('cod');
      else if (isInstapayAvail) setPaymentMethod('instapay_manual');
      else if (isWalletAvail) setPaymentMethod('wallet');
      else if (isBankAvail) setPaymentMethod('bank_transfer');
    }
  }, [
    paymentMethod,
    storeProfile.codEnabled,
    storeProfile.instapayEnabled,
    storeProfile.walletTransferEnabled,
    storeProfile.onlineCardEnabled,
    storeProfile.bankTransferEnabled,
  ]);

  // WhatsApp & Marketing Explicit Consent (FR-WAP-013)
  const [whatsappUpdatesConsent, setWhatsappUpdatesConsent] = useState(true);
  const [whatsappMarketingConsent, setWhatsappMarketingConsent] = useState(false);

  // Discount Code
  const [couponInput, setCouponInput] = useState(appliedDiscountCode);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  // Submission, Validation & 3-D Secure Simulation Modal
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [secure3dsOpen, setSecure3dsOpen] = useState(false);
  const [secure3dsOtp, setSecure3dsOtp] = useState('123456');
  const [confirmedOrder, setConfirmedOrder] = useState<TrackedOrder | null>(null);

  const selectedGov = useMemo(
    () => getGovernorateById(governorateId) ?? EGYPTIAN_GOVERNORATES[0],
    [governorateId],
  );

  // Keep dependent city dropdown synchronized with selected governorate
  useEffect(() => {
    if (!selectedGov.cities.some((c) => c.id === cityId)) {
      setCityId(selectedGov.cities[0]?.id ?? '');
    }
  }, [selectedGov, cityId]);

  // Fire InitiateCheckout pixel event when page loads with cart items
  useEffect(() => {
    if (cart.length === 0) return;
    trackPixelEvent('InitiateCheckout', {
      num_items: cart.length,
      value: piastersToEgp(cartSubtotalPiasters),
      currency: 'EGP',
    });
  }, [cart.length, cartSubtotalPiasters, trackPixelEvent]);

  // Shipping & Pricing Calculation
  const shippingQuote = useMemo(
    () =>
      calculateShippingQuote({
        governorateId,
        shippingMethod,
        subtotalPiasters: cartSubtotalPiasters,
        freeShippingThresholdPiasters: storeProfile.freeShippingThresholdPiasters,
      }),
    [
      governorateId,
      shippingMethod,
      cartSubtotalPiasters,
      storeProfile.freeShippingThresholdPiasters,
    ],
  );

  const discountEval = useMemo(
    () =>
      appliedDiscountCode
        ? evaluateDiscount(appliedDiscountCode, cartSubtotalPiasters, shippingQuote.feePiasters)
        : null,
    [appliedDiscountCode, cartSubtotalPiasters, shippingQuote.feePiasters, evaluateDiscount],
  );

  const itemDiscountPiasters = discountEval?.valid ? discountEval.itemDiscountPiasters : 0;
  const shippingDiscountPiasters = discountEval?.valid ? discountEval.shippingDiscountPiasters : 0;
  const finalShippingPiasters = Math.max(0, shippingQuote.feePiasters - shippingDiscountPiasters);
  const codFeePiasters =
    paymentMethod === 'cod' && shippingMethod !== 'pickup' ? storeProfile.codFeePiasters : 0;

  const netSubtotalAfterDiscount = Math.max(0, cartSubtotalPiasters - itemDiscountPiasters);
  const grandTotalPiasters = netSubtotalAfterDiscount + finalShippingPiasters + codFeePiasters;

  // 14% Egyptian VAT calculation (inclusive by default per FR-SET-003)
  const vatBreakdown = useMemo(
    () =>
      calculateVatPiasters(
        grandTotalPiasters,
        storeProfile.vatRatePercent,
        storeProfile.pricesIncludeVat,
      ),
    [grandTotalPiasters, storeProfile.vatRatePercent, storeProfile.pricesIncludeVat],
  );

  const finalizeOrderCreation = async () => {
    setIsSubmitting(true);
    setFormError(null);

    try {
      const orderItems = cart.map((item) => ({
        productId: item.productId,
        productSlug: item.productSlug,
        variantId: item.variantId,
        sku: item.sku,
        titleAr: item.titleAr,
        titleEn: item.titleEn,
        variantLabelAr: item.variantLabelAr,
        variantLabelEn: item.variantLabelEn,
        quantity: item.quantity,
        unitPricePiasters: item.unitPricePiasters,
        lineTotalPiasters: item.unitPricePiasters * item.quantity,
        imageUrl: item.imageUrl,
      }));

      const created = await submitGuestOrder({
        customerName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        governorateId,
        cityId,
        streetAddress:
          shippingMethod === 'pickup' && !streetAddress.trim()
            ? isAr
              ? 'استلام من فرع المتجر'
              : 'Store Branch Pickup'
            : streetAddress.trim(),
        building: building.trim() || undefined,
        floor: floor.trim() || undefined,
        apartment: apartment.trim() || undefined,
        landmark: landmark.trim() || undefined,
        notes: notes.trim() || undefined,
        shippingMethod,
        paymentMethod,
        walletProvider: paymentMethod === 'wallet' ? walletProvider : undefined,
        walletNumber: paymentMethod === 'wallet' ? walletNumber.trim() : undefined,
        instapayReference:
          paymentMethod === 'instapay_manual'
            ? instapayReference.trim()
            : paymentMethod === 'wallet'
              ? walletReference.trim() || undefined
              : paymentMethod === 'bank_transfer'
                ? bankReference.trim() || undefined
                : undefined,
        instapayReceiptName:
          paymentMethod === 'instapay_manual'
            ? instapayReceiptName || undefined
            : paymentMethod === 'wallet'
              ? walletReceiptName || undefined
              : paymentMethod === 'bank_transfer'
                ? bankReceiptName || undefined
                : undefined,
        whatsappConsent: whatsappUpdatesConsent,
        marketingConsent: whatsappMarketingConsent,
        discountCode: appliedDiscountCode || undefined,
        subtotalPiasters: cartSubtotalPiasters,
        discountPiasters: itemDiscountPiasters + shippingDiscountPiasters,
        shippingPiasters: finalShippingPiasters,
        codFeePiasters,
        vatPiasters: vatBreakdown.vatPiasters,
        totalPiasters: grandTotalPiasters,
        estimatedDeliveryAr: shippingQuote.estimateAr,
        estimatedDeliveryEn: shippingQuote.estimateEn,
        language: locale,
        items: orderItems,
      });

      decrementLocalVariantStock(
        cart.map((c) => ({ variantId: c.variantId, quantity: c.quantity })),
      );

      trackPixelEvent('Purchase', {
        order_id: created.orderNumber,
        value: piastersToEgp(created.totalPiasters),
        currency: 'EGP',
        num_items: created.items.length,
      });

      setSecure3dsOpen(false);
      clearCart();

      if (created.liveCheckoutUrl && typeof window !== 'undefined') {
        window.location.assign(created.liveCheckoutUrl);
        return;
      }

      setConfirmedOrder(created);
    } catch {
      setFormError(
        isAr
          ? 'حدث خطأ غير متوقع أثناء تأكيد الطلب. يرجى المحاولة مرة أخرى.'
          : 'An unexpected error occurred while placing your order. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (fullName.trim().length < 2) {
      setFormError(
        isAr
          ? 'يرجى إدخال الاسم بالكامل (حرفان على الأقل).'
          : 'Please enter your full name (at least 2 characters).',
      );
      return;
    }

    if (!isValidEgyptianPhone(phone)) {
      setFormError(
        isAr
          ? 'يرجى إدخال رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015 (مكون من 11 رقماً).'
          : 'Please enter a valid 11-digit Egyptian mobile number starting with 010, 011, 012, or 015.',
      );
      return;
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError(
        isAr ? 'يرجى إدخال بريد إلكتروني صحيح أو تركه فارغاً.' : 'Please enter a valid email address or leave it blank.',
      );
      return;
    }

    if (shippingMethod !== 'pickup' && streetAddress.trim().length < 4) {
      setFormError(
        isAr
          ? 'يرجى إدخال اسم الشارع والعنوان بالتفصيل لتسهيل وصول المندوب.'
          : 'Please enter your street address (at least 4 characters) for courier delivery.',
      );
      return;
    }

    if (paymentMethod === 'wallet' && !isValidEgyptianPhone(walletNumber)) {
      setFormError(
        isAr
          ? 'يرجى إدخال رقم المحفظة الإلكترونية المصري بشكل صحيح (010 / 011 / 012 / 015).'
          : 'Please enter a valid Egyptian mobile wallet number (010 / 011 / 012 / 015).',
      );
      return;
    }

    if (
      paymentMethod === 'instapay_manual' &&
      storeProfile.instapayRequireReceipt &&
      !instapayReference.trim() &&
      !instapayReceiptName
    ) {
      setFormError(
        isAr
          ? 'يرجى إدخال رقم مرجع تحويل إنستاباي أو إرفاق صورة إيصال التحويل.'
          : 'Please enter your InstaPay transaction reference or upload the transfer receipt.',
      );
      return;
    }

    if (
      paymentMethod === 'bank_transfer' &&
      !bankReference.trim() &&
      !bankReceiptName
    ) {
      setFormError(
        isAr
          ? 'يرجى إدخال رقم إشعار التحويل البنكي أو إرفاق صورة الحوالة.'
          : 'Please enter your bank transfer reference or upload the deposit slip.',
      );
      return;
    }

    // When connected to the live API, submit directly so hosted checkout / 3DS URL is generated;
    // only show the local 3DS sandbox simulator when browsing in offline fallback mode.
    if (paymentMethod === 'card' && catalogSource !== 'api') {
      setSecure3dsOpen(true);
      return;
    }

    void finalizeOrderCreation();
  };

  // ============================================================================
  // INSTANT ORDER CONFIRMATION SCREEN (FR-ORD-001, FR-STF-002, FR-WAP-005)
  // ============================================================================
  if (confirmedOrder) {
    const gov = getGovernorateById(confirmedOrder.governorateId);
    const city = getCityById(confirmedOrder.governorateId, confirmedOrder.cityId);
    const trackUrl = `/track?order=${encodeURIComponent(confirmedOrder.orderDigits)}&phone=${encodeURIComponent(
      confirmedOrder.phone,
    )}`;

    const paymentLabel =
      confirmedOrder.paymentMethod === 'cod'
        ? (isAr ? 'الدفع نقداً عند الاستلام' : 'Cash on Delivery')
        : confirmedOrder.paymentMethod === 'instapay_manual'
          ? (isAr ? `إنستاباي (${storeProfile.instapayAddress})` : `InstaPay (${storeProfile.instapayAddress})`)
          : confirmedOrder.paymentMethod === 'wallet'
            ? (isAr ? `محفظة إلكترونية (${confirmedOrder.walletProvider || 'كاش'})` : `Mobile Wallet (${confirmedOrder.walletProvider || 'Cash'})`)
            : confirmedOrder.paymentMethod === 'bank_transfer'
              ? (isAr ? `تحويل بنكي (${storeProfile.bankName || 'حساب بنكي'})` : `Bank Wire (${storeProfile.bankName || 'Bank'})`)
              : (isAr ? 'بطاقة بنكية / ميزة' : 'Card / Meeza');

    const waConfirmMsg = isAr
      ? `مرحباً ${storeProfile.nameAr}، أؤكد طلبي رقم ${confirmedOrder.orderNumber} باسم ${confirmedOrder.customerName} بقيمة ${formatEgp(
          confirmedOrder.totalPiasters,
          'ar',
        )} (طريقة الدفع: ${paymentLabel}).`
      : `Hello ${storeProfile.nameEn}, confirming my order ${confirmedOrder.orderNumber} for ${confirmedOrder.customerName} (${formatEgp(
          confirmedOrder.totalPiasters,
          'en',
        )}) (Payment: ${paymentLabel}).`;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-lg text-start">
          {/* Header Badge */}
          <div className="text-center pb-6 border-b border-slate-100">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-3xl mb-4">
              🎉
            </div>
            <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-extrabold mb-2">
              {isAr ? 'تم تسجيل طلبك بنجاح!' : 'Order Confirmed Successfully!'}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {isAr
                ? `شكراً لك يا ${confirmedOrder.customerName}! رقم طلبك هو ${confirmedOrder.orderNumber}`
                : `Thank you, ${confirmedOrder.customerName}! Order ${confirmedOrder.orderNumber}`}
            </h1>
            <p className="text-sm text-slate-600 mt-2">
              {isAr
                ? `رقم بوليصة الشحن التقديري (AWB): ${confirmedOrder.awbNumber} • موعد التوصيل: ${confirmedOrder.estimatedDeliveryAr}`
                : `Shipment AWB: ${confirmedOrder.awbNumber} • Est. Delivery: ${confirmedOrder.estimatedDeliveryEn}`}
            </p>
          </div>

          {/* WhatsApp Automated Notification Banner */}
          <div className="my-6 p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-extrabold text-sm sm:text-base text-emerald-950 flex items-center gap-2">
                <span>💬</span>
                <span>
                  {isAr
                    ? 'إشعار تأكيد الطلب عبر واتساب'
                    : 'WhatsApp Order Confirmation & Updates'}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-emerald-800 mt-1 leading-relaxed">
                {confirmedOrder.whatsappConsent
                  ? isAr
                    ? `تم إرسال تفاصيل الطلب ${confirmedOrder.orderNumber} ورابط التتبع إلى رقمك (${confirmedOrder.normalizedPhone}) عبر واتساب.`
                    : `Order ${confirmedOrder.orderNumber} summary and live tracking link have been queued to your WhatsApp (${confirmedOrder.normalizedPhone}).`
                  : isAr
                    ? 'يمكنك إرسال تأكيد سريع لخدمة العملاء عبر واتساب لتسريع تجهيز شحنتك.'
                    : 'You can send a quick confirmation message on WhatsApp to expedite dispatch.'}
              </p>
            </div>
            <a
              href={`https://wa.me/${storeProfile.whatsappNumber}?text=${encodeURIComponent(waConfirmMsg)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`shrink-0 inline-flex items-center justify-center min-h-[48px] px-4 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-xs sm:text-sm ${buttonRadiusClass}`}
            >
              {isAr ? 'تأكيد فوري عبر واتساب' : 'Send WhatsApp Confirmation'}
            </a>
          </div>

          {/* Order Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-6">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <h3 className="font-extrabold text-xs uppercase text-slate-500">
                {isAr ? 'عنوان التوصيل' : 'Delivery Details'}
              </h3>
              <p className="font-bold text-slate-900">{confirmedOrder.customerName}</p>
              <p className="text-slate-700" dir="ltr">
                {confirmedOrder.normalizedPhone}
              </p>
              <p className="text-slate-600 text-xs">
                {isAr ? gov?.nameAr : gov?.nameEn} — {isAr ? city?.nameAr : city?.nameEn}
              </p>
              <p className="text-slate-600 text-xs">{confirmedOrder.streetAddress}</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <h3 className="font-extrabold text-xs uppercase text-slate-500">
                {isAr ? 'الدفع والإجمالي' : 'Payment & Total'}
              </h3>
              <p className="font-bold text-slate-900">
                {confirmedOrder.paymentMethod === 'cod'
                  ? isAr
                    ? 'الدفع نقداً عند الاستلام (COD)'
                    : 'Cash on Delivery (COD)'
                  : confirmedOrder.paymentMethod === 'card'
                    ? isAr
                      ? 'مدفوع — بطاقة بنكية / ميزة (3-D Secure)'
                      : 'Paid — Card / Meeza (3-D Secure)'
                    : confirmedOrder.paymentMethod === 'wallet'
                      ? isAr
                        ? 'مدفوع — محفظة إلكترونية'
                        : 'Paid — Mobile Wallet'
                    : confirmedOrder.paymentMethod === 'bank_transfer'
                      ? isAr
                        ? 'تحويل بنكي — قيد تأكيد الإشعار'
                        : 'Bank Wire — Awaiting Slip Verification'
                      : isAr
                        ? 'إنستاباي — قيد مراجعة الإيصال'
                        : 'InstaPay — Awaiting Receipt Verification'}
              </p>
              <p className="text-lg font-extrabold text-emerald-700">
                {formatEgp(confirmedOrder.totalPiasters, locale)}
              </p>
              <p className="text-xs text-slate-500">
                {isAr
                  ? `شامل ضريبة القيمة المضافة ١٤٪ (${formatEgp(confirmedOrder.vatPiasters, 'ar')})`
                  : `Includes 14% VAT (${formatEgp(confirmedOrder.vatPiasters, 'en')})`}
              </p>
            </div>
          </div>

          {/* Primary Actions: Track Order & Continue Shopping */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href={trackUrl}
              className={`flex-1 min-h-[52px] px-6 text-white font-extrabold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 ${buttonRadiusClass}`}
              style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
            >
              <span>📦</span>
              <span>
                {isAr
                  ? `تتبع حالة الطلب ${confirmedOrder.orderNumber} الآن`
                  : `Track Order ${confirmedOrder.orderNumber} Live`}
              </span>
            </Link>

            <Link
              href="/products"
              className={`min-h-[52px] px-6 border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-sm flex items-center justify-center ${buttonRadiusClass}`}
            >
              {isAr ? 'متابعة التسوق' : 'Continue Shopping'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Empty cart guard
  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
          <span className="text-5xl block mb-3" aria-hidden="true">
            🛍️
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">
            {isAr ? 'لا توجد منتجات في السلة لإتمام الطلب' : 'No Items in Cart to Checkout'}
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            {isAr
              ? 'أضف منتجاً واحداً على الأقل لإتمام الطلب كزائر بدون الحاجة لإنشاء حساب.'
              : 'Add at least one item to complete fast guest checkout.'}
          </p>
          <Link
            href="/products"
            className={`inline-flex items-center justify-center min-h-[48px] px-6 text-white font-bold text-sm ${buttonRadiusClass}`}
            style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
          >
            {isAr ? 'تصفح المنتجات' : 'Browse Products'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="mb-6 text-start">
        <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold mb-2">
          ⚡ {isAr ? 'إتمام الطلب السريع للزوار — بدون تسجيل حساب' : 'Single-Page Guest Checkout — No Account Required'}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {isAr ? 'بيانات التوصيل والدفع الآمن' : 'Delivery & Secure Payment'}
        </h1>
      </div>

      <form onSubmit={handleCheckoutSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left / Start Column: Single-Page Form Sections */}
        <div className="lg:col-span-7 space-y-6 text-start">
          {formError && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-bold flex items-center gap-2.5"
            >
              <span>⚠️</span>
              <span>{formError}</span>
            </div>
          )}

          {/* 1. Customer Contact Info */}
          <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs flex items-center justify-center">
                1
              </span>
              <span>{isAr ? 'بيانات المستلم' : 'Contact Information'}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="checkout-fullname" className="block text-xs font-bold text-slate-700 mb-1.5">
                  {isAr ? 'الاسم بالكامل *' : 'Full Name *'}
                </label>
                <input
                  id="checkout-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isAr ? 'مثال: أحمد محمد عبد الرحمن' : 'e.g. Ahmed Mohamed'}
                  className={`w-full min-h-[48px] px-3.5 border border-slate-300 text-sm text-slate-900 ${buttonRadiusClass}`}
                />
              </div>

              <div>
                <label htmlFor="checkout-phone" className="block text-xs font-bold text-slate-700 mb-1.5">
                  {isAr ? 'رقم الموبايل المصري (010 / 011 / 012 / 015) *' : 'Egyptian Mobile (010/011/012/015) *'}
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01012345678"
                  className={`w-full min-h-[48px] px-3.5 border text-sm text-slate-900 ${buttonRadiusClass} ${
                    phone.length >= 10 && !isValidEgyptianPhone(phone)
                      ? 'border-rose-400 bg-rose-50/40'
                      : 'border-slate-300'
                  }`}
                />
                {phone.trim() && isValidEgyptianPhone(phone) && (
                  <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                    ✓ {isAr ? 'رقم مصري صحيح:' : 'Valid E.164:'}{' '}
                    <span dir="ltr">{normalizeEgyptianPhone(phone)}</span>
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="checkout-email" className="block text-xs font-bold text-slate-700 mb-1.5">
                {isAr ? 'البريد الإلكتروني (اختياري)' : 'Email Address (Optional)'}
              </label>
              <input
                id="checkout-email"
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={`w-full min-h-[48px] px-3.5 border border-slate-300 text-sm text-slate-900 ${buttonRadiusClass}`}
              />
            </div>
          </section>

          {/* 2. Shipping Method & 27-Governorate Address */}
          <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs flex items-center justify-center">
                2
              </span>
              <span>{isAr ? 'طريقة الشحن والعنوان (٢٧ محافظة)' : 'Shipping Method & Egyptian Address'}</span>
            </h2>

            {/* Shipping Method Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  {
                    id: 'courier',
                    icon: '🚚',
                    titleAr: 'شحن بوسطة للباب',
                    titleEn: 'Courier (Bosta)',
                    subAr: 'جميع المحافظات الـ ٢٧',
                    subEn: 'All 27 Governorates',
                  },
                  {
                    id: 'self_delivery',
                    icon: '🛵',
                    titleAr: 'مندوب المتجر السريع',
                    titleEn: 'Self-Delivery',
                    subAr: 'توصيل خاص سريع',
                    subEn: 'Express store rider',
                  },
                  {
                    id: 'pickup',
                    icon: '🏬',
                    titleAr: 'استلام من الفرع',
                    titleEn: 'Store Pickup',
                    subAr: 'مجاني — خلال ساعتين',
                    subEn: 'Free — Ready in 2h',
                  },
                ] as const
              ).map((m) => {
                const active = shippingMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setShippingMethod(m.id)}
                    className={`min-h-[68px] p-3 border-2 text-start transition flex flex-col justify-between ${buttonRadiusClass} ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <span className="font-extrabold text-xs sm:text-sm">
                      {m.icon} {isAr ? m.titleAr : m.titleEn}
                    </span>
                    <span className={`text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                      {isAr ? m.subAr : m.subEn}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Governorate (All 27) & Dependent City/District */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label htmlFor="checkout-gov" className="block text-xs font-bold text-slate-700 mb-1.5">
                  {isAr ? 'المحافظة (٢٧ محافظة) *' : 'Governorate (All 27) *'}
                </label>
                <select
                  id="checkout-gov"
                  value={governorateId}
                  onChange={(e) => setGovernorateId(e.target.value)}
                  className={`w-full min-h-[48px] px-3.5 bg-white border border-slate-300 text-sm font-semibold text-slate-900 ${buttonRadiusClass}`}
                >
                  {EGYPTIAN_GOVERNORATES.map((gov) => (
                    <option key={gov.id} value={gov.id}>
                      {isAr ? `${gov.nameAr} (${gov.nameEn})` : `${gov.nameEn} (${gov.nameAr})`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="checkout-city" className="block text-xs font-bold text-slate-700 mb-1.5">
                  {isAr ? 'المدينة / الحي / المنطقة *' : 'City / District *'}
                </label>
                <select
                  id="checkout-city"
                  value={cityId}
                  onChange={(e) => setCityId(e.target.value)}
                  className={`w-full min-h-[48px] px-3.5 bg-white border border-slate-300 text-sm font-semibold text-slate-900 ${buttonRadiusClass}`}
                >
                  {selectedGov.cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isAr ? c.nameAr : c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Live Delivery Estimate Pill */}
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                ⏱️ {isAr ? 'موعد التوصيل المتوقع:' : 'Estimated Delivery:'}{' '}
                <strong className="text-slate-950">
                  {isAr ? shippingQuote.estimateAr : shippingQuote.estimateEn}
                </strong>
              </span>
              <span className="font-extrabold text-emerald-700">
                {finalShippingPiasters === 0
                  ? isAr
                    ? 'شحن مجاني'
                    : 'FREE'
                  : formatEgp(finalShippingPiasters, locale)}
              </span>
            </div>

            {shippingMethod !== 'pickup' && (
              <>
                <div>
                  <label htmlFor="checkout-street" className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isAr ? 'اسم الشارع والعنوان بالتفصيل *' : 'Street Name & Detailed Address *'}
                  </label>
                  <input
                    id="checkout-street"
                    type="text"
                    required
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder={
                      isAr
                        ? 'مثال: ٢٤ شارع مكرم عبيد، المنطقة السادسة'
                        : 'e.g. 24 Makram Ebeid St, Zone 6'
                    }
                    className={`w-full min-h-[48px] px-3.5 border border-slate-300 text-sm text-slate-900 ${buttonRadiusClass}`}
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="checkout-building" className="block text-xs font-bold text-slate-700 mb-1">
                      {isAr ? 'رقم العمارة' : 'Building'}
                    </label>
                    <input
                      id="checkout-building"
                      type="text"
                      value={building}
                      onChange={(e) => setBuilding(e.target.value)}
                      placeholder={isAr ? '١٢' : '12'}
                      className={`w-full min-h-[48px] px-3 border border-slate-300 text-sm ${buttonRadiusClass}`}
                    />
                  </div>
                  <div>
                    <label htmlFor="checkout-floor" className="block text-xs font-bold text-slate-700 mb-1">
                      {isAr ? 'الدور' : 'Floor'}
                    </label>
                    <input
                      id="checkout-floor"
                      type="text"
                      value={floor}
                      onChange={(e) => setFloor(e.target.value)}
                      placeholder={isAr ? '٤' : '4'}
                      className={`w-full min-h-[48px] px-3 border border-slate-300 text-sm ${buttonRadiusClass}`}
                    />
                  </div>
                  <div>
                    <label htmlFor="checkout-apt" className="block text-xs font-bold text-slate-700 mb-1">
                      {isAr ? 'رقم الشقة' : 'Apartment'}
                    </label>
                    <input
                      id="checkout-apt"
                      type="text"
                      value={apartment}
                      onChange={(e) => setApartment(e.target.value)}
                      placeholder={isAr ? '٨' : '8'}
                      className={`w-full min-h-[48px] px-3 border border-slate-300 text-sm ${buttonRadiusClass}`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="checkout-landmark" className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isAr ? 'علامة مميزة قريبة (اختياري)' : 'Nearby Landmark (Optional)'}
                  </label>
                  <input
                    id="checkout-landmark"
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder={
                      isAr
                        ? 'مثال: بجوار سيتي ستارز / أمام صيدلية العزبي'
                        : 'e.g. Next to City Stars Mall / Opposite El-Ezaby Pharmacy'
                    }
                    className={`w-full min-h-[48px] px-3.5 border border-slate-300 text-sm ${buttonRadiusClass}`}
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="checkout-notes" className="block text-xs font-bold text-slate-700 mb-1.5">
                {isAr ? 'ملاحظات للمندوب أو المتجر (اختياري)' : 'Delivery or Order Notes (Optional)'}
              </label>
              <textarea
                id="checkout-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  isAr
                    ? 'مثال: يرجى الاتصال قبل الوصول بنصف ساعة'
                    : 'e.g. Please call 30 minutes before arrival'
                }
                className="w-full p-3.5 border border-slate-300 rounded-xl text-sm text-slate-900"
              />
            </div>
          </section>

          {/* 3. Payment Method Selector (COD, Card/Meeza via Paymob, Mobile Wallets, InstaPay) */}
          <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs flex items-center justify-center">
                3
              </span>
              <span>{isAr ? 'اختر طريقة الدفع' : 'Select Payment Method'}</span>
            </h2>

            <div className="space-y-3">
              {/* Option 1: Cash on Delivery (COD) */}
              {storeProfile.codEnabled !== false && (
                <label
                  className={`block p-4 border-2 rounded-2xl cursor-pointer transition ${
                    paymentMethod === 'cod'
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="cod"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                        className="w-5 h-5 accent-slate-900"
                      />
                      <div>
                        <span className="font-extrabold text-sm text-slate-900 block">
                          💵 {isAr ? 'الدفع نقداً عند الاستلام (COD)' : 'Cash on Delivery (COD)'}
                        </span>
                        <span className="text-xs text-slate-500">
                          {isAr
                            ? 'ادفع نقداً لمندوب الشحن عند استلام ومعاينة طلبك'
                            : 'Pay cash upon package delivery & inspection'}
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold shrink-0">
                      {shippingMethod === 'pickup'
                        ? isAr
                          ? 'بدون رسوم'
                          : 'No Fee'
                        : storeProfile.codFeePiasters > 0
                        ? `+ ${formatEgp(storeProfile.codFeePiasters, locale)}`
                        : isAr
                        ? 'بدون رسوم إضافية'
                        : 'Free COD'}
                    </span>
                  </div>
                </label>
              )}

              {/* Option 2: Credit/Debit Card or Meeza (Paymob 3-D Secure) */}
              {storeProfile.onlineCardEnabled !== false && (
                <label
                  className={`block p-4 border-2 rounded-2xl cursor-pointer transition ${
                    paymentMethod === 'card'
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="card"
                        checked={paymentMethod === 'card'}
                        onChange={() => setPaymentMethod('card')}
                        className="w-5 h-5 accent-slate-900"
                      />
                      <div>
                        <span className="font-extrabold text-sm text-slate-900 block">
                          💳{' '}
                          {isAr
                            ? 'بطاقة بنكية أو كارت ميزة (3-D Secure)'
                            : 'Credit / Debit Card or Meeza (3-D Secure)'}
                        </span>
                        <span className="text-xs text-slate-500">
                          {isAr
                            ? 'دفع فوري مشفر بدون رسوم تحصيل إضافية (Visa / Mastercard / ميزة)'
                            : 'Instant 3-D Secure encrypted payment — Zero COD fee'}
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0">
                      {isAr ? 'دفع آمن 3DS' : 'Secure 3DS'}
                    </span>
                  </div>
                </label>
              )}

              {/* Option 3: Mobile Wallets (Vodafone Cash, Orange, e&, WE Pay) */}
              {storeProfile.walletTransferEnabled !== false && (
                <div
                  className={`p-4 border-2 rounded-2xl transition ${
                    paymentMethod === 'wallet'
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="wallet"
                        checked={paymentMethod === 'wallet'}
                        onChange={() => setPaymentMethod('wallet')}
                        className="w-5 h-5 accent-slate-900"
                      />
                      <div>
                        <span className="font-extrabold text-sm text-slate-900 block">
                          📱{' '}
                          {isAr
                            ? 'المحافظ الإلكترونية (فودافون كاش / أورنج / e& / WE Pay)'
                            : 'Mobile Wallets (Vodafone Cash / Orange / e& / WE Pay)'}
                        </span>
                        <span className="text-xs text-slate-500">
                          {isAr
                            ? 'حوّل المبلغ مباشرة عبر المحفظة وأكد رقم المحول منه'
                            : 'Transfer amount directly via mobile wallet and confirm sender phone'}
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold shrink-0">
                      {isAr ? 'كاش' : 'Cash Wallet'}
                    </span>
                  </label>

                  {paymentMethod === 'wallet' && (
                    <div className="mt-4 pt-3 border-t border-slate-200 space-y-3">
                      {/* Merchant Custom Instructions */}
                      {storeProfile.walletInstructionsAr && (
                        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 leading-relaxed">
                          <span className="font-bold block mb-0.5">ℹ️ {isAr ? 'تعليمات المتجر للتحويل:' : 'Store Transfer Instructions:'}</span>
                          {isAr ? storeProfile.walletInstructionsAr : (storeProfile.walletInstructionsEn || storeProfile.walletInstructionsAr)}
                        </div>
                      )}

                      {/* Merchant Wallet Card to Transfer to */}
                      {storeProfile.walletNumber && (
                        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="block text-[11px] font-bold text-amber-800">
                              {isAr ? 'رقم محفظة المتجر للتحويل إليها:' : 'Merchant Wallet Number to Transfer to:'}
                            </span>
                            <strong className="font-mono text-base text-amber-950" dir="ltr">
                              {storeProfile.walletNumber}
                            </strong>
                            {storeProfile.walletHolderName && (
                              <span className="block text-[11px] text-amber-800 mt-0.5">
                                {isAr ? `باسم: ${storeProfile.walletHolderName}` : `Holder: ${storeProfile.walletHolderName}`}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (typeof navigator !== 'undefined' && navigator.clipboard) {
                                void navigator.clipboard.writeText(storeProfile.walletNumber || '');
                              }
                              setCopiedWallet(true);
                              setTimeout(() => setCopiedWallet(false), 2000);
                            }}
                            className="min-h-[38px] px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                          >
                            {copiedWallet ? (isAr ? '✓ تم النسخ' : '✓ Copied') : (isAr ? 'نسخ الرقم' : 'Copy Number')}
                          </button>
                        </div>
                      )}

                      {/* Customer's Wallet Network Selection */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          {isAr ? 'اختر شبكة محفظتك التي قمت بالتحويل منها:' : 'Select Your Wallet Network:'}
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {(
                            [
                              { id: 'vodafone_cash', labelAr: 'فودافون كاش', labelEn: 'Vodafone Cash' },
                              { id: 'orange_cash', labelAr: 'أورنج كاش', labelEn: 'Orange Cash' },
                              { id: 'eand_cash', labelAr: 'اتصالات e& كاش', labelEn: 'e& Cash' },
                              { id: 'we_pay', labelAr: 'وي باي WE Pay', labelEn: 'WE Pay' },
                            ] as const
                          ).map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              onClick={() => setWalletProvider(w.id)}
                              className={`min-h-[42px] px-2.5 rounded-xl text-xs font-bold border transition ${
                                walletProvider === w.id
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                              }`}
                            >
                              {isAr ? w.labelAr : w.labelEn}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="wallet-phone" className="block text-xs font-bold text-slate-700 mb-1">
                            {isAr ? 'رقم موبايل محفظتك *' : 'Your Wallet Phone Number *'}
                          </label>
                          <input
                            id="wallet-phone"
                            type="tel"
                            dir="ltr"
                            value={walletNumber}
                            onChange={(e) => setWalletNumber(e.target.value)}
                            placeholder="010XXXXXXXX"
                            className={`w-full min-h-[48px] px-3.5 bg-white border border-slate-300 text-sm ${buttonRadiusClass}`}
                          />
                        </div>

                        <div>
                          <label htmlFor="wallet-ref" className="block text-xs font-bold text-slate-700 mb-1">
                            {isAr ? 'رقم عملية التحويل (اختياري)' : 'Transaction Reference / Code (Optional)'}
                          </label>
                          <input
                            id="wallet-ref"
                            type="text"
                            dir="ltr"
                            value={walletReference}
                            onChange={(e) => setWalletReference(e.target.value)}
                            placeholder="TXN-123456"
                            className={`w-full min-h-[48px] px-3.5 bg-white border border-slate-300 text-sm font-mono ${buttonRadiusClass}`}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Option 4: InstaPay Direct Transfer */}
              {storeProfile.instapayEnabled !== false && (
                <div
                  className={`p-4 border-2 rounded-2xl transition ${
                    paymentMethod === 'instapay_manual'
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="instapay_manual"
                        checked={paymentMethod === 'instapay_manual'}
                        onChange={() => setPaymentMethod('instapay_manual')}
                        className="w-5 h-5 accent-slate-900"
                      />
                      <div>
                        <span className="font-extrabold text-sm text-slate-900 block">
                          ⚡{' '}
                          {isAr
                            ? 'إنستاباي (InstaPay) — تحويل فوري مباشر'
                            : 'InstaPay — Instant Bank Transfer'}
                        </span>
                        <span className="text-xs text-slate-500">
                          {isAr
                            ? 'حوّل مباشرة إلى عنوان إنستاباي الخاص بالمتجر وأرفق رقم المرجع أو الإيصال'
                            : 'Transfer directly to merchant InstaPay IPA and attach reference/receipt'}
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-900 text-xs font-extrabold shrink-0">
                      InstaPay
                    </span>
                  </label>

                  {paymentMethod === 'instapay_manual' && (
                    <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                      {/* Merchant Custom Instructions */}
                      {storeProfile.instapayInstructionsAr && (
                        <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200 text-xs text-purple-950 leading-relaxed">
                          <span className="font-bold block mb-0.5">ℹ️ {isAr ? 'تعليمات المتجر للتحويل:' : 'Store Transfer Instructions:'}</span>
                          {isAr ? storeProfile.instapayInstructionsAr : (storeProfile.instapayInstructionsEn || storeProfile.instapayInstructionsAr)}
                        </div>
                      )}

                      <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="block text-[11px] font-bold text-purple-700">
                            {isAr ? 'عنوان إنستاباي المعتمد للمتجر (IPA):' : 'Merchant InstaPay Address (IPA):'}
                          </span>
                          <strong className="font-mono text-base text-purple-950" dir="ltr">
                            {storeProfile.instapayAddress}
                          </strong>
                          {storeProfile.instapayPhone && (
                            <span className="block text-xs font-mono font-bold text-purple-900 mt-0.5" dir="ltr">
                              {storeProfile.instapayPhone} {storeProfile.instapayName ? `(${storeProfile.instapayName})` : ''}
                            </span>
                          )}
                          {storeProfile.instapayInstructionsAr && (
                            <p className="text-[11px] text-purple-800 mt-1 leading-relaxed">
                              {isAr ? storeProfile.instapayInstructionsAr : storeProfile.instapayInstructionsEn || storeProfile.instapayInstructionsAr}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (typeof navigator !== 'undefined' && navigator.clipboard) {
                              void navigator.clipboard.writeText(storeProfile.instapayAddress);
                            }
                            setCopiedInstapay(true);
                            setTimeout(() => setCopiedInstapay(false), 2000);
                          }}
                          className="min-h-[42px] px-3.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold transition"
                        >
                          {copiedInstapay
                            ? isAr
                              ? '✓ تم النسخ'
                              : '✓ Copied'
                            : isAr
                              ? 'نسخ العنوان'
                              : 'Copy IPA'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="instapay-ref" className="block text-xs font-bold text-slate-700 mb-1">
                            {isAr ? 'رقم مرجع التحويل (Reference #)' : 'InstaPay Reference Number'}
                          </label>
                          <input
                            id="instapay-ref"
                            type="text"
                            dir="ltr"
                            value={instapayReference}
                            onChange={(e) => setInstapayReference(e.target.value)}
                            placeholder="IPN-994820123"
                            className={`w-full min-h-[48px] px-3.5 bg-white border border-slate-300 text-sm font-mono ${buttonRadiusClass}`}
                          />
                        </div>

                        <div>
                          <label htmlFor="instapay-file" className="block text-xs font-bold text-slate-700 mb-1">
                            {isAr ? 'أو رفع لقطة شاشة الإيصال' : 'Or Upload Receipt Screenshot'}
                          </label>
                          <input
                            id="instapay-file"
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              setInstapayReceiptName(f ? f.name : '');
                            }}
                            className="w-full min-h-[48px] text-xs text-slate-700 file:me-3 file:py-2.5 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-slate-900 file:text-white cursor-pointer"
                          />
                          {instapayReceiptName && (
                            <p className="text-[11px] text-emerald-700 font-bold mt-1">
                              📎 {instapayReceiptName}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Option 5: Direct Bank Wire (When enabled by merchant) */}
              {storeProfile.bankTransferEnabled === true && (
                <div
                  className={`p-4 border-2 rounded-2xl transition ${
                    paymentMethod === 'bank_transfer'
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="bank_transfer"
                        checked={paymentMethod === 'bank_transfer'}
                        onChange={() => setPaymentMethod('bank_transfer')}
                        className="w-5 h-5 accent-slate-900"
                      />
                      <div>
                        <span className="font-extrabold text-sm text-slate-900 block">
                          🏛️{' '}
                          {isAr
                            ? 'التحويل البنكي المباشر (Bank Transfer)'
                            : 'Direct Bank Wire'}
                        </span>
                        <span className="text-xs text-slate-500">
                          {isAr
                            ? 'تحويل بنكي مباشر لحساب متجرنا مع إرفاق إشعار أو رقم العملية'
                            : 'Wire transfer directly to our bank account and attach deposit slip'}
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-900 text-xs font-extrabold shrink-0">
                      Bank Wire
                    </span>
                  </label>

                  {paymentMethod === 'bank_transfer' && (
                    <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                      {/* Merchant Custom Instructions */}
                      {storeProfile.bankInstructionsAr && (
                        <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-950 leading-relaxed">
                          <span className="font-bold block mb-0.5">ℹ️ {isAr ? 'تعليمات التحويل البنكي:' : 'Bank Transfer Instructions:'}</span>
                          {isAr ? storeProfile.bankInstructionsAr : (storeProfile.bankInstructionsEn || storeProfile.bankInstructionsAr)}
                        </div>
                      )}

                      <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="block text-[11px] font-bold text-blue-800">
                            {isAr ? 'بيانات الحساب البنكي للمتجر:' : 'Store Bank Account Details:'}
                          </span>
                          <p className="font-bold text-sm text-blue-950 mt-0.5">
                            {storeProfile.bankName || 'البنك التجاري الدولي (CIB)'}
                          </p>
                          {storeProfile.bankAccountHolder && (
                            <span className="block text-[11px] text-blue-850 mt-0.5">
                              {isAr ? `المستفيد: ${storeProfile.bankAccountHolder}` : `Beneficiary: ${storeProfile.bankAccountHolder}`}
                            </span>
                          )}
                          <strong className="font-mono text-sm text-blue-950 block mt-1" dir="ltr">
                            {storeProfile.bankIban || storeProfile.bankAccountNumber || 'EG000000000000000000000000000'}
                          </strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const toCopy = storeProfile.bankIban || storeProfile.bankAccountNumber || '';
                            if (toCopy && typeof navigator !== 'undefined' && navigator.clipboard) {
                              void navigator.clipboard.writeText(toCopy);
                            }
                            setCopiedBank(true);
                            setTimeout(() => setCopiedBank(false), 2000);
                          }}
                          className="min-h-[38px] px-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition"
                        >
                          {copiedBank ? (isAr ? '✓ تم النسخ' : '✓ Copied') : (isAr ? 'نسخ الآيبان / الحساب' : 'Copy IBAN')}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="bank-ref" className="block text-xs font-bold text-slate-700 mb-1">
                            {isAr ? 'رقم الإشعار / مرجع الحوالة' : 'Bank Slip Reference Number'}
                          </label>
                          <input
                            id="bank-ref"
                            type="text"
                            dir="ltr"
                            value={bankReference}
                            onChange={(e) => setBankReference(e.target.value)}
                            placeholder="REF-994820"
                            className={`w-full min-h-[48px] px-3.5 bg-white border border-slate-300 text-sm font-mono ${buttonRadiusClass}`}
                          />
                        </div>

                        <div>
                          <label htmlFor="bank-file" className="block text-xs font-bold text-slate-700 mb-1">
                            {isAr ? 'رفع إشعار أو صورة الحوالة' : 'Upload Bank Transfer Slip'}
                          </label>
                          <input
                            id="bank-file"
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              setBankReceiptName(f ? f.name : '');
                            }}
                            className="w-full min-h-[48px] text-xs text-slate-700 file:me-3 file:py-2.5 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-slate-900 file:text-white cursor-pointer"
                          />
                          {bankReceiptName && (
                            <p className="text-[11px] text-emerald-700 font-bold mt-1">
                              📎 {bankReceiptName}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* 4. Explicit WhatsApp Order Updates & Marketing Opt-In (FR-WAP-013) */}
          <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">
              💬 {isAr ? 'تحديثات واتساب والموافقة الصريحة' : 'WhatsApp Updates & Preferences'}
            </h2>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={whatsappUpdatesConsent}
                onChange={(e) => setWhatsappUpdatesConsent(e.target.checked)}
                className="mt-1 w-5 h-5 rounded accent-emerald-600 shrink-0"
              />
              <span className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {isAr
                  ? 'أوافق على استلام إشعارات تأكيد الطلب وحالة الشحن ورابط تتبع بوسطة عبر واتساب.'
                  : 'Send me automated order confirmation and live Bosta shipment tracking updates on WhatsApp.'}
              </span>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={whatsappMarketingConsent}
                onChange={(e) => setWhatsappMarketingConsent(e.target.checked)}
                className="mt-1 w-5 h-5 rounded accent-emerald-600 shrink-0"
              />
              <span className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {isAr
                  ? 'أوافق صراحةً على استلام العروض وكوبونات الخصم الموسمية عبر واتساب (يمكنك الإلغاء في أي وقت بإرسال كلمة "إيقاف" وفق قانون ١٥١/٢٠٢٠).'
                  : 'I explicitly opt in to receive exclusive promotional offers via WhatsApp (reply STOP anytime per PDPL 151/2020).'}
              </span>
            </label>
          </section>
        </div>

        {/* Right / End Column: Sticky Itemized Summary in EGP */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5 text-start sticky top-28">
          <h2 className="text-lg font-extrabold text-slate-900">
            {isAr ? 'ملخص الطلب التفصيلي (ج.م)' : 'Itemized Order Summary (EGP)'}
          </h2>

          {/* Line Items */}
          <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto pe-1">
            {cart.map((item) => (
              <li key={item.variantId} className="py-3 flex items-center gap-3">
                <img
                  src={item.imageUrl}
                  alt={isAr ? item.titleAr : item.titleEn}
                  className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                    {isAr ? item.titleAr : item.titleEn}
                  </p>
                  <p className="text-xs text-slate-500">
                    {isAr ? item.variantLabelAr : item.variantLabelEn} × {item.quantity}
                  </p>
                </div>
                <span className="font-extrabold text-xs sm:text-sm text-slate-900 shrink-0">
                  {formatEgp(item.unitPricePiasters * item.quantity, locale)}
                </span>
              </li>
            ))}
          </ul>

          {/* Discount Code Input */}
          <div className="pt-2 border-t border-slate-100">
            <div className="flex gap-2">
              <label htmlFor="checkout-coupon" className="sr-only">
                {isAr ? 'كود الخصم' : 'Discount Code'}
              </label>
              <input
                id="checkout-coupon"
                type="text"
                dir="ltr"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="WELCOME10 / FREESHIP / EGP50"
                className={`flex-1 min-h-[48px] px-3.5 border border-slate-300 text-xs sm:text-sm font-mono uppercase ${buttonRadiusClass}`}
              />
              <button
                type="button"
                onClick={() => {
                  const res = applyDiscountCode(couponInput);
                  setCouponFeedback(isAr ? res.messageAr : res.messageEn);
                }}
                className={`min-h-[48px] px-4 bg-slate-900 text-white font-bold text-xs sm:text-sm ${buttonRadiusClass}`}
              >
                {isAr ? 'تطبيق' : 'Apply'}
              </button>
            </div>
            {couponFeedback && (
              <p className="text-xs font-bold text-emerald-700 mt-1.5">{couponFeedback}</p>
            )}
            {appliedDiscountCode && (
              <div className="mt-2 flex items-center justify-between text-xs bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                <span className="font-bold text-emerald-800">🏷️ {appliedDiscountCode}</span>
                <button
                  type="button"
                  onClick={() => {
                    removeDiscountCode();
                    setCouponInput('');
                    setCouponFeedback(null);
                  }}
                  className="text-rose-600 font-bold"
                >
                  {isAr ? 'إزالة' : 'Remove'}
                </button>
              </div>
            )}
          </div>

          {/* Itemized Financial Breakdown in EGP */}
          <dl className="space-y-2.5 pt-3 border-t border-slate-100 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <dt>{isAr ? 'المجموع الفرعي' : 'Subtotal'}</dt>
              <dd className="font-bold text-slate-900">
                {formatEgp(cartSubtotalPiasters, locale)}
              </dd>
            </div>

            {(itemDiscountPiasters > 0 || shippingDiscountPiasters > 0) && (
              <div className="flex items-center justify-between text-emerald-700 font-bold">
                <dt>
                  {isAr ? `الخصم (${appliedDiscountCode})` : `Discount (${appliedDiscountCode})`}
                </dt>
                <dd>− {formatEgp(itemDiscountPiasters + shippingDiscountPiasters, locale)}</dd>
              </div>
            )}

            <div className="flex items-center justify-between text-slate-600">
              <dt>
                {isAr
                  ? `رسوم الشحن (${selectedGov.nameAr})`
                  : `Shipping (${selectedGov.nameEn})`}
              </dt>
              <dd className="font-bold text-slate-900">
                {finalShippingPiasters === 0
                  ? isAr
                    ? 'مجاني'
                    : 'FREE'
                  : formatEgp(finalShippingPiasters, locale)}
              </dd>
            </div>

            {codFeePiasters > 0 && (
              <div className="flex items-center justify-between text-slate-600">
                <dt>{isAr ? 'رسوم الدفع عند الاستلام (COD)' : 'Cash on Delivery Fee'}</dt>
                <dd className="font-bold text-slate-900">{formatEgp(codFeePiasters, locale)}</dd>
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-slate-500">
              <dt>
                {isAr
                  ? `ضريبة القيمة المضافة (${storeProfile.vatRatePercent}٪ مشمولة)`
                  : `Egyptian VAT (${storeProfile.vatRatePercent}% included)`}
              </dt>
              <dd>{formatEgp(vatBreakdown.vatPiasters, locale)}</dd>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between">
              <dt className="font-extrabold text-base sm:text-lg text-slate-950">
                {isAr ? 'الإجمالي النهائي المطلوب' : 'Grand Total'}
              </dt>
              <dd className="font-extrabold text-xl sm:text-2xl text-slate-950">
                {formatEgp(grandTotalPiasters, locale)}
              </dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full min-h-[56px] px-6 text-white font-extrabold text-base shadow-lg hover:opacity-95 disabled:opacity-60 transition ${buttonRadiusClass}`}
            style={{ backgroundColor: activeTheme.defaultAccentColor }}
          >
            {isSubmitting
              ? isAr
                ? 'جاري تسجيل الطلب...'
                : 'Placing Order...'
              : paymentMethod === 'card'
                ? isAr
                  ? `🔒 الدفع الآمن بالبطاقة (${formatEgp(grandTotalPiasters, 'ar')})`
                  : `🔒 Pay Securely with Card (${formatEgp(grandTotalPiasters, 'en')})`
                : isAr
                  ? `✓ تأكيد الطلب الآن (${formatEgp(grandTotalPiasters, 'ar')})`
                  : `✓ Place Order Now (${formatEgp(grandTotalPiasters, 'en')})`}
          </button>

          <div className="text-[11px] text-slate-500 text-center space-y-1">
            <p>
              🔒{' '}
              {isAr
                ? 'بياناتك محمية بتشفير TLS وفق قانون حماية البيانات الشخصية المصري ١٥١/٢٠٢٠.'
                : 'TLS-encrypted checkout compliant with Egypt PDPL Law 151/2020.'}
            </p>
          </div>
        </aside>
      </form>

      {/* 3-D Secure Hosted Checkout Simulation Modal (FR-PAY-005) */}
      {secure3dsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="3-D Secure Verification"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-7 shadow-2xl text-start space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-extrabold uppercase text-blue-700">
                  {isAr ? 'البنك المركزي المصري • 3-D Secure 2.0' : 'Payment Gateway • 3-D Secure 2.0'}
                </span>
                <h3 className="font-extrabold text-lg text-slate-900">
                  {isAr ? 'تأكيد الدفع بالبطاقة البنكية / ميزة' : 'Card / Meeza 3-D Secure Authentication'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSecure3dsOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
              <p>
                <strong>{isAr ? 'المتجر:' : 'Merchant:'}</strong>{' '}
                {isAr ? storeProfile.nameAr : storeProfile.nameEn}
              </p>
              <p>
                <strong>{isAr ? 'المبلغ:' : 'Amount:'}</strong>{' '}
                {formatEgp(grandTotalPiasters, locale)}
              </p>
              <p className="text-[11px] text-blue-700">
                {isAr
                  ? 'محاكاة بوابة الدفع الآمن — أدخل رمز التحقق البنكي التجريبي (123456) لإتمام الدفع.'
                  : '3DS Simulation — Enter demo bank OTP (123456) to authorize payment.'}
              </p>
            </div>

            <div>
              <label htmlFor="secure-3ds-otp" className="block text-xs font-bold text-slate-700 mb-1">
                {isAr ? 'كود التحقق البنكي (OTP)' : 'Bank SMS OTP Code'}
              </label>
              <input
                id="secure-3ds-otp"
                type="text"
                dir="ltr"
                value={secure3dsOtp}
                onChange={(e) => setSecure3dsOtp(e.target.value)}
                className="w-full min-h-[48px] px-4 border border-slate-300 rounded-xl font-mono text-center text-lg tracking-widest"
              />
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                disabled={isSubmitting || secure3dsOtp.trim().length < 4}
                onClick={() => void finalizeOrderCreation()}
                className="flex-1 min-h-[50px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm shadow"
              >
                {isSubmitting
                  ? isAr
                    ? 'جاري التفويض...'
                    : 'Authorizing...'
                  : isAr
                    ? 'تأكيد وإتمام الدفع'
                    : 'Authorize & Pay'}
              </button>
              <button
                type="button"
                onClick={() => setSecure3dsOpen(false)}
                className="min-h-[50px] px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
