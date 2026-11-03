import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

// ====================================================
// 1. Payment Gateway Adapter Contract & Paymob Adapter
// ====================================================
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
  refundPayment(providerRef: string, amountPiasters: number): Promise<{ success: boolean; refundId: string }>;
}

export class PaymobGatewayAdapter implements IPaymentGatewayAdapter {
  readonly providerName = 'paymob';
  private simulateOutage = false;

  setOutageMode(outage: boolean): void {
    this.simulateOutage = outage;
  }

  async validateCredentials(apiKey: string, integrationId: string): Promise<boolean> {
    return apiKey.trim().length >= 8 && /^\d+$/.test(integrationId.trim());
  }

  async createPaymentIntent(req: PaymentIntentRequest): Promise<PaymentIntentResult> {
    if (this.simulateOutage) {
      throw new Error('PAYMOB_UPSTREAM_UNAVAILABLE');
    }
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
    _reference: string,
  ): Promise<{ providerRef: string; status: 'paid' | 'failed' }> {
    if (this.simulateOutage || token === 'tok_fail' || amountPiasters <= 0) {
      return { providerRef: `paymob_rec_fail_${Date.now()}`, status: 'failed' };
    }
    return { providerRef: `paymob_rec_${randomUUID().slice(0, 10)}`, status: 'paid' };
  }

  verifyWebhookSignature(rawPayload: string, signature: string, hmacSecret: string): boolean {
    const computed = createHmac('sha512', hmacSecret).update(rawPayload).digest('hex');
    const a = Buffer.from(computed, 'utf8');
    const b = Buffer.from(signature, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  }

  async refundPayment(providerRef: string, amountPiasters: number): Promise<{ success: boolean; refundId: string }> {
    if (this.simulateOutage || amountPiasters <= 0) {
      throw new Error('PAYMOB_REFUND_FAILED');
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

export class BostaCourierAdapter implements ICourierAdapter {
  readonly carrierName = 'bosta';
  private simulateOutage = false;

  setOutageMode(outage: boolean): void {
    this.simulateOutage = outage;
  }

  async validateApiKey(apiKey: string): Promise<boolean> {
    return apiKey.trim().length >= 8;
  }

  async createShipment(req: CreateShipmentRequest): Promise<CreateShipmentResult> {
    if (this.simulateOutage) {
      throw new Error('BOSTA_API_UNAVAILABLE');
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
    return {
      status: awbNumber ? 'in_transit' : 'unknown',
      history: [{ status: 'picked_up', timestamp: new Date() }],
    };
  }

  async cancelShipment(_awbNumber: string): Promise<boolean> {
    return !this.simulateOutage;
  }

  async createPickupRequest(input: CreatePickupRequestInput): Promise<CreatePickupResult> {
    if (this.simulateOutage) throw new Error('BOSTA_API_UNAVAILABLE');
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
  templateVariables?: Record<string, string>;
  interactiveButtons?: Array<{ id: string; title: string }>;
  messageText?: string;
}

export interface SendMessageResult {
  messageId: string;
  status: 'sent' | 'delivered' | 'failed';
  providerUsed: string;
}

export interface IMessagingAdapter {
  sendMessage(req: SendMessageRequest): Promise<SendMessageResult>;
}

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
    const gw = this.payments.get(name);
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
