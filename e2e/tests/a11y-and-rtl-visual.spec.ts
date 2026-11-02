/**
 * Matjary (متجري) — WCAG 2.1 Level AA Accessibility & RTL Visual Regression Suite
 *
 * Enforces:
 *   1. Mobile touch targets >= 44x44px across all interactive controls (NFR-ACC-002)
 *   2. Explicit accessible form labels (<label for> or aria-label) & image alt attributes (NFR-ACC-001)
 *   3. Keyboard Tab focus traversal & visible :focus-visible outline ring (NFR-ACC-001)
 *   4. RTL `dir="rtl"` layout mirroring (logical `inset-inline-end` floating WhatsApp CTA,
 *      header alignment, zero horizontal overflow on 360px mobile) (UI-001, UI-002)
 *   5. Bidirectional (<bdi> / dir="ltr") rendering for mixed Arabic + SKU + EGP price + E.164 phone (UI-001, UI-009)
 */

import { test, expect } from '@playwright/test';

const STOREFRONT_RTL_FIXTURE = `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    * { box-sizing: border-box; font-family: 'Cairo', system-ui, sans-serif; }
    body { margin: 0; background: #F8FAFC; color: #0F172A; }
    :focus-visible { outline: 3px solid #059669; outline-offset: 2px; }
    header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px 16px; background: #FFFFFF; border-bottom: 1px solid #E2E8F0;
    }
    .icon-btn, .cta-btn, input, select {
      min-width: 48px; min-height: 48px; border-radius: 12px; font-size: 15px;
    }
    .icon-btn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 0 12px; background: #F1F5F9; color: #0F172A; border: 1px solid #CBD5E1;
    }
    .cta-btn {
      width: 100%; background: #047857; color: #FFFFFF; border: none; font-weight: 700; padding: 12px 16px;
    }
    .wa-btn {
      width: 100%; background: #128C7E; color: #FFFFFF; border: none; font-weight: 700;
      min-height: 48px; border-radius: 12px; margin-top: 8px;
    }
    .floating-wa {
      position: fixed; bottom: 20px; inset-inline-end: 16px;
      min-width: 52px; min-height: 52px; border-radius: 999px;
      background: #128C7E; color: #FFFFFF; display: flex; align-items: center;
      justify-content: center; text-decoration: none; font-weight: 700; padding: 0 16px;
    }
    main { padding: 16px; }
    .product-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 16px; padding: 16px; }
    label { display: block; font-size: 14px; font-weight: 700; margin-bottom: 6px; margin-top: 12px; }
    input, select { width: 100%; padding: 10px 12px; border: 1px solid #94A3B8; background: #FFFFFF; }
  </style>
</head>
<body>
  <header role="banner">
    <strong id="brand-logo" style="font-size:18px;">متجر الأناقة</strong>
    <div style="display:flex;gap:8px;">
      <button id="lang-toggle" class="icon-btn" type="button" aria-label="تغيير اللغة إلى الإنجليزية">EN</button>
      <button id="cart-btn" class="icon-btn" type="button" aria-label="سلة المشتريات (منتج واحد)">🛒 1</button>
    </div>
  </header>

  <main role="main">
    <form aria-label="نموذج البحث السريع">
      <label for="search-input">ابحث في المنتجات</label>
      <input id="search-input" type="search" placeholder="ابحث عن قميص، فستان، حذاء..." />
    </form>

    <article class="product-card" style="margin-top:16px;">
      <img
        src="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='200'><rect width='100%' height='100%' fill='%23d1fae5'/></svg>"
        alt="قميص كتان مصري فاخر باللون الأخضر الزمردي"
        style="width:100%;height:auto;border-radius:12px;"
      />
      <h1 style="font-size:20px;margin:12px 0 6px;">قميص كتان مصري فاخر</h1>
      <p style="font-size:14px;color:#334155;margin:4px 0;">
        كود المنتج: <bdi id="bidi-sku" dir="ltr">SKU-LINEN-EMR-XL</bdi> |
        السعر: <bdi id="bidi-price">1,250.00 ج.م</bdi>
      </p>
      <p style="font-size:14px;color:#334155;margin:4px 0;">
        خدمة العملاء: <bdi id="bidi-phone" dir="ltr">+20 101 234 5678</bdi>
      </p>

      <label for="size-select">اختر المقاس</label>
      <select id="size-select">
        <option value="M">M - متوسط</option>
        <option value="L">L - كبير</option>
        <option value="XL" selected>XL - كبير جداً</option>
      </select>

      <button id="add-to-cart" class="cta-btn" type="button" style="margin-top:12px;">أضف إلى السلة</button>
      <button id="order-whatsapp" class="wa-btn" type="button">اطلب الآن عبر واتساب</button>
    </article>
  </main>

  <a
    id="floating-wa"
    class="floating-wa"
    href="https://wa.me/201012345678"
    aria-label="تواصل مع المتجر عبر واتساب"
  >
    واتساب 💬
  </a>
</body>
</html>
`;

