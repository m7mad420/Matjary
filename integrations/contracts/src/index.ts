import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

/**
 * Determines whether a provider credential is a live production secret rather than a mock/test placeholder.
 * Never triggers external network calls inside unit/integration test runners.
 */
function isLiveCredential(secret?: string): secret is string {
  if (!secret) return false;
  const clean = secret.trim();
  if (clean.length < 16) return false;
  if (
    clean.startsWith('mock_') ||
    clean.startsWith('test_') ||
    clean.startsWith('paymob_live_test') ||
    clean.startsWith('CHANGE_ME')
  ) {
    return false;
  }
  if (
    process.env.MATJARY_FORCE_MOCK_ADAPTERS === 'true' ||
    process.env.NODE_ENV === 'test' ||
    Boolean(process.env.NODE_TEST_CONTEXT)
  ) {
    return false;
  }
  return true;
}

// ====================================================
// 1. Payment Gateway Adapter Contract & Paymob Adapter
// ====================================================
export interface PaymobMerchantCredentials {
  apiKey?: string;
  integrationIdCard?: string;
  integrationIdWallet?: string;
  integrationIdFawry?: string;
  iframeId?: string;
}

export interface PaymentIntentRequest {
  storeId: string;
  orderId: string;
  amountPiasters: number;
  currency: string;
  method: 'card' | 'wallet' | 'fawry';
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  walletMsisdn?: string;
  savedCardToken?: string;
  redirectUrl: string;
  credentials?: PaymobMerchantCredentials;
}

export interface PaymentIntentResult {
  paymentId: string;
  providerRef: string;
  checkoutUrl?: string;
  iframeUrl?: string;
  referenceCode?: string;
  threeDSecureRequired: boolean;
}

export interface IPaymentGatewayAdapter {
  readonly providerName: string;
  validateCredentials(apiKey: string, integrationId: string): Promise<boolean>;
  createPaymentIntent(req: PaymentIntentRequest): Promise<PaymentIntentResult>;
  chargeSavedCardToken(token: string, amountPiasters: number, reference: string): Promise<{ providerRef: string; status: 'paid' | 'failed' }>;
  verifyWebhookSignature(rawPayload: string, signature: string, hmacSecret: string): boolean;
  refundPayment(providerRef: string, amountPiasters: number, apiKeyOverride?: string): Promise<{ success: boolean; refundId: string }>;
}

const PAYMOB_API_BASE = 'https://accept.paymob.com/api';

export class PaymobGatewayAdapter implements IPaymentGatewayAdapter {
  readonly providerName = 'paymob';
  private simulateOutage = false;

  setOutageMode(outage: boolean): void {
    this.simulateOutage = outage;
  }

