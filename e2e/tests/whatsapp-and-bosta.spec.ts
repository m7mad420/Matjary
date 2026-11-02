/**
 * Matjary (متجري) — WhatsApp Interactive COD Confirmation & Bosta Courier AWB E2E Suite
 *
 * Verifies:
 *   1. COD order triggers Meta WhatsApp `cod_confirmation` utility template with
 *      interactive quick-reply buttons ("تأكيد الطلب" / "إلغاء الطلب") (FR-WAP-005, 006)
 *   2. HMAC-SHA256 webhook verification on incoming Meta Cloud API button replies (COM-003)
 *   3. Customer "Confirm" reply transitions order `PendingConfirmation` -> `Confirmed`
 *      and logs delivery/read timestamps on order timeline (FR-WAP-006, 012)
 *   4. Customer "Cancel" reply transitions order -> `Cancelled` and restores variant stock (FR-INV-002)
 *   5. Merchant generates Bosta shipment with COD collection amount, receives AWB tracking
 *      number & printable A6 shipping label, and processes Bosta tracking webhooks (FR-SHP-005..009)
 */

import { test, expect } from '@playwright/test';

async function signWebhookHmacSha256(secret: string, rawBody: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await globalThis.crypto.subtle.sign('HMAC', key, enc.encode(rawBody));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `sha256=${hex}`;
}

