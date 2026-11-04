"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProviderAdapterRegistry = exports.WebhookDispatcher = exports.MetaCatalogFeedGenerator = exports.CourierRateComparisonEngine = exports.EtaEInvoiceAdapter = exports.GoogleSheetsAdapter = exports.DomainRegistrarAdapter = exports.CloudflareCustomDomainAdapter = exports.S3MediaPipelineAdapter = exports.SesEmailAdapter = exports.EgyptianSmsOtpAdapter = exports.WhatsAppCloudAdapter = exports.JntExpressCourierAdapter = exports.AramexCourierAdapter = exports.MylerzCourierAdapter = exports.BostaCourierAdapter = exports.BnplProviderAdapter = exports.FawryOutletAdapter = exports.KashierGatewayAdapter = exports.PaymobGatewayAdapter = void 0;
const node_crypto_1 = require("node:crypto");
class PaymobGatewayAdapter {
    providerName = 'paymob';
    simulateOutage = false;
    setOutageMode(outage) {
        this.simulateOutage = outage;
    }
    async validateCredentials(apiKey, integrationId) {
        return apiKey.trim().length >= 8 && /^\d+$/.test(integrationId.trim());
    }
    async createPaymentIntent(req) {
        if (this.simulateOutage) {
            throw new Error('PAYMOB_UPSTREAM_UNAVAILABLE');
        }
        const providerRef = `paymob_txn_${(0, node_crypto_1.randomUUID)().slice(0, 12)}`;
        if (req.method === 'fawry') {
            return {
                paymentId: (0, node_crypto_1.randomUUID)(),
                providerRef,
                referenceCode: `988${Math.floor(1000000 + Math.random() * 9000000)}`,
                threeDSecureRequired: false,
            };
        }
        if (req.method === 'wallet') {
            return {
                paymentId: (0, node_crypto_1.randomUUID)(),
                providerRef,
                checkoutUrl: `https://accept.paymob.com/api/acceptance/wallets/${providerRef}`,
                threeDSecureRequired: false,
            };
        }
        return {
            paymentId: (0, node_crypto_1.randomUUID)(),
            providerRef,
            iframeUrl: `https://accept.paymob.com/api/acceptance/iframes/3ds/${providerRef}`,
            checkoutUrl: `https://accept.paymob.com/api/acceptance/iframes/3ds/${providerRef}`,
            threeDSecureRequired: true,
        };
    }
    async chargeSavedCardToken(token, amountPiasters, _reference) {
        if (this.simulateOutage || token === 'tok_fail' || amountPiasters <= 0) {
            return { providerRef: `paymob_rec_fail_${Date.now()}`, status: 'failed' };
        }
        return { providerRef: `paymob_rec_${(0, node_crypto_1.randomUUID)().slice(0, 10)}`, status: 'paid' };
    }
    verifyWebhookSignature(rawPayload, signature, hmacSecret) {
        const computed = (0, node_crypto_1.createHmac)('sha512', hmacSecret).update(rawPayload).digest('hex');
        const a = Buffer.from(computed, 'utf8');
        const b = Buffer.from(signature, 'utf8');
        return a.length === b.length && (0, node_crypto_1.timingSafeEqual)(a, b);
    }
    async refundPayment(providerRef, amountPiasters) {
        if (this.simulateOutage || amountPiasters <= 0) {
            throw new Error('PAYMOB_REFUND_FAILED');
        }
        return {
            success: true,
            refundId: `rfnd_${providerRef}_${(0, node_crypto_1.randomUUID)().slice(0, 6)}`,
        };
    }
}
exports.PaymobGatewayAdapter = PaymobGatewayAdapter;
class KashierGatewayAdapter {
    providerName = 'kashier';
    simulateOutage = false;
    setOutageMode(outage) {
        this.simulateOutage = outage;
    }
    async validateCredentials(mid, apiKey) {
        return mid.trim().length >= 4 && apiKey.trim().length >= 8;
    }
    async createPaymentIntent(req) {
        if (this.simulateOutage) {
            throw new Error('KASHIER_UPSTREAM_UNAVAILABLE');
        }
        const providerRef = `kashier_order_${(0, node_crypto_1.randomUUID)().slice(0, 10)}`;
        const hash = (0, node_crypto_1.createHmac)('sha256', 'kashier_secret_key')
            .update(`mid=MID-1234&orderId=${req.orderId}&amount=${req.amountPiasters}&currency=EGP`)
            .digest('hex');
        return {
            paymentId: (0, node_crypto_1.randomUUID)(),
            providerRef,
            checkoutUrl: `https://checkout.kashier.io/?merchantId=MID-1234&orderId=${req.orderId}&amount=${req.amountPiasters}&currency=EGP&hash=${hash}`,
            iframeUrl: `https://checkout.kashier.io/embed/?merchantId=MID-1234&orderId=${req.orderId}&hash=${hash}`,
            threeDSecureRequired: req.method === 'card',
        };
    }
    async chargeSavedCardToken(token, amountPiasters, _reference) {
        if (this.simulateOutage || token === 'tok_fail' || amountPiasters <= 0) {
            return { providerRef: `kashier_fail_${Date.now()}`, status: 'failed' };
        }
        return { providerRef: `kashier_rec_${(0, node_crypto_1.randomUUID)().slice(0, 10)}`, status: 'paid' };
    }
    verifyWebhookSignature(rawPayload, signature, apiKey) {
        const computed = (0, node_crypto_1.createHmac)('sha256', apiKey).update(rawPayload).digest('hex');
        const a = Buffer.from(computed, 'utf8');
        const b = Buffer.from(signature, 'utf8');
        return a.length === b.length && (0, node_crypto_1.timingSafeEqual)(a, b);
    }
    async refundPayment(providerRef, amountPiasters) {
        if (this.simulateOutage || amountPiasters <= 0) {
            throw new Error('KASHIER_REFUND_FAILED');
        }
        return {
            success: true,
            refundId: `rfnd_kashier_${providerRef}_${(0, node_crypto_1.randomUUID)().slice(0, 6)}`,
        };
    }
}
exports.KashierGatewayAdapter = KashierGatewayAdapter;
class FawryOutletAdapter {
    createReferenceCode(req) {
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
    verifyCallbackSignature(fawryRef, amountPiasters, securityKey, signature) {
        const payload = `${fawryRef}${amountPiasters}${securityKey}`;
        const computed = (0, node_crypto_1.createHmac)('sha256', securityKey).update(payload).digest('hex');
        const a = Buffer.from(computed, 'utf8');
        const b = Buffer.from(signature, 'utf8');
        return a.length === b.length && (0, node_crypto_1.timingSafeEqual)(a, b);
    }
}
exports.FawryOutletAdapter = FawryOutletAdapter;
class BnplProviderAdapter {
    calculateTenureOptions(amountPiasters, provider) {
        const options = [];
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
    async verifyCustomerEligibility(phone, _provider) {
        const isMockBlocked = phone.endsWith('000');
        return {
            eligible: !isMockBlocked,
            creditLimitPiasters: isMockBlocked ? 0 : 5000000, // 50,000 EGP limit
        };
    }
    async confirmBnplInstallment(phone, otp, tenureMonths, orderId) {
        if (otp !== '1234' && otp.length !== 4) {
            throw new Error('INVALID_BNPL_OTP');
        }
        return {
            success: true,
            transactionRef: `bnpl_tx_${(0, node_crypto_1.randomUUID)().slice(0, 10)}`,
        };
    }
}
exports.BnplProviderAdapter = BnplProviderAdapter;
class BostaCourierAdapter {
    carrierName = 'bosta';
    simulateOutage = false;
    setOutageMode(outage) {
        this.simulateOutage = outage;
    }
    async validateApiKey(apiKey) {
        return apiKey.trim().length >= 8;
    }
    async createShipment(req) {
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
    async createBulkShipments(reqs) {
        const out = [];
        for (const r of reqs) {
            out.push(await this.createShipment(r));
        }
        return out;
    }
    async trackShipment(awbNumber) {
        return {
            status: awbNumber ? 'in_transit' : 'unknown',
            history: [{ status: 'picked_up', timestamp: new Date() }],
        };
    }
    async cancelShipment(_awbNumber) {
        return !this.simulateOutage;
    }
    async createPickupRequest(input) {
        if (this.simulateOutage)
            throw new Error('BOSTA_API_UNAVAILABLE');
        return {
            pickupId: `PKP-BST-${Math.floor(100000 + Math.random() * 900000)}`,
            carrierName: this.carrierName,
            scheduledDate: input.pickupDate,
            status: 'confirmed',
        };
    }
}
exports.BostaCourierAdapter = BostaCourierAdapter;
class MylerzCourierAdapter {
    carrierName = 'mylerz';
    simulateOutage = false;
    setOutageMode(outage) {
        this.simulateOutage = outage;
    }
    async validateApiKey(apiKey) {
        return apiKey.trim().length >= 8;
    }
    async createShipment(req) {
        if (this.simulateOutage)
            throw new Error('MYLERZ_API_UNAVAILABLE');
        const awbNumber = `MYZ-${req.governorateCode.toUpperCase()}-${Math.floor(10000000 + Math.random() * 89999999)}`;
        return {
            awbNumber,
            labelPdfUrl: `https://integration.mylerz.net/packages/${awbNumber}/awb.pdf`,
            trackingUrl: `https://mylerz.net/track?awb=${awbNumber}`,
        };
    }
    async createBulkShipments(reqs) {
        const out = [];
        for (const r of reqs) {
            out.push(await this.createShipment(r));
        }
        return out;
    }
    async trackShipment(awbNumber) {
        return {
            status: awbNumber ? 'in_transit' : 'unknown',
            history: [{ status: 'picked_up', timestamp: new Date() }],
        };
    }
    async cancelShipment(_awbNumber) {
        return !this.simulateOutage;
    }
    async createPickupRequest(input) {
        if (this.simulateOutage)
            throw new Error('MYLERZ_API_UNAVAILABLE');
        return {
            pickupId: `PKP-MYZ-${Math.floor(100000 + Math.random() * 900000)}`,
            carrierName: this.carrierName,
            scheduledDate: input.pickupDate,
            status: 'confirmed',
        };
    }
}
exports.MylerzCourierAdapter = MylerzCourierAdapter;
class AramexCourierAdapter {
    carrierName = 'aramex';
    simulateOutage = false;
    setOutageMode(outage) {
        this.simulateOutage = outage;
    }
    async validateApiKey(apiKey) {
        return apiKey.trim().length >= 8;
    }
    async createShipment(req) {
        if (this.simulateOutage)
            throw new Error('ARAMEX_API_UNAVAILABLE');
        const awbNumber = `ARX-${req.governorateCode.toUpperCase()}-${Math.floor(10000000 + Math.random() * 89999999)}`;
        return {
            awbNumber,
            labelPdfUrl: `https://www.aramex.com/express/print-label/${awbNumber}`,
            trackingUrl: `https://www.aramex.com/track/results?shipmentNumber=${awbNumber}`,
        };
    }
    async createBulkShipments(reqs) {
        const out = [];
        for (const r of reqs) {
            out.push(await this.createShipment(r));
        }
        return out;
    }
    async trackShipment(awbNumber) {
        return {
            status: awbNumber ? 'in_transit' : 'unknown',
            history: [{ status: 'picked_up', timestamp: new Date() }],
        };
    }
    async cancelShipment(_awbNumber) {
        return !this.simulateOutage;
    }
    async createPickupRequest(input) {
        if (this.simulateOutage)
            throw new Error('ARAMEX_API_UNAVAILABLE');
        return {
            pickupId: `PKP-ARX-${Math.floor(100000 + Math.random() * 900000)}`,
            carrierName: this.carrierName,
            scheduledDate: input.pickupDate,
            status: 'confirmed',
        };
    }
}
exports.AramexCourierAdapter = AramexCourierAdapter;
class JntExpressCourierAdapter {
    carrierName = 'jtexpress';
    simulateOutage = false;
    setOutageMode(outage) {
        this.simulateOutage = outage;
    }
    async validateApiKey(apiKey) {
        return apiKey.trim().length >= 8;
    }
    async createShipment(req) {
        if (this.simulateOutage)
            throw new Error('JTEXPRESS_API_UNAVAILABLE');
        const awbNumber = `JNT-${req.governorateCode.toUpperCase()}-${Math.floor(10000000 + Math.random() * 89999999)}`;
        return {
            awbNumber,
            labelPdfUrl: `https://www.jtexpress.com.eg/waybill/print/${awbNumber}`,
            trackingUrl: `https://www.jtexpress.com.eg/trajectoryQuery?bills=${awbNumber}`,
        };
    }
    async createBulkShipments(reqs) {
        const out = [];
        for (const r of reqs) {
            out.push(await this.createShipment(r));
        }
        return out;
    }
    async trackShipment(awbNumber) {
        return {
            status: awbNumber ? 'in_transit' : 'unknown',
            history: [{ status: 'picked_up', timestamp: new Date() }],
        };
    }
    async cancelShipment(_awbNumber) {
        return !this.simulateOutage;
    }
    async createPickupRequest(input) {
        if (this.simulateOutage)
            throw new Error('JTEXPRESS_API_UNAVAILABLE');
        return {
            pickupId: `PKP-JNT-${Math.floor(100000 + Math.random() * 900000)}`,
            carrierName: this.carrierName,
            scheduledDate: input.pickupDate,
            status: 'confirmed',
        };
    }
}
exports.JntExpressCourierAdapter = JntExpressCourierAdapter;
class WhatsAppCloudAdapter {
    simulateOutage = false;
    setOutageMode(outage) {
        this.simulateOutage = outage;
    }
    verifyWebhookSignature(rawPayload, signatureHeader, appSecret) {
        const expected = `sha256=${(0, node_crypto_1.createHmac)('sha256', appSecret).update(rawPayload).digest('hex')}`;
        const a = Buffer.from(expected, 'utf8');
        const b = Buffer.from(signatureHeader, 'utf8');
        return a.length === b.length && (0, node_crypto_1.timingSafeEqual)(a, b);
    }
    async sendMessage(req) {
        if (this.simulateOutage || !req.recipientPhone.startsWith('+20')) {
            return { messageId: `wamid.fail.${Date.now()}`, status: 'failed', providerUsed: 'meta_whatsapp_cloud' };
        }
        return {
            messageId: `wamid.${Buffer.from(`${req.storeId}:${Date.now()}:${(0, node_crypto_1.randomUUID)().slice(0, 6)}`).toString('base64')}`,
            status: 'sent',
            providerUsed: 'meta_whatsapp_cloud',
        };
    }
    async sendTextMessage(recipientPhone, text, storeId = 'system') {
        return this.sendMessage({
            storeId,
            recipientPhone,
            messageText: text,
        });
    }
}
exports.WhatsAppCloudAdapter = WhatsAppCloudAdapter;
class EgyptianSmsOtpAdapter {
    primaryDown = false;
    setPrimaryOutage(down) {
        this.primaryDown = down;
    }
    async sendMessage(req) {
        if (!this.primaryDown) {
            return {
                messageId: `eg_sms_${(0, node_crypto_1.randomUUID)().slice(0, 8)}`,
                status: 'sent',
                providerUsed: 'vodafone_eg_sender_MATJARY',
            };
        }
        // Automatic failover to secondary global SMS provider (Sprint 1 INT requirement)
        return {
            messageId: `fallback_sms_${(0, node_crypto_1.randomUUID)().slice(0, 8)}`,
            status: 'sent',
            providerUsed: 'global_sms_fallback',
        };
    }
    async sendOtpSms(recipientPhone, code, storeId = 'system') {
        return this.sendMessage({
            storeId,
            recipientPhone,
            messageText: `رمز التحقق الخاص بك هو: ${code}. لا تشارك هذا الرمز مع أحد.`,
        });
    }
}
exports.EgyptianSmsOtpAdapter = EgyptianSmsOtpAdapter;
class SesEmailAdapter {
    async sendTransactionalEmail(params) {
        return {
            messageId: `ses_${(0, node_crypto_1.randomUUID)().slice(0, 12)}@${params.locale}.matjary.com`,
            spfDkimDmarcSigned: true,
        };
    }
}
exports.SesEmailAdapter = SesEmailAdapter;
// ====================================================
// 4. Media Upload & Malware Scan Adapter (S3 + WebP)
// ====================================================
const EICAR_SIGNATURE = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
class S3MediaPipelineAdapter {
    createPresignedUpload(params) {
        if (!ALLOWED_IMAGE_MIMES.has(params.mimeType)) {
            throw new Error(`UNSUPPORTED_MEDIA_TYPE: ${params.mimeType}`);
        }
        if (params.sizeBytes <= 0 || params.sizeBytes > 10 * 1024 * 1024) {
            throw new Error('FILE_SIZE_LIMIT_EXCEEDED: max 10MB');
        }
        if (params.sampleContent && params.sampleContent.includes(EICAR_SIGNATURE)) {
            throw new Error('MALWARE_DETECTED_IN_UPLOAD');
        }
        const safeKey = `${params.storeId}/${(0, node_crypto_1.randomUUID)()}-${params.filename.replace(/[^a-zA-Z0-9._-]/g, '')}`;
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
exports.S3MediaPipelineAdapter = S3MediaPipelineAdapter;
// ====================================================
// 5. Cloudflare Custom Hostnames & Edge Cache Adapter
// ====================================================
class CloudflareCustomDomainAdapter {
    purgedTags = [];
    provisionCustomHostname(storeId, hostname) {
        return {
            cnameTarget: 'shops.matjary.com',
            txtVerificationName: `_cf-custom-hostname.${hostname}`,
            txtVerificationValue: `matjary-verify-${storeId.slice(0, 8)}-${(0, node_crypto_1.randomUUID)().slice(0, 8)}`,
        };
    }
    purgeStoreCacheTags(storeSubdomain) {
        this.purgedTags.push(`store:${storeSubdomain}`);
        return {
            purged: true,
            cacheControlHeader: 'public, s-maxage=60, stale-while-revalidate=86400',
        };
    }
}
exports.CloudflareCustomDomainAdapter = CloudflareCustomDomainAdapter;
// ====================================================
// 7. Phase 3 Adapters (Scale Release — Milestone M8)
// ====================================================
/**
 * Domain Registrar Adapter (FR-STB-009)
 * Automated domain search, registration pricing, and DNS provisioning.
 */
class DomainRegistrarAdapter {
    checkAvailability(domainName) {
        const clean = domainName.toLowerCase().trim();
        const isAvailable = !clean.startsWith('google') && !clean.startsWith('matjary');
        let priceEgp = 599; // Default .com annual registration in EGP
        if (clean.endsWith('.eg') || clean.endsWith('.com.eg'))
            priceEgp = 899;
        if (clean.endsWith('.store') || clean.endsWith('.shop'))
            priceEgp = 299;
        return { available: isAvailable, priceEgp, currency: 'EGP' };
    }
    registerDomain(params) {
        const expiry = new Date();
        expiry.setFullYear(expiry.getFullYear() + (params.years || 1));
        return {
            success: true,
            registrarRef: `REG-${(0, node_crypto_1.randomUUID)().slice(0, 10).toUpperCase()}`,
            expiryDate: expiry.toISOString(),
        };
    }
}
exports.DomainRegistrarAdapter = DomainRegistrarAdapter;
/**
 * Google Sheets Adapter (FR-INT-004)
 * Formats orders as a tabular 2D array matching Egyptian SME workflows.
 */
class GoogleSheetsAdapter {
    static HEADERS = [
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
    formatOrderRow(order) {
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
    buildFullSpreadsheetData(orders) {
        return [GoogleSheetsAdapter.HEADERS, ...orders.map((o) => this.formatOrderRow(o))];
    }
}
exports.GoogleSheetsAdapter = GoogleSheetsAdapter;
/**
 * Egyptian Tax Authority (ETA) E-Invoice Adapter (FR-SET-006)
 * Prepares JSON payloads according to ETA V1.0 specifications for merchant sales.
 */
class EtaEInvoiceAdapter {
    buildInvoicePayload(params) {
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
    submitInvoice(payload, tokenPin) {
        if (!tokenPin || tokenPin.length < 4) {
            throw new Error('Invalid ETA e-token PIN credentials');
        }
        return {
            submissionUuid: `ETA-${(0, node_crypto_1.randomUUID)()}`,
            status: 'valid',
        };
    }
}
exports.EtaEInvoiceAdapter = EtaEInvoiceAdapter;
/**
 * Real-time Courier Rate & ETA Comparison Engine (FR-SHP-011)
 */
class CourierRateComparisonEngine {
    compareRates(params) {
        const isCairoGiza = params.destinationGovId === 'eg-cai' || params.destinationGovId === 'eg-giz';
        const weightKg = Math.max(1, Math.ceil(params.weightGrams / 1000));
        const extraWeightFeePiasters = (weightKg - 1) * 1000;
        const baseRates = [
            {
                carrier: 'bosta',
                carrierNameAr: 'بوسطة (Bosta)',
                ratePiasters: (isCairoGiza ? 4500 : 6500) + extraWeightFeePiasters,
                etaDays: isCairoGiza ? '1-2 أيام عمل' : '2-3 أيام عمل',
                speedScore: 1,
            },
            {
                carrier: 'mylerz',
                carrierNameAr: 'مايلرز (Mylerz)',
                ratePiasters: (isCairoGiza ? 4000 : 6000) + extraWeightFeePiasters,
                etaDays: isCairoGiza ? '1-2 أيام عمل' : '2-4 أيام عمل',
                speedScore: 2,
            },
            {
                carrier: 'aramex',
                carrierNameAr: 'أرامكس (Aramex)',
                ratePiasters: (isCairoGiza ? 6500 : 8500) + extraWeightFeePiasters,
                etaDays: '1 يوم عمل',
                speedScore: 0, // Fastest
            },
            {
                carrier: 'jnt',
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
exports.CourierRateComparisonEngine = CourierRateComparisonEngine;
/**
 * Meta Catalog Feed Generator (FR-WAP-015)
 * Generates XML & JSON product catalog feeds conforming to Meta Commerce Manager & WhatsApp Catalog.
 */
class MetaCatalogFeedGenerator {
    generateXmlFeed(storeName, storeUrl, products) {
        const itemsXml = products
            .map((p) => `    <item>
      <g:id>${p.id}</g:id>
      <g:title><![CDATA[${p.title}]]></g:title>
      <g:description><![CDATA[${p.description || p.title}]]></g:description>
      <g:link>${storeUrl}/products/${p.id}</g:link>
      <g:image_link>${p.imageUrl}</g:image_link>
      <g:brand><![CDATA[${p.brand || storeName}]]></g:brand>
      <g:condition>new</g:condition>
      <g:availability>${p.inStock ? 'in stock' : 'out of stock'}</g:availability>
      <g:price>${(p.pricePiasters / 100).toFixed(2)} EGP</g:price>
    </item>`)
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
    generateJsonFeed(storeName, storeUrl, products) {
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
exports.MetaCatalogFeedGenerator = MetaCatalogFeedGenerator;
/**
 * Webhook Dispatcher (FR-INT-002)
 * Generates HMAC-SHA256 signatures, manages payload packaging, and handles exponential retry headers.
 */
class WebhookDispatcher {
    generateSignature(secret, payload, timestamp = Date.now()) {
        const raw = `${timestamp}.${JSON.stringify(payload)}`;
        const hmac = (0, node_crypto_1.createHmac)('sha256', secret).update(raw).digest('hex');
        return `t=${timestamp},v1=${hmac}`;
    }
    verifySignature(signature, secret, payload, toleranceSeconds = 300) {
        const parts = signature.split(',');
        const tPart = parts.find((p) => p.startsWith('t='))?.replace('t=', '');
        const v1Part = parts.find((p) => p.startsWith('v1='))?.replace('v1=', '');
        if (!tPart || !v1Part)
            return false;
        const timestamp = parseInt(tPart, 10);
        const now = Date.now();
        if (Math.abs(now - timestamp) > toleranceSeconds * 1000)
            return false;
        const expected = (0, node_crypto_1.createHmac)('sha256', secret).update(`${timestamp}.${JSON.stringify(payload)}`).digest('hex');
        return (0, node_crypto_1.timingSafeEqual)(Buffer.from(v1Part, 'hex'), Buffer.from(expected, 'hex'));
    }
}
exports.WebhookDispatcher = WebhookDispatcher;
// ====================================================
// 6. Central Provider Adapter Registry (FR-INT-001)
// ====================================================
class ProviderAdapterRegistry {
    payments = new Map();
    couriers = new Map();
    fawry = new FawryOutletAdapter();
    bnpl = new BnplProviderAdapter();
    whatsapp = new WhatsAppCloudAdapter();
    sms = new EgyptianSmsOtpAdapter();
    email = new SesEmailAdapter();
    media = new S3MediaPipelineAdapter();
    cloudflare = new CloudflareCustomDomainAdapter();
    registrar = new DomainRegistrarAdapter();
    googleSheets = new GoogleSheetsAdapter();
    eta = new EtaEInvoiceAdapter();
    rateComparison = new CourierRateComparisonEngine();
    metaCatalog = new MetaCatalogFeedGenerator();
    webhooks = new WebhookDispatcher();
    constructor() {
        this.registerPaymentGateway(new PaymobGatewayAdapter());
        this.registerPaymentGateway(new KashierGatewayAdapter());
        this.registerCourier(new BostaCourierAdapter());
        this.registerCourier(new MylerzCourierAdapter());
        this.registerCourier(new AramexCourierAdapter());
        this.registerCourier(new JntExpressCourierAdapter());
    }
    registerPaymentGateway(adapter) {
        this.payments.set(adapter.providerName, adapter);
    }
    getPaymentGateway(name = 'paymob') {
        const gw = this.payments.get(name);
        if (!gw)
            throw new Error(`Payment gateway adapter '${name}' not registered`);
        return gw;
    }
    registerCourier(adapter) {
        this.couriers.set(adapter.carrierName, adapter);
    }
    getCourier(name = 'bosta') {
        const c = this.couriers.get(name);
        if (!c)
            throw new Error(`Courier adapter '${name}' not registered`);
        return c;
    }
}
exports.ProviderAdapterRegistry = ProviderAdapterRegistry;
//# sourceMappingURL=index.js.map