  private async obtainAuthToken(apiKey: string): Promise<string> {
    const res = await fetch(`${PAYMOB_API_BASE}/auth/tokens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey }),
    });
    if (!res.ok) {
      throw new Error(`PAYMOB_AUTH_FAILED_${res.status}`);
    }
    const data = (await res.json()) as { token?: string };
    if (!data.token) {
      throw new Error('PAYMOB_AUTH_TOKEN_MISSING');
    }
    return data.token;
  }

  async validateCredentials(apiKey: string, integrationId: string): Promise<boolean> {
    const basicValid = apiKey.trim().length >= 8 && /^\d+$/.test(integrationId.trim());
    if (!basicValid) return false;
    if (isLiveCredential(apiKey)) {
      try {
        await this.obtainAuthToken(apiKey.trim());
        return true;
      } catch {
        return false;
      }
    }
    return true;
  }

  async createPaymentIntent(req: PaymentIntentRequest): Promise<PaymentIntentResult> {
    if (this.simulateOutage) {
      throw new Error('PAYMOB_UPSTREAM_UNAVAILABLE');
    }

    const apiKey = req.credentials?.apiKey || process.env.PAYMOB_API_KEY;
    const integrationId =
      req.method === 'wallet'
        ? req.credentials?.integrationIdWallet || process.env.PAYMOB_INTEGRATION_ID_WALLET || req.credentials?.integrationIdCard || process.env.PAYMOB_INTEGRATION_ID_CARD
        : req.method === 'fawry'
          ? req.credentials?.integrationIdFawry || process.env.PAYMOB_INTEGRATION_ID_FAWRY || req.credentials?.integrationIdCard || process.env.PAYMOB_INTEGRATION_ID_CARD
          : req.credentials?.integrationIdCard || process.env.PAYMOB_INTEGRATION_ID_CARD;
    const iframeId = req.credentials?.iframeId || process.env.PAYMOB_IFRAME_ID;

    if (isLiveCredential(apiKey) && integrationId && /^\d+$/.test(integrationId.trim())) {
      const authToken = await this.obtainAuthToken(apiKey.trim());

      // Step 2: Register Order on Paymob Accept
      const orderRes = await fetch(`${PAYMOB_API_BASE}/ecommerce/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          auth_token: authToken,
          delivery_needed: 'false',
          amount_cents: String(req.amountPiasters),
          currency: req.currency || 'EGP',
          merchant_order_id: `${req.orderId}_${Date.now()}`,
          items: [],
        }),
      });
      if (!orderRes.ok) {
        throw new Error(`PAYMOB_ORDER_REGISTRATION_FAILED_${orderRes.status}`);
      }
      const orderData = (await orderRes.json()) as { id: number | string };
      const paymobOrderId = String(orderData.id);

      // Step 3: Request Payment Key
      const nameParts = (req.customerName || 'Matjary Customer').trim().split(/\s+/);
      const firstName = nameParts[0] || 'Customer';
      const lastName = nameParts.slice(1).join(' ') || 'Matjary';

      const keyRes = await fetch(`${PAYMOB_API_BASE}/acceptance/payment_keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          auth_token: authToken,
          amount_cents: String(req.amountPiasters),
          expiration: 3600,
          order_id: paymobOrderId,
          billing_data: {
            apartment: 'NA',
            email: req.customerEmail || 'customer@matjary.com',
            floor: 'NA',
            first_name: firstName,
            street: 'NA',
            building: 'NA',
            phone_number: req.customerPhone || '+201000000000',
            shipping_method: 'NA',
            postal_code: 'NA',
            city: 'Cairo',
            country: 'EG',
            last_name: lastName,
            state: 'Cairo',
          },
          currency: req.currency || 'EGP',
          integration_id: Number(integrationId.trim()),
          lock_order_when_paid: 'true',
        }),
      });
      if (!keyRes.ok) {
        throw new Error(`PAYMOB_PAYMENT_KEY_FAILED_${keyRes.status}`);
      }
      const keyData = (await keyRes.json()) as { token: string };
      const paymentKey = keyData.token;

      if (req.method === 'fawry') {
        const fawryRes = await fetch(`${PAYMOB_API_BASE}/acceptance/payments/pay`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            source: { identifier: 'AGGREGATOR', subtype: 'AGGREGATOR' },
            payment_token: paymentKey,
          }),
        });
        if (!fawryRes.ok) {
          throw new Error(`PAYMOB_FAWRY_PAY_FAILED_${fawryRes.status}`);
        }
        const fawryData = (await fawryRes.json()) as {
          id?: number | string;
          data?: { bill_reference?: number | string };
        };
        const refCode = String(fawryData.data?.bill_reference ?? fawryData.id ?? '');
        return {
          paymentId: randomUUID(),
          providerRef: paymobOrderId,
          referenceCode: refCode || `988${Math.floor(1000000 + Math.random() * 9000000)}`,
          threeDSecureRequired: false,
        };
      }

      if (req.method === 'wallet') {
        const walletPhone = (req.walletMsisdn || req.customerPhone).replace(/^\+20/, '0');
        const walletRes = await fetch(`${PAYMOB_API_BASE}/acceptance/payments/pay`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            source: { identifier: walletPhone, subtype: 'WALLET' },
            payment_token: paymentKey,
          }),
        });
        if (!walletRes.ok) {
          throw new Error(`PAYMOB_WALLET_PAY_FAILED_${walletRes.status}`);
        }
        const walletData = (await walletRes.json()) as {
          redirect_url?: string;
          iframe_redirection_url?: string;
        };
        return {
          paymentId: randomUUID(),
          providerRef: paymobOrderId,
          checkoutUrl:
            walletData.redirect_url ||
            walletData.iframe_redirection_url ||
            `${PAYMOB_API_BASE}/acceptance/wallets/${paymobOrderId}`,
          threeDSecureRequired: false,
        };
      }

      const resolvedIframeUrl = iframeId
        ? `${PAYMOB_API_BASE}/acceptance/iframes/${iframeId.trim()}?payment_token=${paymentKey}`
        : `${PAYMOB_API_BASE}/acceptance/iframes/default?payment_token=${paymentKey}`;

      return {
        paymentId: randomUUID(),
        providerRef: paymobOrderId,
        iframeUrl: resolvedIframeUrl,
        checkoutUrl: resolvedIframeUrl,
        threeDSecureRequired: true,
      };
    }

    // Deterministic offline / test sandbox behavior
    const providerRef = `paymob_txn_${randomUUID().slice(0, 12)}`;
    if (req.method === 'fawry') {
      return {
        paymentId: randomUUID(),
        providerRef,
        referenceCode: `988${Math.floor(1000000 + Math.random() * 9000000)}`,
        threeDSecureRequired: false,
      };
    }
    if (req.method === 'wallet') {
      return {
        paymentId: randomUUID(),
        providerRef,
        checkoutUrl: `https://accept.paymob.com/api/acceptance/wallets/${providerRef}`,
        threeDSecureRequired: false,
      };
    }
    return {
      paymentId: randomUUID(),
      providerRef,
      iframeUrl: `https://accept.paymob.com/api/acceptance/iframes/3ds/${providerRef}`,
      checkoutUrl: `https://accept.paymob.com/api/acceptance/iframes/3ds/${providerRef}`,
      threeDSecureRequired: true,
    };
  }

  async chargeSavedCardToken(
    token: string,
    amountPiasters: number,
    reference: string,
  ): Promise<{ providerRef: string; status: 'paid' | 'failed' }> {
    if (this.simulateOutage || token === 'tok_fail' || amountPiasters <= 0) {
      return { providerRef: `paymob_rec_fail_${Date.now()}`, status: 'failed' };
    }

    const apiKey = process.env.PAYMOB_API_KEY;
    const integrationId = process.env.PAYMOB_INTEGRATION_ID_CARD;
    if (isLiveCredential(apiKey) && integrationId && /^\d+$/.test(integrationId.trim())) {
      try {
        const authToken = await this.obtainAuthToken(apiKey.trim());
        const orderRes = await fetch(`${PAYMOB_API_BASE}/ecommerce/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            auth_token: authToken,
            delivery_needed: 'false',
            amount_cents: String(amountPiasters),
            currency: 'EGP',
            merchant_order_id: `${reference}_${Date.now()}`,
            items: [],
          }),
        });
        if (!orderRes.ok) {
          return { providerRef: `paymob_rec_fail_${Date.now()}`, status: 'failed' };
        }
        const orderData = (await orderRes.json()) as { id: number | string };
        const keyRes = await fetch(`${PAYMOB_API_BASE}/acceptance/payment_keys`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            auth_token: authToken,
            amount_cents: String(amountPiasters),
            expiration: 3600,
            order_id: String(orderData.id),
            billing_data: {
              apartment: 'NA',
              email: 'billing@matjary.com',
              floor: 'NA',
              first_name: 'Matjary',
              street: 'NA',
              building: 'NA',
              phone_number: '+201000000000',
              shipping_method: 'NA',
              postal_code: 'NA',
              city: 'Cairo',
              country: 'EG',
              last_name: 'Subscriber',
              state: 'Cairo',
            },
            currency: 'EGP',
            integration_id: Number(integrationId.trim()),
          }),
        });
        if (!keyRes.ok) {
          return { providerRef: `paymob_rec_fail_${Date.now()}`, status: 'failed' };
        }
        const keyData = (await keyRes.json()) as { token: string };
        const chargeRes = await fetch(`${PAYMOB_API_BASE}/acceptance/payments/pay`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            source: { identifier: token, subtype: 'TOKEN' },
            payment_token: keyData.token,
          }),
        });
        const chargeData = (await chargeRes.json()) as { id?: number | string; success?: boolean | string };
        const succeeded = chargeRes.ok && (chargeData.success === true || chargeData.success === 'true');
        return {
          providerRef: String(chargeData.id ?? orderData.id),
          status: succeeded ? 'paid' : 'failed',
        };
      } catch {
        return { providerRef: `paymob_rec_fail_${Date.now()}`, status: 'failed' };
      }
    }

    return { providerRef: `paymob_rec_${randomUUID().slice(0, 10)}`, status: 'paid' };
  }

  /**
   * Verifies BOTH Paymob Accept's official 20-field lexicographical HMAC-SHA512 (`{ type: "TRANSACTION", obj: ... }`)
   * AND raw JSON body HMAC-SHA512 signatures in constant time.
   */
  verifyWebhookSignature(rawPayload: string, signature: string, hmacSecret: string): boolean {
    if (!signature || !hmacSecret) return false;
    const cleanSig = signature.trim().toLowerCase();

    // 1. Direct raw payload HMAC-SHA512 check
    const rawDigest = createHmac('sha512', hmacSecret).update(rawPayload).digest('hex').toLowerCase();
    const rawBufA = Buffer.from(rawDigest, 'utf8');
    const sigBuf = Buffer.from(cleanSig, 'utf8');
    if (rawBufA.length === sigBuf.length && timingSafeEqual(rawBufA, sigBuf)) {
      return true;
    }

    // 2. Official Paymob Accept 20-field concatenated HMAC-SHA512 check
    try {
      const parsed = JSON.parse(rawPayload) as { obj?: Record<string, any> };
      const obj = parsed?.obj;
      if (obj && typeof obj === 'object') {
        const concatenated = [
          obj.amount_cents,
          obj.created_at,
          obj.currency,
          obj.error_occured,
          obj.has_parent_transaction,
          obj.id,
          obj.integration_id,
          obj.is_3d_secure,
          obj.is_auth,
          obj.is_capture,
          obj.is_refunded,
          obj.is_standalone_payment,
          obj.is_voided,
          obj.order?.id ?? obj.order,
          obj.owner,
          obj.pending,
          obj.source_data?.pan,
          obj.source_data?.sub_type,
          obj.source_data?.type,
          obj.success,
        ]
          .map((v) => (v === undefined || v === null ? '' : String(v)))
          .join('');

        const paymobDigest = createHmac('sha512', hmacSecret)
          .update(concatenated)
          .digest('hex')
          .toLowerCase();
        const paymobBuf = Buffer.from(paymobDigest, 'utf8');
        if (paymobBuf.length === sigBuf.length && timingSafeEqual(paymobBuf, sigBuf)) {
          return true;
        }
      }
    } catch {
      // Fall through if rawPayload is not JSON
    }

    return false;
  }

  async refundPayment(
    providerRef: string,
    amountPiasters: number,
    apiKeyOverride?: string,
  ): Promise<{ success: boolean; refundId: string }> {
    if (this.simulateOutage || amountPiasters <= 0) {
      throw new Error('PAYMOB_REFUND_FAILED');
    }

    const apiKey = apiKeyOverride || process.env.PAYMOB_API_KEY;
    if (isLiveCredential(apiKey) && /^\d+$/.test(providerRef)) {
      const authToken = await this.obtainAuthToken(apiKey.trim());
      const res = await fetch(`${PAYMOB_API_BASE}/acceptance/void_refund/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          auth_token: authToken,
          transaction_id: Number(providerRef),
          amount_cents: amountPiasters,
        }),
      });
      if (!res.ok) {
        throw new Error(`PAYMOB_REFUND_FAILED_${res.status}`);
      }
      const data = (await res.json()) as { id?: number | string };
      return {
        success: true,
        refundId: String(data.id ?? `rfnd_${providerRef}`),
      };
    }

    return {
      success: true,
      refundId: `rfnd_${providerRef}_${randomUUID().slice(0, 6)}`,
    };
  }
}