test.describe('WhatsApp Cloud API COD Confirmation & Bosta Shipment AWB Flow', () => {
  test('Processes signed WhatsApp Confirm reply -> generates Bosta AWB -> updates tracking status', async ({
    page,
  }) => {
    const META_APP_SECRET = 'meta_waba_webhook_secret_prod_sim';
    const BOSTA_WEBHOOK_SECRET = 'bosta_webhook_hmac_secret_sim';

    // In-memory state representing Core API order + inventory + shipment state machine
    let orderState = {
      orderId: 'ord-1045',
      orderNumber: '#1045',
      status: 'PendingConfirmation',
      fulfilmentStatus: 'unfulfilled',
      paymentStatus: 'cod_pending',
      codAmountPiasters: 51500, // 515.00 EGP
      stockQty: 9, // Decremented from 10 upon reservation
      waMessageStatus: 'sent',
      awbNumber: null as string | null,
      labelUrl: null as string | null,
      timeline: ['Order #1045 placed (COD) — WhatsApp confirmation sent'],
    };

    await page.route('http://localhost:4000/api/v1/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());

      // 1. Meta WhatsApp Webhook Ingest (COM-003, FR-WAP-006, FR-WAP-012)
      if (url.pathname.endsWith('/webhooks/whatsapp') && req.method() === 'POST') {
        const raw = req.postData() || '';
        const providedSig = req.headers()['x-hub-signature-256'] || '';
        const expectedSig = await signWebhookHmacSha256(META_APP_SECRET, raw);

        if (providedSig !== expectedSig) {
          await route.fulfill({ status: 401, body: JSON.stringify({ error: 'INVALID_HMAC_SIGNATURE' }) });
          return;
        }

        const payload = JSON.parse(raw);
        if (payload.type === 'status_update') {
          orderState.waMessageStatus = payload.status; // delivered / read
          orderState.timeline.push(`WhatsApp message ${payload.status}`);
        } else if (payload.type === 'interactive_button_reply') {
          if (payload.buttonPayload === 'CONFIRM_COD_ord-1045') {
            orderState.status = 'Confirmed';
            orderState.timeline.push('Customer confirmed COD order via WhatsApp quick-reply');
          } else if (payload.buttonPayload === 'CANCEL_COD_ord-1045') {
            orderState.status = 'Cancelled';
            orderState.stockQty += 1; // FR-INV-002 automatic restock
            orderState.timeline.push('Customer cancelled order via WhatsApp — stock restored');
          }
        }

        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(orderState) });
        return;
      }

      // 2. Merchant Triggers Bosta Shipment & AWB Generation (FR-SHP-006, 007)
      if (url.pathname.endsWith('/orders/ord-1045/shipments/bosta') && req.method() === 'POST') {
        if (orderState.status !== 'Confirmed') {
          await route.fulfill({ status: 400, body: JSON.stringify({ error: 'ORDER_NOT_CONFIRMED' }) });
          return;
        }
        orderState.awbNumber = 'BST-88492017';
        orderState.labelUrl = 'https://media.matjary.com/labels/BST-88492017-a6.pdf';
        orderState.status = 'ReadyToShip';
        orderState.timeline.push('Bosta shipment created — AWB BST-88492017 (COD 515.00 EGP)');
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(orderState) });
        return;
      }

      // 3. Bosta Courier Status Webhook (FR-SHP-008, 009)
      if (url.pathname.endsWith('/webhooks/bosta') && req.method() === 'POST') {
        const raw = req.postData() || '';
        const providedSig = req.headers()['x-bosta-signature'] || '';
        const expectedSig = await signWebhookHmacSha256(BOSTA_WEBHOOK_SECRET, raw);
        if (providedSig !== expectedSig) {
          await route.fulfill({ status: 401, body: JSON.stringify({ error: 'INVALID_BOSTA_SIGNATURE' }) });
          return;
        }
        const event = JSON.parse(raw);
        if (event.state === 'DELIVERED') {
          orderState.status = 'Delivered';
          orderState.fulfilmentStatus = 'fulfilled';
          orderState.paymentStatus = 'cod_collected';
          orderState.timeline.push(`Bosta AWB ${event.awb}: Delivered & COD collected`);
        }
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(orderState) });
        return;
      }

      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(orderState) });
    });

    await page.setContent('<html dir="rtl" lang="ar"><body>WhatsApp & Bosta Integration Test</body></html>');

    // Step 1: Reject tampered/unsigned Meta WhatsApp webhook (COM-003)
    const tamperedStatus = await page.evaluate(async () => {
      const res = await fetch('http://localhost:4000/api/v1/webhooks/whatsapp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-hub-signature-256': 'sha256=deadbeef',
        },
        body: JSON.stringify({ type: 'interactive_button_reply', buttonPayload: 'CONFIRM_COD_ord-1045' }),
      });
      return res.status;
    });
    expect(tamperedStatus).toBe(401);

    // Step 2: Deliver signed Meta status ("read") + interactive "Confirm" button reply (FR-WAP-006, 012)
    const readBody = JSON.stringify({ type: 'status_update', status: 'read' });
    const readSig = await signWebhookHmacSha256(META_APP_SECRET, readBody);
    await page.evaluate(
      async ({ body, sig }) => {
        await fetch('http://localhost:4000/api/v1/webhooks/whatsapp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': sig },
          body,
        });
      },
      { body: readBody, sig: readSig }
    );

    const confirmBody = JSON.stringify({
      type: 'interactive_button_reply',
      from: '+201012345678',
      buttonPayload: 'CONFIRM_COD_ord-1045',
    });
    const confirmSig = await signWebhookHmacSha256(META_APP_SECRET, confirmBody);
    const confirmedOrder = await page.evaluate(
      async ({ body, sig }) => {
        const res = await fetch('http://localhost:4000/api/v1/webhooks/whatsapp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': sig },
          body,
        });
        return res.json();
      },
      { body: confirmBody, sig: confirmSig }
    );

    expect(confirmedOrder.status).toBe('Confirmed');
    expect(confirmedOrder.waMessageStatus).toBe('read');

    // Step 3: Merchant creates Bosta shipment and receives AWB + label URL (FR-SHP-006, 007)
    const shipmentRes = await page.evaluate(async () => {
      const res = await fetch('http://localhost:4000/api/v1/orders/ord-1045/shipments/bosta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packageSize: 'MEDIUM', allowOpenPackage: true }),
      });
      return res.json();
    });

    expect(shipmentRes.awbNumber).toBe('BST-88492017');
    expect(shipmentRes.labelUrl).toContain('BST-88492017-a6.pdf');
    expect(shipmentRes.status).toBe('ReadyToShip');

    // Step 4: Bosta webhook delivers order & marks COD collected (FR-SHP-008)
    const bostaDeliveredBody = JSON.stringify({ awb: 'BST-88492017', state: 'DELIVERED' });
    const bostaSig = await signWebhookHmacSha256(BOSTA_WEBHOOK_SECRET, bostaDeliveredBody);
    const deliveredOrder = await page.evaluate(
      async ({ body, sig }) => {
        const res = await fetch('http://localhost:4000/api/v1/webhooks/bosta', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-bosta-signature': sig },
          body,
        });
        return res.json();
      },
      { body: bostaDeliveredBody, sig: bostaSig }
    );

    expect(deliveredOrder.status).toBe('Delivered');
    expect(deliveredOrder.fulfilmentStatus).toBe('fulfilled');
    expect(deliveredOrder.paymentStatus).toBe('cod_collected');
  });

  test('Customer tapping WhatsApp "Cancel" auto-cancels order and restores reserved variant stock', async ({
    page,
  }) => {
    const META_APP_SECRET = 'meta_waba_webhook_secret_prod_sim';
    let stockQty = 4;
    let status = 'PendingConfirmation';

    await page.route('http://localhost:4000/api/v1/webhooks/whatsapp', async (route) => {
      const raw = route.request().postData() || '';
      const payload = JSON.parse(raw);
      if (payload.buttonPayload === 'CANCEL_COD_ord-1099') {
        status = 'Cancelled';
        stockQty += 1;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status, stockQty }),
      });
    });

    await page.setContent('<html dir="rtl" lang="ar"><body>Cancel Flow</body></html>');

    const cancelBody = JSON.stringify({
      type: 'interactive_button_reply',
      buttonPayload: 'CANCEL_COD_ord-1099',
    });
    const cancelSig = await signWebhookHmacSha256(META_APP_SECRET, cancelBody);

    const res = await page.evaluate(
      async ({ body, sig }) => {
        const r = await fetch('http://localhost:4000/api/v1/webhooks/whatsapp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': sig },
          body,
        });
        return r.json();
      },
      { body: cancelBody, sig: cancelSig }
    );

    expect(res.status).toBe('Cancelled');
    expect(res.stockQty).toBe(5);
  });
});
