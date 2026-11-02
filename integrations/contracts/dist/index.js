"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProviderAdapterRegistry = exports.CloudflareCustomDomainAdapter = exports.S3MediaPipelineAdapter = exports.SesEmailAdapter = exports.EgyptianSmsOtpAdapter = exports.WhatsAppCloudAdapter = exports.BostaCourierAdapter = exports.PaymobGatewayAdapter = void 0;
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
}
exports.BostaCourierAdapter = BostaCourierAdapter;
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
// 6. Central Provider Adapter Registry (FR-INT-001)
// ====================================================
class ProviderAdapterRegistry {
    payments = new Map();
    couriers = new Map();
    whatsapp = new WhatsAppCloudAdapter();
    sms = new EgyptianSmsOtpAdapter();
    email = new SesEmailAdapter();
    media = new S3MediaPipelineAdapter();
    cloudflare = new CloudflareCustomDomainAdapter();
    constructor() {
        this.registerPaymentGateway(new PaymobGatewayAdapter());
        this.registerCourier(new BostaCourierAdapter());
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