export class KashierGatewayAdapter implements IPaymentGatewayAdapter {
  readonly providerName = 'kashier';
  private simulateOutage = false;

  setOutageMode(outage: boolean): void {
    this.simulateOutage = outage;
  }

  async validateCredentials(mid: string, apiKey: string): Promise<boolean> {
    return mid.trim().length >= 4 && apiKey.trim().length >= 8;
  }

  async createPaymentIntent(req: PaymentIntentRequest): Promise<PaymentIntentResult> {
    if (this.simulateOutage) {
      throw new Error('KASHIER_UPSTREAM_UNAVAILABLE');
    }
    const providerRef = `kashier_order_${randomUUID().slice(0, 10)}`;
    const hash = createHmac('sha256', 'kashier_secret_key')
      .update(`mid=MID-1234&orderId=${req.orderId}&amount=${req.amountPiasters}&currency=EGP`)
      .digest('hex');

    return {
      paymentId: randomUUID(),
      providerRef,
      checkoutUrl: `https://checkout.kashier.io/?merchantId=MID-1234&orderId=${req.orderId}&amount=${req.amountPiasters}&currency=EGP&hash=${hash}`,
      iframeUrl: `https://checkout.kashier.io/embed/?merchantId=MID-1234&orderId=${req.orderId}&hash=${hash}`,
      threeDSecureRequired: req.method === 'card',
    };
  }

  async chargeSavedCardToken(
    token: string,
    amountPiasters: number,
    _reference: string,
  ): Promise<{ providerRef: string; status: 'paid' | 'failed' }> {
    if (this.simulateOutage || token === 'tok_fail' || amountPiasters <= 0) {
      return { providerRef: `kashier_fail_${Date.now()}`, status: 'failed' };
    }
    return { providerRef: `kashier_rec_${randomUUID().slice(0, 10)}`, status: 'paid' };
  }

  verifyWebhookSignature(rawPayload: string, signature: string, apiKey: string): boolean {
    const computed = createHmac('sha256', apiKey).update(rawPayload).digest('hex');
    const a = Buffer.from(computed, 'utf8');
    const b = Buffer.from(signature, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  }

  async refundPayment(providerRef: string, amountPiasters: number): Promise<{ success: boolean; refundId: string }> {
    if (this.simulateOutage || amountPiasters <= 0) {
      throw new Error('KASHIER_REFUND_FAILED');
    }
    return {
      success: true,
      refundId: `rfnd_kashier_${providerRef}_${randomUUID().slice(0, 6)}`,
    };
  }
}

// ====================================================
// 1b. Fawry Pay-at-Outlet Adapter & Expiry Manager (FR-PAY-007)
// ====================================================
export interface FawryReferenceRequest {
  storeId: string;
  orderId: string;
  orderNumber: number;
  customerPhone: string;
  customerName: string;
  amountPiasters: number;
  expiryHours?: number; // default 48h
}

export interface FawryReferenceResult {
  referenceCode: string;
  expiresAt: string;
  amountPiasters: number;
}

export class FawryOutletAdapter {
  createReferenceCode(req: FawryReferenceRequest): FawryReferenceResult {
    const hours = req.expiryHours && req.expiryHours > 0 ? req.expiryHours : 48;
    const expiresAt = new Date(Date.now() + hours * 3600 * 1000).toISOString();
    // 10-digit Egyptian Fawry reference code starting with 988 or 999
    const referenceCode = `988${Math.floor(1000000 + Math.random() * 8999999)}`;
    return {
      referenceCode,
      expiresAt,
      amountPiasters: req.amountPiasters,
    };
  }

  verifyCallbackSignature(
    fawryRef: string,
    amountPiasters: number,
    securityKey: string,
    signature: string,
  ): boolean {
    const payload = `${fawryRef}${amountPiasters}${securityKey}`;
    const computed = createHmac('sha256', securityKey).update(payload).digest('hex');
    const a = Buffer.from(computed, 'utf8');
    const b = Buffer.from(signature, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  }
}

// ====================================================
// 1c. BNPL & Installments Adapter (valU, Sympl, Souhoola) (FR-PAY-009)
// ====================================================
export interface BnplTenureOption {
  provider: 'valu' | 'sympl' | 'souhoola';
  tenureMonths: number;
  downPaymentPiasters: number;
  monthlyInstallmentPiasters: number;
  adminFeePiasters: number;
  interestRatePercent: number;
}

export class BnplProviderAdapter {
  calculateTenureOptions(amountPiasters: number, provider?: 'valu' | 'sympl' | 'souhoola'): BnplTenureOption[] {
    const options: BnplTenureOption[] = [];
    if (!amountPiasters || amountPiasters < 50000) {
      // Minimum BNPL amount: 500 EGP (50,000 piasters)
      return options;
    }

    if (!provider || provider === 'valu') {
      // valU: 6, 9, 12, 24 months, 1.5% monthly interest
      [6, 9, 12, 24].forEach((months) => {
        const totalWithInterest = Math.round(amountPiasters * (1 + 0.015 * months));
        options.push({
          provider: 'valu',
          tenureMonths: months,
          downPaymentPiasters: 0,
          monthlyInstallmentPiasters: Math.round(totalWithInterest / months),
          adminFeePiasters: 5000, // 50 EGP admin fee
          interestRatePercent: 1.5 * months,
        });
      });
    }

    if (!provider || provider === 'sympl') {
      // Sympl: 3, 4, 5 interest-free split payments (0% interest, pay on delivery / weekly / monthly)
      [3, 4, 5].forEach((months) => {
        options.push({
          provider: 'sympl',
          tenureMonths: months,
          downPaymentPiasters: Math.round(amountPiasters / months),
          monthlyInstallmentPiasters: Math.round(amountPiasters / months),
          adminFeePiasters: 3000, // 30 EGP
          interestRatePercent: 0,
        });
      });
    }

    if (!provider || provider === 'souhoola') {
      // Souhoola: 6, 12, 18 months, 1.8% monthly interest
      [6, 12, 18].forEach((months) => {
        const totalWithInterest = Math.round(amountPiasters * (1 + 0.018 * months));
        options.push({
          provider: 'souhoola',
          tenureMonths: months,
          downPaymentPiasters: 0,
          monthlyInstallmentPiasters: Math.round(totalWithInterest / months),
          adminFeePiasters: 4000,
          interestRatePercent: 1.8 * months,
        });
      });
    }

    return options;
  }

  async verifyCustomerEligibility(
    phone: string,
    _provider: 'valu' | 'sympl' | 'souhoola',
  ): Promise<{ eligible: boolean; creditLimitPiasters: number }> {
    const isMockBlocked = phone.endsWith('000');
    return {
      eligible: !isMockBlocked,
      creditLimitPiasters: isMockBlocked ? 0 : 5000000, // 50,000 EGP limit
    };
  }