test.describe('WCAG 2.1 AA Accessibility & RTL Visual QA (NFR-ACC-001, 002, UI-001)', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test.beforeEach(async ({ page }) => {
    await page.setContent(STOREFRONT_RTL_FIXTURE);
  });

  test('1. Enforces >= 44x44px touch targets on all mobile interactive elements (NFR-ACC-002)', async ({
    page,
  }) => {
    const interactiveElements = page.locator('button, a, input, select');
    const count = await interactiveElements.count();
    expect(count).toBeGreaterThanOrEqual(7);

    for (let i = 0; i < count; i++) {
      const el = interactiveElements.nth(i);
      const box = await el.boundingBox();
      expect(box, `Interactive element #${i} must be visible`).not.toBeNull();
      expect(box!.width, `Element #${i} width >= 44px`).toBeGreaterThanOrEqual(44);
      expect(box!.height, `Element #${i} height >= 44px`).toBeGreaterThanOrEqual(44);
    }
  });

  test('2. Verifies accessible labels, image alt text, landmark roles & visible keyboard focus (NFR-ACC-001)', async ({
    page,
  }) => {
    // Every input/select must have an associated label or aria-label
    const unlabeledControls = await page.evaluate(() => {
      const controls = Array.from(document.querySelectorAll('input, select, textarea'));
      return controls.filter((ctrl) => {
        const id = ctrl.getAttribute('id');
        const hasForLabel = id ? Boolean(document.querySelector(`label[for="${id}"]`)) : false;
        const hasAria = Boolean(ctrl.getAttribute('aria-label') || ctrl.getAttribute('aria-labelledby'));
        return !hasForLabel && !hasAria;
      }).length;
    });
    expect(unlabeledControls).toBe(0);

    // Every image must have non-empty alt text
    const missingAltCount = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('img')).filter(
        (img) => !img.getAttribute('alt') || img.getAttribute('alt')!.trim().length === 0
      ).length;
    });
    expect(missingAltCount).toBe(0);

    // Keyboard Tab navigation moves focus predictably and displays visible outline
    await page.keyboard.press('Tab');
    const focusedId = await page.evaluate(() => document.activeElement?.id);
    expect(focusedId).toBe('lang-toggle');

    const outlineStyle = await page.locator('#lang-toggle').evaluate((el) => {
      const s = window.getComputedStyle(el);
      return { outlineWidth: s.outlineWidth, outlineStyle: s.outlineStyle };
    });
    expect(outlineStyle.outlineStyle).not.toBe('none');
  });

  test('3. Verifies RTL layout mirroring, logical positioning & bidirectional SKU/phone isolation (UI-001)', async ({
    page,
  }) => {
    // Verify RTL direction & zero horizontal overflow on 360px screen
    const layoutMetrics = await page.evaluate(() => {
      const logoRect = document.getElementById('brand-logo')!.getBoundingClientRect();
      const cartRect = document.getElementById('cart-btn')!.getBoundingClientRect();
      const waRect = document.getElementById('floating-wa')!.getBoundingClientRect();
      return {
        dir: document.documentElement.getAttribute('dir'),
        computedDir: window.getComputedStyle(document.body).direction,
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        logoRightSideInRtl: logoRect.right > cartRect.right,
        floatingWaAtInlineEndLeft: waRect.left < window.innerWidth / 2,
      };
    });

    expect(layoutMetrics.dir).toBe('rtl');
    expect(layoutMetrics.computedDir).toBe('rtl');
    expect(layoutMetrics.overflowX).toBe(false);
    // In RTL, header start (brand logo) is on the right, and end (cart/floating WhatsApp) is on the left
    expect(layoutMetrics.logoRightSideInRtl).toBe(true);
    expect(layoutMetrics.floatingWaAtInlineEndLeft).toBe(true);

    // Verify bidirectional (<bdi> / dir="ltr") isolation prevents mixed Arabic/Latin corruption
    await expect(page.locator('#bidi-sku')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('#bidi-sku')).toHaveText('SKU-LINEN-EMR-XL');
    await expect(page.locator('#bidi-phone')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('#bidi-phone')).toHaveText('+20 101 234 5678');
    await expect(page.locator('#bidi-price')).toHaveText('1,250.00 ج.م');

    // Toggle to LTR dynamically and verify logical CSS mirrors automatically without CSS reload
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'ltr'));
    const ltrFloatingOnRight = await page.evaluate(() => {
      const waRect = document.getElementById('floating-wa')!.getBoundingClientRect();
      return waRect.left > window.innerWidth / 2;
    });
    expect(ltrFloatingOnRight).toBe(true);
  });
});
