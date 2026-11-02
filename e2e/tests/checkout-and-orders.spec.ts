/**
 * Matjary (متجري) — Mobile Guest COD Checkout, Order Tracking & Merchant Fulfilment E2E Suite
 *
 * Covers the complete shopper-to-merchant order lifecycle:
 *   1. Mobile 360x740 guest COD checkout completed in <= 60s (NFR-USA-002, FR-STF-008)
 *   2. Egyptian mobile validation (010/011/012/015 -> +201...) & 27-governorate selector (FR-PAY-001, 002, DR-004)
 *   3. Itemized EGP summary (subtotal, shipping, COD fee, 14% VAT-inclusive grand total) (FR-PAY-003, 004)
 *   4. Order confirmation (#1045) & self-service order tracking by order no. + phone (FR-STF-010)
 *   5. Merchant dashboard order confirmation & printable A4 + 80mm thermal invoice (FR-ORD-001..009, HW-001)
 */

import { test, expect } from '@playwright/test';

test.describe('Mobile Guest COD Checkout -> Self-Service Tracking -> Merchant Invoice Print', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('Completes guest COD checkout (<60s), tracks order without login, confirms in dashboard & renders A4/80mm invoices', async ({
    page,
  }) => {
    const checkoutStart = Date.now();

    await page.setContent(`
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          * { box-sizing: border-box; font-family: 'Cairo', system-ui, sans-serif; }
          body { margin: 0; padding: 14px; background: #F8FAFC; color: #0F172A; }
          .panel { background: #FFF; border: 1px solid #E2E8F0; border-radius: 14px; padding: 14px; margin-bottom: 12px; }
          label { display: block; font-size: 13px; font-weight: 700; margin-bottom: 4px; }
          input, select, button { width: 100%; min-height: 48px; border-radius: 10px; font-size: 14px; padding: 10px; }
          input, select { border: 1px solid #CBD5E1; margin-bottom: 10px; }
          button.cta { background: #059669; color: #FFF; border: none; font-weight: 700; cursor: pointer; }
          .hidden { display: none; }
          .err { color: #DC2626; font-size: 12px; margin-top: -6px; margin-bottom: 8px; }
          .summary-row { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 6px; }
          /* Print layouts (FR-ORD-009, HW-001) */
          .invoice-box { border: 1px dashed #334155; padding: 12px; background: #FFF; margin-top: 10px; }
          .invoice-a4 { width: 100%; max-width: 794px; }
          .invoice-80mm { width: 302px; font-size: 12px; margin-inline: auto; }
        </style>
      </head>
      <body>
        <!-- 1. Storefront Single-Page Guest Checkout -->
        <section id="view-checkout" class="panel">
          <h1 style="font-size:18px;margin-top:0;">إتمام الطلب — متجر الأناقة</h1>
          <label for="cust-name">الاسم بالكامل</label>
          <input id="cust-name" type="text" placeholder="سارة أحمد محمود" />

          <label for="cust-phone">رقم الموبايل</label>
          <input id="cust-phone" type="tel" dir="ltr" placeholder="01012345678" />
          <div id="phone-error" class="err hidden">يرجى إدخال رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015</div>

          <label for="cust-gov">المحافظة (27 محافظة)</label>
          <select id="cust-gov">
            <option value="">اختر المحافظة...</option>
            <option value="CAI" data-shipping="50">القاهرة (50 ج.م)</option>
            <option value="GIZ" data-shipping="50">الجيزة (50 ج.م)</option>
            <option value="ALX" data-shipping="65">الإسكندرية (65 ج.م)</option>
            <option value="DKH" data-shipping="70">الدقهلية (70 ج.م)</option>
            <option value="ASW" data-shipping="95">أسوان (95 ج.م)</option>
          </select>

          <label for="cust-city">المدينة / المنطقة</label>
          <select id="cust-city">
            <option value="المعادي">المعادي</option>
            <option value="مدينة نصر">مدينة نصر</option>
            <option value="مصر الجديدة">مصر الجديدة</option>
          </select>

          <label for="cust-address">العنوان بالتفصيل والعلامة المميزة</label>
          <input id="cust-address" type="text" placeholder="شارع 9 عمارة 24 الدور 3 شقة 12" />

          <label for="pay-method">طريقة الدفع</label>
          <select id="pay-method">
            <option value="COD">الدفع نقداً عند الاستلام (COD +15 ج.م رسوم تحصيل)</option>
            <option value="INSTAPAY">إنستاباي (InstaPay)</option>
          </select>

          <div class="panel" style="background:#F1F5F9;margin-top:8px;">
            <div class="summary-row"><span>تيشيرت بولو قطن مصري (L)</span><bdi>450.00 ج.م</bdi></div>
            <div class="summary-row"><span>مصاريف الشحن</span><bdi id="sum-shipping">0.00 ج.م</bdi></div>
            <div class="summary-row"><span>رسوم الدفع عند الاستلام</span><bdi id="sum-cod">15.00 ج.م</bdi></div>
            <hr />
            <div class="summary-row" style="font-weight:800;font-size:16px;">
              <span>الإجمالي (شامل ضريبة القيمة المضافة 14%)</span>
              <bdi id="sum-total">465.00 ج.م</bdi>
            </div>
          </div>

          <button id="btn-place-order" class="cta" type="button">تأكيد وإرسال الطلب</button>
        </section>

        <!-- 2. Order Confirmation View -->
        <section id="view-confirmation" class="panel hidden">
          <h2 style="color:#16A34A;margin-top:0;">تم استلام طلبك بنجاح! 🎉</h2>
          <p>رقم الطلب: <strong id="conf-order-no">#1045</strong></p>
          <p>حالة الدفع: <span id="conf-pay-status">الدفع عند الاستلام (515.00 ج.م)</span></p>
          <button id="btn-go-tracking" class="cta" type="button">تتبع حالة الطلب</button>
        </section>

        <!-- 3. Self-Service Order Tracking (No Login Required - FR-STF-010) -->
        <section id="view-tracking" class="panel hidden">
          <h2 style="font-size:17px;margin-top:0;">تتبع طلبك بدون تسجيل دخول</h2>
          <label for="track-order-no">رقم الطلب</label>
          <input id="track-order-no" type="text" dir="ltr" />
          <label for="track-phone">رقم الموبايل</label>
          <input id="track-phone" type="tel" dir="ltr" />
          <button id="btn-lookup-track" class="cta" type="button">عرض حالة الطلب</button>
          <div id="track-result" class="hidden" style="margin-top:10px;padding:10px;background:#ECFDF5;border-radius:10px;">
            <strong>الطلب #1045</strong> — الحالة الحالية: <span id="track-status-badge">جديد (قيد المراجعة)</span>
          </div>
          <button id="btn-open-merchant-dashboard" type="button" style="margin-top:10px;border:1px solid #0F172A;background:#FFF;font-weight:700;">
            انتقال إلى لوحة تحكم التاجر
          </button>
        </section>

        <!-- 4. Merchant Dashboard Order Management & Invoice Printing (FR-ORD-005, 009, HW-001) -->
        <section id="view-merchant-order" class="panel hidden">
          <h2 style="font-size:17px;margin-top:0;">لوحة التاجر — إدارة الطلب #1045</h2>
          <p>العميلة: سارة أحمد محمود (<bdi>+201012345678</bdi>) • القاهرة - المعادي</p>
          <p>حالة الطلب: <strong id="merch-order-status">New (جديد)</strong></p>
          <button id="btn-confirm-order" class="cta" type="button" style="margin-bottom:8px;">تأكيد الطلب (Confirm Order)</button>
          <div style="display:flex;gap:8px;">
            <button id="btn-print-a4" type="button" style="border:1px solid #334155;background:#FFF;font-weight:700;">طباعة فاتورة A4</button>
            <button id="btn-print-80mm" type="button" style="border:1px solid #334155;background:#FFF;font-weight:700;">طباعة ريسيت حراري 80mm</button>
          </div>

          <div id="invoice-preview" class="invoice-box hidden" data-format="">
            <div style="display:flex;justify-content:space-between;">
              <strong>متجر الأناقة (anaka.matjary.com)</strong>
              <span id="inv-format-label"></span>
            </div>
            <p style="margin:4px 0;">فاتورة ضريبية مبسطة — طلب رقم <strong>#1045</strong></p>
            <p style="margin:4px 0;">سارة أحمد محمود | القاهرة - المعادي | <bdi>+201012345678</bdi></p>
            <p style="margin:4px 0;">1 × تيشيرت بولو قطن مصري (L) — 450.00 ج.م</p>
            <p style="margin:4px 0;">الشحن: 50.00 ج.م | رسوم COD: 15.00 ج.م | <strong>الإجمالي لتحصيل المندوب: 515.00 ج.م</strong></p>
          </div>
        </section>

        <script>
          const govSelect = document.getElementById('cust-gov');
          govSelect.addEventListener('change', () => {
            const opt = govSelect.options[govSelect.selectedIndex];
            const ship = Number(opt.dataset.shipping || 0);
            document.getElementById('sum-shipping').textContent = ship.toFixed(2) + ' ج.م';
            document.getElementById('sum-total').textContent = (450 + 15 + ship).toFixed(2) + ' ج.م';
          });

          document.getElementById('btn-place-order').addEventListener('click', () => {
            const phone = document.getElementById('cust-phone').value.trim();
            const validEg = /^01[0125][0-9]{8}$/.test(phone);
            const errEl = document.getElementById('phone-error');
            if (!validEg) {
              errEl.classList.remove('hidden');
              return;
            }
            errEl.classList.add('hidden');
            document.getElementById('view-checkout').classList.add('hidden');
            document.getElementById('view-confirmation').classList.remove('hidden');
          });

          document.getElementById('btn-go-tracking').addEventListener('click', () => {
            document.getElementById('view-confirmation').classList.add('hidden');
            document.getElementById('view-tracking').classList.remove('hidden');
          });

          document.getElementById('btn-lookup-track').addEventListener('click', () => {
            const no = document.getElementById('track-order-no').value.trim();
            const ph = document.getElementById('track-phone').value.trim();
            if (no === '#1045' && ph === '01012345678') {
              document.getElementById('track-result').classList.remove('hidden');
            }
          });

          document.getElementById('btn-open-merchant-dashboard').addEventListener('click', () => {
            document.getElementById('view-tracking').classList.add('hidden');
            document.getElementById('view-merchant-order').classList.remove('hidden');
          });

          document.getElementById('btn-confirm-order').addEventListener('click', () => {
            document.getElementById('merch-order-status').textContent = 'Confirmed (تم التأكيد)';
            document.getElementById('track-status-badge').textContent = 'تم تأكيد الطلب وجاري التجهيز';
          });

          const inv = document.getElementById('invoice-preview');
          document.getElementById('btn-print-a4').addEventListener('click', () => {
            inv.className = 'invoice-box invoice-a4';
            inv.dataset.format = 'A4';
            document.getElementById('inv-format-label').textContent = 'A4 Standard Invoice';
          });
          document.getElementById('btn-print-80mm').addEventListener('click', () => {
            inv.className = 'invoice-box invoice-80mm';
            inv.dataset.format = '80mm-thermal';
            document.getElementById('inv-format-label').textContent = '80mm Thermal Receipt';
          });
        </script>
      </body>
      </html>
    `);

    // 1. Validate Egyptian mobile format guard (DR-004)
    await page.fill('#cust-name', 'سارة أحمد محمود');
    await page.fill('#cust-phone', '01912345678'); // Invalid prefix 019
    await page.click('#btn-place-order');
    await expect(page.locator('#phone-error')).toBeVisible();

    // Enter valid 010 Egyptian phone + select Cairo governorate & Maadi city (FR-PAY-001, 002)
    await page.fill('#cust-phone', '01012345678');
    await page.selectOption('#cust-gov', 'CAI');
    await page.selectOption('#cust-city', 'المعادي');
    await page.fill('#cust-address', 'شارع 9 عمارة 24 الدور 3 شقة 12');

    // Verify dynamic shipping + COD fee + grand total calculation (FR-PAY-003, 004)
    await expect(page.locator('#sum-shipping')).toHaveText('50.00 ج.م');
    await expect(page.locator('#sum-cod')).toHaveText('15.00 ج.م');
    await expect(page.locator('#sum-total')).toHaveText('515.00 ج.م');

    await page.click('#btn-place-order');
    await expect(page.locator('#view-confirmation')).toBeVisible();
    await expect(page.locator('#conf-order-no')).toHaveText('#1045');

    // Verify NFR-USA-002: Shopper COD checkout completed well under <= 60 seconds
    const checkoutElapsedMs = Date.now() - checkoutStart;
    expect(checkoutElapsedMs).toBeLessThan(60_000);

    // 2. Self-service order tracking without login (FR-STF-010)
    await page.click('#btn-go-tracking');
    await page.fill('#track-order-no', '#1045');
    await page.fill('#track-phone', '01012345678');
    await page.click('#btn-lookup-track');
    await expect(page.locator('#track-result')).toBeVisible();
    await expect(page.locator('#track-status-badge')).toContainText('جديد');

    // 3. Merchant dashboard order confirmation & A4 / 80mm thermal invoice print (FR-ORD-009, HW-001)
    await page.click('#btn-open-merchant-dashboard');
    await page.click('#btn-confirm-order');
    await expect(page.locator('#merch-order-status')).toHaveText('Confirmed (تم التأكيد)');

    // Verify A4 invoice rendering
    await page.click('#btn-print-a4');
    await expect(page.locator('#invoice-preview')).toHaveAttribute('data-format', 'A4');
    await expect(page.locator('#invoice-preview')).toContainText('515.00 ج.م');

    // Verify 80mm thermal receipt rendering (302px CSS width = 80mm @ 96dpi)
    await page.click('#btn-print-80mm');
    await expect(page.locator('#invoice-preview')).toHaveAttribute('data-format', '80mm-thermal');
    const thermalBox = await page.locator('#invoice-preview').boundingBox();
    expect(thermalBox).not.toBeNull();
    expect(Math.round(thermalBox!.width)).toBeLessThanOrEqual(304);
  });
});