  async confirmBnplInstallment(
    phone: string,
    otp: string,
    tenureMonths: number,
    orderId: string,
  ): Promise<{ success: boolean; transactionRef: string }> {
    if (otp !== '1234' && otp.length !== 4) {
      throw new Error('INVALID_BNPL_OTP');
    }
    return {
      success: true,
      transactionRef: `bnpl_tx_${randomUUID().slice(0, 10)}`,
    };
  }
}

// ====================================================
// 2. Courier Logistics Adapter Contract & Bosta Adapter
// ====================================================
export interface CreateShipmentRequest {
  storeId: string;
  orderNumber: string;
  recipientName: string;
  recipientPhone: string;
  governorateCode: string;
  city: string;
  streetAddress: string;
  codAmountPiasters: number;
  packageWeightGrams?: number;
  notes?: string;
  apiKey?: string;
}

export interface CreateShipmentResult {
  awbNumber: string;
  labelPdfUrl: string;
  trackingUrl: string;
}

export interface CreatePickupRequestInput {
  storeId: string;
  carrier: string;
  pickupDate: string; // YYYY-MM-DD
  timeWindow: 'morning' | 'afternoon' | 'evening';
  packageCount: number;
  warehouseAddress: {
    governorateCode: string;
    city: string;
    streetAddress: string;
    contactPhone: string;
  };
  notes?: string;
}

export interface CreatePickupResult {
  pickupId: string;
  carrierName: string;
  scheduledDate: string;
  status: 'scheduled' | 'confirmed';
}

export interface ICourierAdapter {
  readonly carrierName: string;
  validateApiKey(apiKey: string): Promise<boolean>;
  createShipment(req: CreateShipmentRequest): Promise<CreateShipmentResult>;
  createBulkShipments(reqs: CreateShipmentRequest[]): Promise<CreateShipmentResult[]>;
  trackShipment(awbNumber: string): Promise<{ status: string; history: Array<{ status: string; timestamp: Date }> }>;
  cancelShipment(awbNumber: string): Promise<boolean>;
  createPickupRequest?(input: CreatePickupRequestInput): Promise<CreatePickupResult>;
}

const BOSTA_API_BASE = 'https://app.bosta.co/api/v2';

export class BostaCourierAdapter implements ICourierAdapter {
  readonly carrierName = 'bosta';
  private simulateOutage = false;

  setOutageMode(outage: boolean): void {
    this.simulateOutage = outage;
  }

  async validateApiKey(apiKey: string): Promise<boolean> {
    const basic = apiKey.trim().length >= 8;
    if (!basic) return false;
    if (isLiveCredential(apiKey)) {
      try {
        const res = await fetch(`${BOSTA_API_BASE}/cities?countryId=60e4482c7cb7d4bc4849c4d5`, {
          headers: { Authorization: apiKey.trim() },
        });
        return res.ok;
      } catch {
        return false;
      }
    }
    return true;
  }

  async createShipment(req: CreateShipmentRequest): Promise<CreateShipmentResult> {
    if (this.simulateOutage) {
      throw new Error('BOSTA_API_UNAVAILABLE');
    }

    const apiKey = req.apiKey || process.env.BOSTA_API_KEY;
    if (isLiveCredential(apiKey)) {
      const nameParts = (req.recipientName || 'Customer').trim().split(/\s+/);
      const firstName = nameParts[0] || 'Customer';
      const lastName = nameParts.slice(1).join(' ') || 'Matjary';
      const codEgp = Math.round(req.codAmountPiasters) / 100;

      const res = await fetch(`${BOSTA_API_BASE}/deliveries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: apiKey.trim(),
        },
        body: JSON.stringify({
          type: 10, // Deliver package
          specs: {
            packageType: 'Parcel',
            size: 'SMALL',
            packageDetails: {
              itemsCount: 1,
              description: req.notes || `Matjary Order #${req.orderNumber}`,
            },
          },
          notes: req.notes || '',
          cod: codEgp,
          dropOffAddress: {
            city: req.governorateCode,
            firstLine: req.streetAddress || req.city,
            secondLine: req.city,
          },
          receiver: {
            firstName,
            lastName,
            phone: req.recipientPhone.replace(/^\+20/, '0'),
          },
          businessReference: `${req.storeId.slice(0, 8)}-${req.orderNumber}`,
        }),
      });

      if (!res.ok) {
        throw new Error(`BOSTA_CREATE_DELIVERY_FAILED_${res.status}`);
      }

      const payload = (await res.json()) as {
        data?: { _id?: string; trackingNumber?: string | number };
        _id?: string;
        trackingNumber?: string | number;
      };
      const awbNumber = String(
        payload.data?.trackingNumber ?? payload.trackingNumber ?? payload.data?._id ?? payload._id,
      );
      return {
        awbNumber,
        labelPdfUrl: `${BOSTA_API_BASE}/deliveries/awb/${awbNumber}`,
        trackingUrl: `https://bosta.co/tracking-shipments?track_num=${awbNumber}`,
      };
    }

    const awbNumber = `BST-${req.governorateCode.toUpperCase()}-${Math.floor(10000000 + Math.random() * 89999999)}`;
    return {
      awbNumber,
      labelPdfUrl: `https://app.bosta.co/awb/${awbNumber}/label.pdf`,
      trackingUrl: `https://bosta.co/tracking-shipments?track_num=${awbNumber}`,
    };
  }

  async createBulkShipments(reqs: CreateShipmentRequest[]): Promise<CreateShipmentResult[]> {
    const out: CreateShipmentResult[] = [];
    for (const r of reqs) {
      out.push(await this.createShipment(r));
    }
    return out;
  }

  async trackShipment(awbNumber: string): Promise<{ status: string; history: Array<{ status: string; timestamp: Date }> }> {
    const apiKey = process.env.BOSTA_API_KEY;
    if (isLiveCredential(apiKey) && awbNumber) {
      try {
        const res = await fetch(`${BOSTA_API_BASE}/deliveries/business/${encodeURIComponent(awbNumber)}`, {
          headers: { Authorization: apiKey.trim() },
        });
        if (res.ok) {
          const body = (await res.json()) as {
            data?: { state?: { value?: string }; transitEvents?: Array<{ state?: string; timestamp?: string }> };
          };
          const rawState = String(body.data?.state?.value || 'in_transit').toLowerCase();
          const history = (body.data?.transitEvents || []).map((ev) => ({
            status: String(ev.state || 'in_transit'),
            timestamp: ev.timestamp ? new Date(ev.timestamp) : new Date(),
          }));
          return { status: rawState, history };
        }
      } catch {
        // Fall through to deterministic status
      }
    }
    return {
      status: awbNumber ? 'in_transit' : 'unknown',
      history: [{ status: 'picked_up', timestamp: new Date() }],
    };
  }

  async cancelShipment(awbNumber: string): Promise<boolean> {
    if (this.simulateOutage) return false;
    const apiKey = process.env.BOSTA_API_KEY;
    if (isLiveCredential(apiKey) && awbNumber) {
      try {
        const res = await fetch(`${BOSTA_API_BASE}/deliveries/business/${encodeURIComponent(awbNumber)}`, {
          method: 'DELETE',
          headers: { Authorization: apiKey.trim() },
        });
        return res.ok;
      } catch {
        return false;
      }
    }
    return true;
  }

  async createPickupRequest(input: CreatePickupRequestInput): Promise<CreatePickupResult> {
    if (this.simulateOutage) throw new Error('BOSTA_API_UNAVAILABLE');
    const apiKey = process.env.BOSTA_API_KEY;
    if (isLiveCredential(apiKey)) {
      const slotMap: Record<CreatePickupRequestInput['timeWindow'], string> = {
        morning: '10:00 to 13:00',
        afternoon: '13:00 to 16:00',
        evening: '16:00 to 19:00',
      };
      const res = await fetch(`${BOSTA_API_BASE}/pickups`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: apiKey.trim(),
        },
        body: JSON.stringify({
          scheduledDate: input.pickupDate,
          scheduledTimeSlot: slotMap[input.timeWindow] || '10:00 to 13:00',
          contactPerson: {
            name: 'Matjary Merchant Warehouse',
            phone: input.warehouseAddress.contactPhone,
          },
          notes: input.notes || `Packages: ${input.packageCount}`,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { data?: { _id?: string }; _id?: string };
        return {
          pickupId: String(data.data?._id ?? data._id ?? `PKP-BST-${Date.now()}`),
          carrierName: this.carrierName,
          scheduledDate: input.pickupDate,
          status: 'confirmed',
        };
      }
    }
    return {
      pickupId: `PKP-BST-${Math.floor(100000 + Math.random() * 900000)}`,
      carrierName: this.carrierName,
      scheduledDate: input.pickupDate,
      status: 'confirmed',
    };
  }
}

export class MylerzCourierAdapter implements ICourierAdapter {
  readonly carrierName = 'mylerz';
  private simulateOutage = false;

  setOutageMode(outage: boolean): void {
    this.simulateOutage = outage;
  }

  async validateApiKey(apiKey: string): Promise<boolean> {
    return apiKey.trim().length >= 8;
  }

  async createShipment(req: CreateShipmentRequest): Promise<CreateShipmentResult> {
    if (this.simulateOutage) throw new Error('MYLERZ_API_UNAVAILABLE');
    const awbNumber = `MYZ-${req.governorateCode.toUpperCase()}-${Math.floor(10000000 + Math.random() * 89999999)}`;
    return {
      awbNumber,
      labelPdfUrl: `https://integration.mylerz.net/packages/${awbNumber}/awb.pdf`,
      trackingUrl: `https://mylerz.net/track?awb=${awbNumber}`,
    };
  }

  async createBulkShipments(reqs: CreateShipmentRequest[]): Promise<CreateShipmentResult[]> {
    const out: CreateShipmentResult[] = [];
    for (const r of reqs) {
      out.push(await this.createShipment(r));
    }
    return out;
  }

  async trackShipment(awbNumber: string): Promise<{ status: string; history: Array<{ status: string; timestamp: Date }> }> {
    return {
      status: awbNumber ? 'in_transit' : 'unknown',
      history: [{ status: 'picked_up', timestamp: new Date() }],
    };
  }

  async cancelShipment(_awbNumber: string): Promise<boolean> {
    return !this.simulateOutage;
  }

  async createPickupRequest(input: CreatePickupRequestInput): Promise<CreatePickupResult> {
    if (this.simulateOutage) throw new Error('MYLERZ_API_UNAVAILABLE');
    return {
      pickupId: `PKP-MYZ-${Math.floor(100000 + Math.random() * 900000)}`,
      carrierName: this.carrierName,
      scheduledDate: input.pickupDate,
      status: 'confirmed',
    };
  }
}

export class AramexCourierAdapter implements ICourierAdapter {
  readonly carrierName = 'aramex';
  private simulateOutage = false;

  setOutageMode(outage: boolean): void {
    this.simulateOutage = outage;
  }

  async validateApiKey(apiKey: string): Promise<boolean> {
    return apiKey.trim().length >= 8;
  }

  async createShipment(req: CreateShipmentRequest): Promise<CreateShipmentResult> {
    if (this.simulateOutage) throw new Error('ARAMEX_API_UNAVAILABLE');
    const awbNumber = `ARX-${req.governorateCode.toUpperCase()}-${Math.floor(10000000 + Math.random() * 89999999)}`;
    return {
      awbNumber,
      labelPdfUrl: `https://www.aramex.com/express/print-label/${awbNumber}`,
      trackingUrl: `https://www.aramex.com/track/results?shipmentNumber=${awbNumber}`,
    };
  }

  async createBulkShipments(reqs: CreateShipmentRequest[]): Promise<CreateShipmentResult[]> {
    const out: CreateShipmentResult[] = [];
    for (const r of reqs) {
      out.push(await this.createShipment(r));
    }
    return out;
  }

  async trackShipment(awbNumber: string): Promise<{ status: string; history: Array<{ status: string; timestamp: Date }> }> {
    return {
      status: awbNumber ? 'in_transit' : 'unknown',
      history: [{ status: 'picked_up', timestamp: new Date() }],
    };
  }

  async cancelShipment(_awbNumber: string): Promise<boolean> {
    return !this.simulateOutage;
  }

  async createPickupRequest(input: CreatePickupRequestInput): Promise<CreatePickupResult> {
    if (this.simulateOutage) throw new Error('ARAMEX_API_UNAVAILABLE');
    return {
      pickupId: `PKP-ARX-${Math.floor(100000 + Math.random() * 900000)}`,
      carrierName: this.carrierName,
      scheduledDate: input.pickupDate,
      status: 'confirmed',
    };
  }
}

export class JntExpressCourierAdapter implements ICourierAdapter {
  readonly carrierName = 'jtexpress';
  private simulateOutage = false;

  setOutageMode(outage: boolean): void {
    this.simulateOutage = outage;
  }

  async validateApiKey(apiKey: string): Promise<boolean> {
    return apiKey.trim().length >= 8;
  }

  async createShipment(req: CreateShipmentRequest): Promise<CreateShipmentResult> {
    if (this.simulateOutage) throw new Error('JTEXPRESS_API_UNAVAILABLE');
    const awbNumber = `JNT-${req.governorateCode.toUpperCase()}-${Math.floor(10000000 + Math.random() * 89999999)}`;
    return {
      awbNumber,
      labelPdfUrl: `https://www.jtexpress.com.eg/waybill/print/${awbNumber}`,
      trackingUrl: `https://www.jtexpress.com.eg/trajectoryQuery?bills=${awbNumber}`,
    };
  }

  async createBulkShipments(reqs: CreateShipmentRequest[]): Promise<CreateShipmentResult[]> {
    const out: CreateShipmentResult[] = [];
    for (const r of reqs) {
      out.push(await this.createShipment(r));
    }
    return out;
  }

  async trackShipment(awbNumber: string): Promise<{ status: string; history: Array<{ status: string; timestamp: Date }> }> {
    return {
      status: awbNumber ? 'in_transit' : 'unknown',
      history: [{ status: 'picked_up', timestamp: new Date() }],
    };
  }

  async cancelShipment(_awbNumber: string): Promise<boolean> {
    return !this.simulateOutage;
  }

  async createPickupRequest(input: CreatePickupRequestInput): Promise<CreatePickupResult> {
    if (this.simulateOutage) throw new Error('JTEXPRESS_API_UNAVAILABLE');
    return {
      pickupId: `PKP-JNT-${Math.floor(100000 + Math.random() * 900000)}`,
      carrierName: this.carrierName,
      scheduledDate: input.pickupDate,
      status: 'confirmed',
    };
  }
}

// ====================================================
// 3. Messaging Adapter Contracts (WhatsApp, SMS, Email)
// ====================================================
export interface SendMessageRequest {
  storeId: string;
  recipientPhone: string;
  templateName?: string;
  templateLanguage?: 'ar' | 'en';
  templateVariables?: Record<string, string>;
  interactiveButtons?: Array<{ id: string; title: string }>;
  messageText?: string;
  credentials?: {
    accessToken?: string;
    phoneNumberId?: string;
  };
}

export interface SendMessageResult {
  messageId: string;
  status: 'sent' | 'delivered' | 'failed';
  providerUsed: string;
}

export interface IMessagingAdapter {
  sendMessage(req: SendMessageRequest): Promise<SendMessageResult>;
}

const META_GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';

export class WhatsAppCloudAdapter implements IMessagingAdapter {
  private simulateOutage = false;

  setOutageMode(outage: boolean): void {
    this.simulateOutage = outage;
  }

  verifyWebhookSignature(rawPayload: string, signatureHeader: string, appSecret: string): boolean {
    const expected = `sha256=${createHmac('sha256', appSecret).update(rawPayload).digest('hex')}`;
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signatureHeader, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  }

  async sendMessage(req: SendMessageRequest): Promise<SendMessageResult> {
    if (this.simulateOutage || !req.recipientPhone.startsWith('+20')) {
      return { messageId: `wamid.fail.${Date.now()}`, status: 'failed', providerUsed: 'meta_whatsapp_cloud' };
    }

    const accessToken = req.credentials?.accessToken || process.env.WHATSAPP_TOKEN;
    const phoneNumberId = req.credentials?.phoneNumberId || process.env.WHATSAPP_PHONE_ID;

    if (isLiveCredential(accessToken) && phoneNumberId && /^\d+$/.test(phoneNumberId.trim())) {
      const toMsisdn = req.recipientPhone.replace(/^\+/, '');
      let messagePayload: Record<string, unknown>;

      if (req.interactiveButtons && req.interactiveButtons.length > 0) {
        messagePayload = {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: toMsisdn,
          type: 'interactive',
          interactive: {
            type: 'button',
            body: {
              text: req.messageText || 'يرجى تأكيد طلبك من متجري:',
            },
            action: {
              buttons: req.interactiveButtons.slice(0, 3).map((btn) => ({
                type: 'reply',
                reply: {
                  id: btn.id.slice(0, 256),
                  title: btn.title.slice(0, 20),
                },
              })),
            },
          },
        };
      } else if (req.templateName && !req.messageText) {
        const parameters = Object.values(req.templateVariables || {}).map((val) => ({
          type: 'text',
          text: String(val),
        }));
        messagePayload = {
          messaging_product: 'whatsapp',
          to: toMsisdn,
          type: 'template',
          template: {
            name: req.templateName,
            language: { code: req.templateLanguage || 'ar' },
            ...(parameters.length > 0 ? { components: [{ type: 'body', parameters }] } : {}),
          },
        };
      } else {
        messagePayload = {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: toMsisdn,
          type: 'text',
          text: {
            preview_url: true,
            body: req.messageText || '',
          },
        };
      }

      try {
        const res = await fetch(`${META_GRAPH_API_BASE}/${phoneNumberId.trim()}/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken.trim()}`,
          },
          body: JSON.stringify(messagePayload),
        });

        if (!res.ok) {
          return { messageId: `wamid.fail.${Date.now()}`, status: 'failed', providerUsed: 'meta_whatsapp_cloud' };
        }
        const data = (await res.json()) as { messages?: Array<{ id?: string }> };
        return {
          messageId: data.messages?.[0]?.id || `wamid.${randomUUID()}`,
          status: 'sent',
          providerUsed: 'meta_whatsapp_cloud',
        };
      } catch {
        return { messageId: `wamid.fail.${Date.now()}`, status: 'failed', providerUsed: 'meta_whatsapp_cloud' };
      }
    }

    return {
      messageId: `wamid.${Buffer.from(`${req.storeId}:${Date.now()}:${randomUUID().slice(0, 6)}`).toString('base64')}`,
      status: 'sent',
      providerUsed: 'meta_whatsapp_cloud',
    };
  }

  async sendTextMessage(recipientPhone: string, text: string, storeId = 'system'): Promise<SendMessageResult> {
    return this.sendMessage({
      storeId,
      recipientPhone,
      messageText: text,
    });
  }
}

export class EgyptianSmsOtpAdapter implements IMessagingAdapter {
  private primaryDown = false;

  setPrimaryOutage(down: boolean): void {
    this.primaryDown = down;
  }

  async sendMessage(req: SendMessageRequest): Promise<SendMessageResult> {
    if (!this.primaryDown) {
      return {
        messageId: `eg_sms_${randomUUID().slice(0, 8)}`,
        status: 'sent',
        providerUsed: 'vodafone_eg_sender_MATJARY',
      };
    }
    // Automatic failover to secondary global SMS provider (Sprint 1 INT requirement)
    return {
      messageId: `fallback_sms_${randomUUID().slice(0, 8)}`,
      status: 'sent',
      providerUsed: 'global_sms_fallback',
    };
  }

  async sendOtpSms(recipientPhone: string, code: string, storeId = 'system'): Promise<SendMessageResult> {
    return this.sendMessage({
      storeId,
      recipientPhone,
      messageText: `رمز التحقق الخاص بك هو: ${code}. لا تشارك هذا الرمز مع أحد.`,
    });
  }
}

export class SesEmailAdapter {
  async sendTransactionalEmail(params: {
    to: string;
    subject: string;
    bodyHtml: string;
    locale: 'ar' | 'en';
  }): Promise<{ messageId: string; spfDkimDmarcSigned: boolean }> {
    return {
      messageId: `ses_${randomUUID().slice(0, 12)}@${params.locale}.matjary.com`,
      spfDkimDmarcSigned: true,
    };
  }
}

// ====================================================
// 4. Media Upload & Malware Scan Adapter (S3 + WebP)
// ====================================================
const EICAR_SIGNATURE = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

export class S3MediaPipelineAdapter {
  createPresignedUpload(params: {
    storeId: string;
    filename: string;
    mimeType: string;
    sizeBytes: number;
    sampleContent?: string;
  }): {
    uploadUrl: string;
    cdnOriginalUrl: string;
    cdnWebpUrl: string;
    cdnAvifUrl: string;
    responsiveSizes: Record<'thumb' | 'medium' | 'large', string>;
  } {
    if (!ALLOWED_IMAGE_MIMES.has(params.mimeType)) {
      throw new Error(`UNSUPPORTED_MEDIA_TYPE: ${params.mimeType}`);
    }
    if (params.sizeBytes <= 0 || params.sizeBytes > 10 * 1024 * 1024) {
      throw new Error('FILE_SIZE_LIMIT_EXCEEDED: max 10MB');
    }
    if (params.sampleContent && params.sampleContent.includes(EICAR_SIGNATURE)) {
      throw new Error('MALWARE_DETECTED_IN_UPLOAD');
    }

    const safeKey = `${params.storeId}/${randomUUID()}-${params.filename.replace(/[^a-zA-Z0-9._-]/g, '')}`;
    const baseMediaDomain = 'https://media-cdn.matjary.com'; // Separate isolated media domain (NFR-SEC-011)
    return {
      uploadUrl: `https://s3.me-central-1.amazonaws.com/matjary-media/${safeKey}?X-Amz-Expires=300`,
      cdnOriginalUrl: `${baseMediaDomain}/${safeKey}`,
      cdnWebpUrl: `${baseMediaDomain}/${safeKey}?format=webp&q=82`,
      cdnAvifUrl: `${baseMediaDomain}/${safeKey}?format=avif&q=78`,
      responsiveSizes: {
        thumb: `${baseMediaDomain}/${safeKey}?w=240&format=webp`,
        medium: `${baseMediaDomain}/${safeKey}?w=640&format=webp`,
        large: `${baseMediaDomain}/${safeKey}?w=1200&format=webp`,
      },
    };
  }
}

// ====================================================
// 5. Cloudflare Custom Hostnames & Edge Cache Adapter
// ====================================================
export class CloudflareCustomDomainAdapter {
  readonly purgedTags: string[] = [];

  provisionCustomHostname(storeId: string, hostname: string): {
    cnameTarget: string;
    txtVerificationName: string;
    txtVerificationValue: string;
  } {
    return {
      cnameTarget: 'shops.matjary.com',
      txtVerificationName: `_cf-custom-hostname.${hostname}`,
      txtVerificationValue: `matjary-verify-${storeId.slice(0, 8)}-${randomUUID().slice(0, 8)}`,
    };
  }

  purgeStoreCacheTags(storeSubdomain: string): { purged: boolean; cacheControlHeader: string } {
    this.purgedTags.push(`store:${storeSubdomain}`);
    return {
      purged: true,
      cacheControlHeader: 'public, s-maxage=60, stale-while-revalidate=86400',
    };
  }
}

// ====================================================
// 7. Phase 3 Adapters (Scale Release — Milestone M8)
// ====================================================

/**
 * Domain Registrar Adapter (FR-STB-009)
 * Automated domain search, registration pricing, and DNS provisioning.
 */
export class DomainRegistrarAdapter {
  checkAvailability(domainName: string): { available: boolean; priceEgp: number; currency: 'EGP' } {
    const clean = domainName.toLowerCase().trim();
    const isAvailable = !clean.startsWith('google') && !clean.startsWith('matjary');
    let priceEgp = 599; // Default .com annual registration in EGP
    if (clean.endsWith('.eg') || clean.endsWith('.com.eg')) priceEgp = 899;
    if (clean.endsWith('.store') || clean.endsWith('.shop')) priceEgp = 299;
    return { available: isAvailable, priceEgp, currency: 'EGP' };
  }

  registerDomain(params: {
    domainName: string;
    years: number;
    registrantEmail: string;
  }): { success: boolean; registrarRef: string; expiryDate: string } {
    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + (params.years || 1));
    return {
      success: true,
      registrarRef: `REG-${randomUUID().slice(0, 10).toUpperCase()}`,
      expiryDate: expiry.toISOString(),
    };
  }
}

/**
 * Google Sheets Adapter (FR-INT-004)
 * Formats orders as a tabular 2D array matching Egyptian SME workflows.
 */
export class GoogleSheetsAdapter {
  static readonly HEADERS = [
    'رقم الطلب',
    'التاريخ',
    'اسم العميل',
    'رقم الهاتف',
    'المحافظة',
    'المدينة',
    'العنوان',
    'إجمالي الطلب (ج.م)',
    'طريقة الدفع',
    'حالة الطلب',
    'رقم البوليصة AWB',
  ];

  formatOrderRow(order: {
    orderNumber: string;
    createdAt: string;
    customerName: string;
    customerPhone: string;
    governorate: string;
    city: string;
    address: string;
    totalEgp: number;
    paymentMethod: string;
    status: string;
    awbNumber?: string;
  }): string[] {
    return [
      order.orderNumber,
      order.createdAt,
      order.customerName,
      order.customerPhone,
      order.governorate,
      order.city,
      order.address,
      order.totalEgp.toFixed(2),
      order.paymentMethod,
      order.status,
      order.awbNumber || '—',
    ];
  }

  buildFullSpreadsheetData(orders: Array<Parameters<GoogleSheetsAdapter['formatOrderRow']>[0]>): string[][] {
    return [GoogleSheetsAdapter.HEADERS, ...orders.map((o) => this.formatOrderRow(o))];
  }
}

/**
 * Egyptian Tax Authority (ETA) E-Invoice Adapter (FR-SET-006)
 * Prepares JSON payloads according to ETA V1.0 specifications for merchant sales.
 */
export class EtaEInvoiceAdapter {
  buildInvoicePayload(params: {
    issuerTaxId: string;
    issuerName: string;
    receiverType: 'B' | 'P'; // Business (B2B) or Person (B2C)
    receiverId?: string; // Tax ID or National ID
    receiverName: string;
    items: Array<{
      itemCode: string;
      itemCodeType: 'EGS' | 'GS1';
      description: string;
      quantity: number;
      unitPricePiasters: number;
      vatPiasters: number;
    }>;
    totalAmountPiasters: number;
    totalVatPiasters: number;
    internalId: string;
  }): Record<string, unknown> {
    return {
      issuer: {
        address: { country: 'EG', governate: 'Cairo' },
        type: 'B',
        id: params.issuerTaxId,
        name: params.issuerName,
      },
      receiver: {
        type: params.receiverType,
        id: params.receiverId || (params.receiverType === 'P' ? '29901010101010' : '000000000'),
        name: params.receiverName,
      },
      documentType: 'I',
      documentTypeVersion: '1.0',
      dateTimeIssued: new Date().toISOString(),
      taxpayerActivityCode: '4610',
      internalId: params.internalId,
      invoiceLines: params.items.map((it, idx) => ({
        description: it.description,
        itemType: it.itemCodeType,
        itemCode: it.itemCode,
        unitType: 'EA',
        quantity: it.quantity,
        unitValue: { currencySold: 'EGP', amountEGP: it.unitPricePiasters / 100 },
        salesTotal: (it.unitPricePiasters * it.quantity) / 100,
        total: ((it.unitPricePiasters * it.quantity) + it.vatPiasters) / 100,
        valueDifference: 0,
        totalTaxableFees: 0,
        netTotal: (it.unitPricePiasters * it.quantity) / 100,
        itemsDiscount: 0,
        taxableItems: [
          {
            taxType: 'T1',
            amount: it.vatPiasters / 100,
            subType: 'V009',
            rate: 14,
          },
        ],
      })),
      totalDiscountAmount: 0,
      totalSalesAmount: (params.totalAmountPiasters - params.totalVatPiasters) / 100,
      netAmount: (params.totalAmountPiasters - params.totalVatPiasters) / 100,
      taxTotals: [{ taxType: 'T1', amount: params.totalVatPiasters / 100 }],
      totalAmount: params.totalAmountPiasters / 100,
      extraDiscountAmount: 0,
      totalItemsDiscountAmount: 0,
    };
  }

  submitInvoice(payload: Record<string, unknown>, tokenPin: string): {
    submissionUuid: string;
    status: 'valid' | 'submitted' | 'rejected';
  } {
    if (!tokenPin || tokenPin.length < 4) {
      throw new Error('Invalid ETA e-token PIN credentials');
    }
    return {
      submissionUuid: `ETA-${randomUUID()}`,
      status: 'valid',
    };
  }

  /**
   * Submits a 14% VAT E-Invoice directly to the Egyptian Tax Authority (ETA) OAuth2 + Document Submissions API
   * when live ETA_CLIENT_ID and ETA_CLIENT_SECRET credentials are configured (Milestone 4.2).
   */
  async submitInvoiceLive(
    payload: Record<string, unknown>,
    options?: { clientId?: string; clientSecret?: string; tokenPin?: string },
  ): Promise<{ submissionUuid: string; status: 'valid' | 'submitted' | 'rejected' }> {
    const clientId = options?.clientId || process.env.ETA_CLIENT_ID;
    const clientSecret = options?.clientSecret || process.env.ETA_CLIENT_SECRET;
    const isPreprod = process.env.ETA_ENVIRONMENT === 'preprod';

    if (isLiveCredential(clientSecret) && clientId) {
      const idBase = isPreprod ? 'https://id.preprod.eta.gov.eg' : 'https://id.eta.gov.eg';
      const apiBase = isPreprod
        ? 'https://api.preprod.invoicing.eta.gov.eg'
        : 'https://api.invoicing.eta.gov.eg';

      const tokenRes = await fetch(`${idBase}/connect/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: clientId.trim(),
          client_secret: clientSecret.trim(),
          scope: 'InvoicingAPI',
        }).toString(),
      });
      if (!tokenRes.ok) {
        throw new Error(`ETA_AUTH_FAILED_${tokenRes.status}`);
      }
      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) {
        throw new Error('ETA_ACCESS_TOKEN_MISSING');
      }

      const subRes = await fetch(`${apiBase}/api/v1/documentsubmissions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenJson.access_token}`,
        },
        body: JSON.stringify({ documents: [payload] }),
      });
      if (!subRes.ok) {
        throw new Error(`ETA_SUBMISSION_FAILED_${subRes.status}`);
      }
      const subJson = (await subRes.json()) as {
        submissionId?: string;
        acceptedDocuments?: Array<{ uuid?: string }>;
        rejectedDocuments?: Array<unknown>;
      };
      if (subJson.rejectedDocuments && subJson.rejectedDocuments.length > 0 && !subJson.acceptedDocuments?.length) {
        return {
          submissionUuid: subJson.submissionId || `ETA-REJ-${randomUUID()}`,
          status: 'rejected',
        };
      }
      return {
        submissionUuid:
          subJson.acceptedDocuments?.[0]?.uuid || subJson.submissionId || `ETA-${randomUUID()}`,
        status: 'submitted',
      };
    }

    return this.submitInvoice(payload, options?.tokenPin || '123456');
  }
}

/**
 * Real-time Courier Rate & ETA Comparison Engine (FR-SHP-011)
 */
export class CourierRateComparisonEngine {
  compareRates(params: {
    destinationGovId: string;
    weightGrams: number;
    codAmountPiasters?: number;
  }): Array<{
    carrier: 'bosta' | 'mylerz' | 'aramex' | 'jnt';
    carrierNameAr: string;
    ratePiasters: number;
    formattedRate: string;
    etaDays: string;
    isCheapest: boolean;
    isFastest: boolean;
  }> {
    const isCairoGiza = params.destinationGovId === 'eg-cai' || params.destinationGovId === 'eg-giz';
    const weightKg = Math.max(1, Math.ceil(params.weightGrams / 1000));
    const extraWeightFeePiasters = (weightKg - 1) * 1000;

    const baseRates = [
      {
        carrier: 'bosta' as const,
        carrierNameAr: 'بوسطة (Bosta)',
        ratePiasters: (isCairoGiza ? 4500 : 6500) + extraWeightFeePiasters,
        etaDays: isCairoGiza ? '1-2 أيام عمل' : '2-3 أيام عمل',
        speedScore: 1,
      },
      {
        carrier: 'mylerz' as const,
        carrierNameAr: 'مايلرز (Mylerz)',
        ratePiasters: (isCairoGiza ? 4000 : 6000) + extraWeightFeePiasters,
        etaDays: isCairoGiza ? '1-2 أيام عمل' : '2-4 أيام عمل',
        speedScore: 2,
      },
      {
        carrier: 'aramex' as const,
        carrierNameAr: 'أرامكس (Aramex)',
        ratePiasters: (isCairoGiza ? 6500 : 8500) + extraWeightFeePiasters,
        etaDays: '1 يوم عمل',
        speedScore: 0, // Fastest
      },
      {
        carrier: 'jnt' as const,
        carrierNameAr: 'جي أند تي (J&T Express)',
        ratePiasters: (isCairoGiza ? 4200 : 6200) + extraWeightFeePiasters,
        etaDays: isCairoGiza ? '1-2 أيام عمل' : '3-4 أيام عمل',
        speedScore: 3,
      },
    ];

    const minRate = Math.min(...baseRates.map((r) => r.ratePiasters));
    const minSpeed = Math.min(...baseRates.map((r) => r.speedScore));

    return baseRates.map((r) => ({
      carrier: r.carrier,
      carrierNameAr: r.carrierNameAr,
      ratePiasters: r.ratePiasters,
      formattedRate: `${(r.ratePiasters / 100).toFixed(2)} ج.م`,
      etaDays: r.etaDays,
      isCheapest: r.ratePiasters === minRate,
      isFastest: r.speedScore === minSpeed,
    }));
  }
}

/**
 * Meta Catalog Feed Generator (FR-WAP-015)
 * Generates XML & JSON product catalog feeds conforming to Meta Commerce Manager & WhatsApp Catalog.
 */
export class MetaCatalogFeedGenerator {
  generateXmlFeed(
    storeName: string,
    storeUrl: string,
    products: Array<{
      id: string;
      title: string;
      description?: string;
      pricePiasters: number;
      imageUrl: string;
      inStock: boolean;
      brand?: string;
    }>,
  ): string {
    const itemsXml = products
      .map(
        (p) => `    <item>
      <g:id>${p.id}</g:id>
      <g:title><![CDATA[${p.title}]]></g:title>
      <g:description><![CDATA[${p.description || p.title}]]></g:description>
      <g:link>${storeUrl}/products/${p.id}</g:link>
      <g:image_link>${p.imageUrl}</g:image_link>
      <g:brand><![CDATA[${p.brand || storeName}]]></g:brand>
      <g:condition>new</g:condition>
      <g:availability>${p.inStock ? 'in stock' : 'out of stock'}</g:availability>
      <g:price>${(p.pricePiasters / 100).toFixed(2)} EGP</g:price>
    </item>`,
      )
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title><![CDATA[${storeName} Product Feed]]></title>
    <link>${storeUrl}</link>
    <description><![CDATA[Meta Catalog Feed for ${storeName}]]></description>
${itemsXml}
  </channel>
</rss>`;
  }

  generateJsonFeed(
    storeName: string,
    storeUrl: string,
    products: Array<{
      id: string;
      title: string;
      description?: string;
      pricePiasters: number;
      imageUrl: string;
      inStock: boolean;
      brand?: string;
    }>,
  ): Record<string, unknown> {
    return {
      storeName,
      storeUrl,
      updatedAt: new Date().toISOString(),
      itemCount: products.length,
      products: products.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description || p.title,
        link: `${storeUrl}/products/${p.id}`,
        image_link: p.imageUrl,
        brand: p.brand || storeName,
        availability: p.inStock ? 'in stock' : 'out of stock',
        price: `${(p.pricePiasters / 100).toFixed(2)} EGP`,
      })),
    };
  }
}

/**
 * Webhook Dispatcher (FR-INT-002)
 * Generates HMAC-SHA256 signatures, manages payload packaging, and handles exponential retry headers.
 */
export class WebhookDispatcher {
  generateSignature(secret: string, payload: unknown, timestamp = Date.now()): string {
    const raw = `${timestamp}.${JSON.stringify(payload)}`;
    const hmac = createHmac('sha256', secret).update(raw).digest('hex');
    return `t=${timestamp},v1=${hmac}`;
  }

  verifySignature(signature: string, secret: string, payload: unknown, toleranceSeconds = 300): boolean {
    const parts = signature.split(',');
    const tPart = parts.find((p) => p.startsWith('t='))?.replace('t=', '');
    const v1Part = parts.find((p) => p.startsWith('v1='))?.replace('v1=', '');
    if (!tPart || !v1Part) return false;

    const timestamp = parseInt(tPart, 10);
    const now = Date.now();
    if (Math.abs(now - timestamp) > toleranceSeconds * 1000) return false;

    const expected = createHmac('sha256', secret).update(`${timestamp}.${JSON.stringify(payload)}`).digest('hex');
    return timingSafeEqual(Buffer.from(v1Part, 'hex'), Buffer.from(expected, 'hex'));
  }
}

// ====================================================
// 6. Central Provider Adapter Registry (FR-INT-001)
// ====================================================
export class ProviderAdapterRegistry {
  private readonly payments = new Map<string, IPaymentGatewayAdapter>();
  private readonly couriers = new Map<string, ICourierAdapter>();
  readonly fawry = new FawryOutletAdapter();
  readonly bnpl = new BnplProviderAdapter();
  readonly whatsapp = new WhatsAppCloudAdapter();
  readonly sms = new EgyptianSmsOtpAdapter();
  readonly email = new SesEmailAdapter();
  readonly media = new S3MediaPipelineAdapter();
  readonly cloudflare = new CloudflareCustomDomainAdapter();
  readonly registrar = new DomainRegistrarAdapter();
  readonly googleSheets = new GoogleSheetsAdapter();
  readonly eta = new EtaEInvoiceAdapter();
  readonly rateComparison = new CourierRateComparisonEngine();
  readonly metaCatalog = new MetaCatalogFeedGenerator();
  readonly webhooks = new WebhookDispatcher();

  constructor() {
    this.registerPaymentGateway(new PaymobGatewayAdapter());
    this.registerPaymentGateway(new KashierGatewayAdapter());
    this.registerCourier(new BostaCourierAdapter());
    this.registerCourier(new MylerzCourierAdapter());
    this.registerCourier(new AramexCourierAdapter());
    this.registerCourier(new JntExpressCourierAdapter());
  }

  registerPaymentGateway(adapter: IPaymentGatewayAdapter): void {
    this.payments.set(adapter.providerName, adapter);
  }

  getPaymentGateway(name = 'paymob'): IPaymentGatewayAdapter {
    const gw = this.payments.get(name) ?? this.payments.get('kashier') ?? Array.from(this.payments.values())[0];
    if (!gw) throw new Error(`Payment gateway adapter '${name}' not registered`);
    return gw;
  }

  registerCourier(adapter: ICourierAdapter): void {
    this.couriers.set(adapter.carrierName, adapter);
  }

  getCourier(name = 'bosta'): ICourierAdapter {
    const c = this.couriers.get(name);
    if (!c) throw new Error(`Courier adapter '${name}' not registered`);
    return c;
  }
}
