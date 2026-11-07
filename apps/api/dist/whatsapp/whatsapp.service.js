"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WhatsappService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const eg_geo_1 = require("@matjary/eg-geo");
const money_1 = require("@matjary/money");
const schemas_1 = require("@matjary/schemas");
const database_service_js_1 = require("../core/database.service.js");
const entitlements_service_js_1 = require("../core/entitlements.service.js");
const customers_service_js_1 = require("../customers/customers.service.js");
const inventory_service_js_1 = require("../inventory/inventory.service.js");
const notifications_service_js_1 = require("../notifications/notifications.service.js");
const DEFAULT_EVENT_TOGGLES = {
    order_placed: true,
    cod_confirmation: true,
    order_shipped: true,
    out_for_delivery: true,
    order_delivered: true,
    order_cancelled: true,
};
const UTILITY_OVERAGE_COST_PIASTERS = 75; // 0.75 EGP pass-through overage per utility message
const MARKETING_OVERAGE_COST_PIASTERS = 150; // 1.50 EGP pass-through overage per marketing message
const DEFAULT_TEMPLATE_LIBRARY = [
    {
        name: 'order_placed',
        category: 'UTILITY',
        language: 'ar',
        bodyText: 'مرحباً {{customer_name}}، تم استلام طلبك رقم #{{order_number}} بقيمة {{total}} من {{store_name}}.',
        buttons: [],
    },
    {
        name: 'order_placed',
        category: 'UTILITY',
        language: 'en',
        bodyText: 'Hi {{customer_name}}, your order #{{order_number}} ({{total}}) at {{store_name}} has been received.',
        buttons: [],
    },
    {
        name: 'cod_confirmation',
        category: 'UTILITY',
        language: 'ar',
        bodyText: 'مرحباً {{customer_name}}، لتأكيد شحن طلبك رقم #{{order_number}} (الدفع عند الاستلام: {{total}})، يرجى الضغط على تأكيد:',
        buttons: ['تأكيد', 'إلغاء'],
    },
    {
        name: 'cod_confirmation',
        category: 'UTILITY',
        language: 'en',
        bodyText: 'Hi {{customer_name}}, please confirm your Cash-on-Delivery order #{{order_number}} ({{total}}):',
        buttons: ['Confirm', 'Cancel'],
    },
    {
        name: 'order_shipped',
        category: 'UTILITY',
        language: 'ar',
        bodyText: 'تم شحن طلبك رقم #{{order_number}}! يمكنك تتبع الشحنة عبر الرابط: {{tracking_url}}',
        buttons: [],
    },
    {
        name: 'order_shipped',
        category: 'UTILITY',
        language: 'en',
        bodyText: 'Your order #{{order_number}} has shipped! Track it here: {{tracking_url}}',
        buttons: [],
    },
    {
        name: 'out_for_delivery',
        category: 'UTILITY',
        language: 'ar',
        bodyText: 'مندوب الشحن في طريقه إليك الآن لتسليم طلبك رقم #{{order_number}} ({{total}}).',
        buttons: [],
    },
    {
        name: 'out_for_delivery',
        category: 'UTILITY',
        language: 'en',
        bodyText: 'Your order #{{order_number}} ({{total}}) is out for delivery today!',
        buttons: [],
    },
    {
        name: 'order_delivered',
        category: 'UTILITY',
        language: 'ar',
        bodyText: 'تم تسليم طلبك رقم #{{order_number}} بنجاح. شكراً لتسوقك من {{store_name}}!',
        buttons: [],
    },
    {
        name: 'order_delivered',
        category: 'UTILITY',
        language: 'en',
        bodyText: 'Your order #{{order_number}} was delivered. Thank you for shopping with {{store_name}}!',
        buttons: [],
    },
    {
        name: 'order_cancelled',
        category: 'UTILITY',
        language: 'ar',
        bodyText: 'تم إلغاء طلبك رقم #{{order_number}} بناءً على الطلب.',
        buttons: [],
    },
    {
        name: 'order_cancelled',
        category: 'UTILITY',
        language: 'en',
        bodyText: 'Your order #{{order_number}} has been cancelled.',
        buttons: [],
    },
];
let WhatsappService = class WhatsappService {
    database;
    entitlements;
    customers;
    inventory;
    notifications;
    constructor(database, entitlements, customers, inventory, notifications) {
        this.database = database;
        this.entitlements = entitlements;
        this.customers = customers;
        this.inventory = inventory;
        this.notifications = notifications;
    }
    /**
     * Connects merchant WhatsApp Business Account via Meta Embedded Signup & provisions default AR/EN template library (FR-WAP-004, 007).
     */
    connectEmbeddedSignup(storeId, actorId, input) {
        const store = this.database.getStoreOrThrow(storeId);
        this.entitlements.assertWhatsappAutomationAllowed(storeId);
        const normPhone = (0, eg_geo_1.normalizeEgyptianPhone)(input.displayPhone);
        if (!normPhone) {
            throw new common_1.BadRequestException('Invalid Egyptian WhatsApp Business phone number');
        }
        if (!input.wabaId || !input.phoneNumberId || !input.accessToken) {
            throw new common_1.BadRequestException('wabaId, phoneNumberId, and accessToken are required');
        }
        // Encrypt WABA access token in KMS Envelope Vault (NFR-SEC-007)
        const encrypted = this.database.db.vault.encrypt(storeId, 'whatsapp:meta_cloud', {
            accessToken: input.accessToken,
            wabaId: input.wabaId,
            phoneNumberId: input.phoneNumberId,
        });
        this.database.db.credentials.set(`${storeId}:whatsapp:meta_cloud`, encrypted);
        const connection = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            wabaId: input.wabaId,
            phoneNumberId: input.phoneNumberId,
            displayPhone: normPhone,
            displayName: input.displayName.trim(),
            displayNameStatus: 'approved',
            eventToggles: structuredClone(DEFAULT_EVENT_TOGGLES),
            codTimeoutMinutes: input.codTimeoutMinutes ?? 60,
            messagesUsedMonth: 0,
            extraCostPiastersMonth: 0,
            connectedAt: new Date().toISOString(),
        };
        this.database.db.waConnections.set(storeId, connection);
        // Provision default AR & EN Meta-approved template library if not already present (FR-WAP-007)
        const existingTemplates = this.database.db.filterByTenant(storeId, this.database.db.waTemplates.values());
        if (existingTemplates.length === 0) {
            for (const tpl of DEFAULT_TEMPLATE_LIBRARY) {
                const record = {
                    id: (0, node_crypto_1.randomUUID)(),
                    storeId,
                    name: tpl.name,
                    category: tpl.category,
                    language: tpl.language,
                    bodyText: tpl.bodyText,
                    buttons: [...tpl.buttons],
                    metaStatus: 'approved',
                };
                this.database.db.waTemplates.set(record.id, record);
            }
        }
        store.checklist.whatsappConnected = true;
        store.updatedAt = new Date().toISOString();
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'whatsapp.waba_connected',
            entity: 'wa_connection',
            entityId: connection.id,
            after: { wabaId: connection.wabaId, displayPhone: connection.displayPhone },
        });
        return {
            connection,
            templates: this.listTemplates(storeId),
        };
    }
    getConnection(storeId) {
        return this.database.db.waConnections.get(storeId);
    }
    updateEventToggles(storeId, actorId, input) {
        const conn = this.database.db.waConnections.get(storeId);
        if (!conn) {
            throw new common_1.NotFoundException('WhatsApp Business Account is not connected for this store');
        }
        if (input.eventToggles) {
            conn.eventToggles = { ...conn.eventToggles, ...input.eventToggles };
        }
        if (input.codTimeoutMinutes !== undefined && input.codTimeoutMinutes > 0) {
            conn.codTimeoutMinutes = input.codTimeoutMinutes;
        }
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'whatsapp.settings_updated',
            entity: 'wa_connection',
            entityId: conn.id,
            after: { eventToggles: conn.eventToggles, codTimeoutMinutes: conn.codTimeoutMinutes },
        });
        return conn;
    }
    listTemplates(storeId) {
        return this.database.db.filterByTenant(storeId, this.database.db.waTemplates.values());
    }
    submitCustomTemplate(storeId, actorId, input) {
        this.database.getStoreOrThrow(storeId);
        this.entitlements.assertWhatsappAutomationAllowed(storeId);
        const tpl = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            name: input.name.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'),
            category: input.category,
            language: input.language,
            bodyText: input.bodyText,
            buttons: input.buttons ?? [],
            metaStatus: input.autoApproveForTest ? 'approved' : 'pending',
        };
        this.database.db.waTemplates.set(tpl.id, tpl);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'whatsapp.template_submitted',
            entity: 'wa_template',
            entityId: tpl.id,
        });
        return tpl;
    }
    isCodConfirmationEnabled(storeId) {
        const conn = this.database.db.waConnections.get(storeId);
        if (!conn)
            return false;
        const plan = this.entitlements.getActivePlan(storeId);
        return plan.features.whatsappAutomation && conn.eventToggles.cod_confirmation !== false;
    }
    /**
     * Sends automated order-lifecycle WhatsApp message with quota metering & interactive COD buttons (FR-WAP-005, 006, 014).
     */
    async sendOrderEventMessage(storeId, order, eventKey, extraVars) {
        const conn = this.database.db.waConnections.get(storeId);
        if (!conn || conn.eventToggles[eventKey] === false) {
            return undefined;
        }
        const plan = this.entitlements.getActivePlan(storeId);
        if (!plan.features.whatsappAutomation) {
            return undefined;
        }
        const store = this.database.getStoreOrThrow(storeId);
        const templates = this.listTemplates(storeId);
        const tpl = templates.find((t) => t.name === eventKey && t.language === order.language && t.metaStatus === 'approved') ?? templates.find((t) => t.name === eventKey && t.metaStatus === 'approved');
        if (!tpl) {
            return undefined;
        }
        const vars = {
            customer_name: order.customerName,
            order_number: String(order.orderNumber),
            total: (0, money_1.formatEgp)(order.totalPiasters, order.language),
            store_name: store.name,
            tracking_url: extraVars?.trackingUrl ??
                `https://${store.subdomain}.matjary.com/track?order=${order.orderNumber}`,
        };
        const renderedBody = tpl.bodyText.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '');
        const interactiveButtons = eventKey === 'cod_confirmation'
            ? order.language === 'ar'
                ? [
                    { id: `confirm:${order.id}`, title: 'تأكيد' },
                    { id: `cancel:${order.id}`, title: 'إلغاء' },
                ]
                : [
                    { id: `confirm:${order.id}`, title: 'Confirm' },
                    { id: `cancel:${order.id}`, title: 'Cancel' },
                ]
            : undefined;
        const wabaCreds = this.resolveWabaCredentials(storeId, conn);
        const sendRes = await this.database.adapters.whatsapp.sendMessage({
            storeId,
            recipientPhone: order.customerPhone,
            templateName: tpl.name,
            templateLanguage: tpl.language,
            templateVariables: vars,
            interactiveButtons,
            messageText: renderedBody,
            credentials: wabaCreds,
        });
        const costPiasters = sendRes.status === 'failed'
            ? 0
            : this.meterWhatsappMessage(storeId, conn, tpl.category);
        const waMsg = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            orderId: order.id,
            customerPhone: order.customerPhone,
            direction: 'outbound',
            templateName: tpl.name,
            content: renderedBody,
            waMessageId: sendRes.messageId,
            status: sendRes.status === 'failed' ? 'failed' : 'sent',
            costPiasters,
            createdAt: new Date().toISOString(),
        };
        this.database.db.waMessages.push(waMsg);
        order.events.push({
            id: (0, node_crypto_1.randomUUID)(),
            fromStatus: order.status,
            toStatus: order.status,
            actorType: 'whatsapp_system',
            notes: `WhatsApp '${eventKey}' message ${waMsg.status} (${waMsg.waMessageId})`,
            createdAt: waMsg.createdAt,
        });
        if (sendRes.status === 'failed') {
            // Queue fallback notification / retry (NFR-AVL-006, FR-NTF-005)
            await this.notifications.notifyCustomer({
                storeId,
                event: eventKey,
                channel: 'sms',
                recipient: order.customerPhone,
                language: order.language,
                titleAr: store.name,
                titleEn: store.name,
                bodyAr: renderedBody,
                bodyEn: renderedBody,
            });
        }
        return waMsg;
    }
    /**
     * Sends marketing message strictly enforcing explicit checkout opt-in & STOP/إيقاف opt-out (FR-WAP-013).
     */
    async sendMarketingMessage(storeId, actorId, params) {
        this.entitlements.assertWhatsappAutomationAllowed(storeId);
        const conn = this.database.db.waConnections.get(storeId);
        if (!conn) {
            throw new common_1.NotFoundException('WhatsApp Business Account not connected');
        }
        const phone = (0, eg_geo_1.normalizeEgyptianPhone)(params.customerPhone);
        if (!phone) {
            throw new common_1.BadRequestException('Invalid Egyptian phone number');
        }
        const customer = this.customers.findByPhone(storeId, phone);
        if (!customer || !customer.marketingConsent || customer.whatsappOptedOut) {
            throw new common_1.ForbiddenException({
                code: 'WHATSAPP_MARKETING_OPT_IN_REQUIRED',
                message: 'Cannot send WhatsApp marketing message: customer has not opted in or has opted out via STOP/إيقاف (FR-WAP-013)',
            });
        }
        const res = await this.database.adapters.whatsapp.sendMessage({
            storeId,
            recipientPhone: phone,
            templateName: params.templateName,
            messageText: params.bodyText ?? `عرض خاص من متجرنا`,
        });
        const costPiasters = res.status === 'failed' ? 0 : this.meterWhatsappMessage(storeId, conn, 'MARKETING');
        const msg = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            customerPhone: phone,
            direction: 'outbound',
            templateName: params.templateName,
            content: params.bodyText ?? params.templateName,
            waMessageId: res.messageId,
            status: res.status === 'failed' ? 'failed' : 'sent',
            costPiasters,
            createdAt: new Date().toISOString(),
        };
        this.database.db.waMessages.push(msg);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'whatsapp.marketing_sent',
            entity: 'wa_message',
            entityId: msg.id,
        });
        return msg;
    }
    /**
     * X-Hub-Signature-256 verified Meta WhatsApp webhook ingest for:
     * 1) Delivery/read statuses (sent -> delivered -> read -> failed) (FR-WAP-012)
     * 2) STOP / إيقاف opt-out enforcement (FR-WAP-013)
     * 3) 2-way COD interactive button replies (Confirm/تأكيد & Cancel/إلغاء) (FR-WAP-006)
     */
    async handleMetaWebhook(rawPayload, signatureHeader, appSecretOverride) {
        const secret = appSecretOverride ?? this.database.globalConfig.whatsappWebhookAppSecret;
        const valid = this.database.adapters.whatsapp.verifyWebhookSignature(rawPayload, signatureHeader, secret);
        if (!valid) {
            throw new common_1.UnauthorizedException('Invalid WhatsApp X-Hub-Signature-256 signature');
        }
        const rawParsed = JSON.parse(rawPayload);
        // Normalize both Meta Graph API v21.0 `{ object: 'whatsapp_business_account', entry: [...] }`
        // and Matjary simplified `{ storeId, wabaId, statuses, messages }` webhook envelopes
        let resolvedWabaId = typeof rawParsed.wabaId === 'string' ? rawParsed.wabaId : undefined;
        let resolvedPhoneNumberId;
        const normalizedStatuses = Array.isArray(rawParsed.statuses) ? [...rawParsed.statuses] : [];
        const normalizedMessages = Array.isArray(rawParsed.messages) ? [...rawParsed.messages] : [];
        if (Array.isArray(rawParsed.entry)) {
            for (const entry of rawParsed.entry) {
                if (!resolvedWabaId && entry?.id) {
                    resolvedWabaId = String(entry.id);
                }
                if (Array.isArray(entry?.changes)) {
                    for (const change of entry.changes) {
                        const val = change?.value;
                        if (!val)
                            continue;
                        if (!resolvedPhoneNumberId && val.metadata?.phone_number_id) {
                            resolvedPhoneNumberId = String(val.metadata.phone_number_id);
                        }
                        if (Array.isArray(val.statuses)) {
                            for (const st of val.statuses) {
                                if (st?.id && st?.status) {
                                    normalizedStatuses.push({
                                        waMessageId: String(st.id),
                                        status: st.status,
                                    });
                                }
                            }
                        }
                        if (Array.isArray(val.messages)) {
                            for (const msg of val.messages) {
                                const fromPhone = String(msg?.from || '');
                                if (!fromPhone)
                                    continue;
                                const buttonReply = msg?.interactive?.button_reply
                                    ? {
                                        id: String(msg.interactive.button_reply.id || ''),
                                        title: String(msg.interactive.button_reply.title || ''),
                                    }
                                    : msg?.button
                                        ? {
                                            id: String(msg.button.payload || ''),
                                            title: String(msg.button.text || ''),
                                        }
                                        : undefined;
                                const textBody = typeof msg?.text?.body === 'string'
                                    ? msg.text.body
                                    : typeof msg?.text === 'string'
                                        ? msg.text
                                        : undefined;
                                normalizedMessages.push({
                                    waMessageId: msg?.id ? String(msg.id) : undefined,
                                    from: fromPhone.startsWith('+') ? fromPhone : `+${fromPhone}`,
                                    text: textBody,
                                    buttonReply,
                                });
                            }
                        }
                    }
                }
            }
        }
        const payload = {
            storeId: typeof rawParsed.storeId === 'string' ? rawParsed.storeId : undefined,
            wabaId: resolvedWabaId,
            statuses: normalizedStatuses,
            messages: normalizedMessages,
        };
        const storeId = this.resolveStoreIdFromWebhook(payload.storeId, payload.wabaId, resolvedPhoneNumberId);
        const results = [];
        // 1. Delivery & Read status updates (FR-WAP-012)
        if (Array.isArray(payload.statuses)) {
            for (const st of payload.statuses) {
                const msg = this.database.db.waMessages.find((m) => m.waMessageId === st.waMessageId);
                if (msg) {
                    msg.status = st.status;
                    if (msg.orderId) {
                        const ord = this.database.db.orders.get(msg.orderId);
                        if (ord) {
                            ord.events.push({
                                id: (0, node_crypto_1.randomUUID)(),
                                fromStatus: ord.status,
                                toStatus: ord.status,
                                actorType: 'whatsapp_webhook',
                                notes: `WhatsApp message status updated to '${st.status}' (${st.waMessageId})`,
                                createdAt: new Date().toISOString(),
                            });
                        }
                    }
                    results.push({ type: 'status_updated', waMessageId: st.waMessageId, status: st.status });
                }
            }
        }
        // 2. Inbound messages & interactive replies (FR-WAP-006, FR-WAP-013)
        if (storeId && Array.isArray(payload.messages)) {
            for (const inbound of payload.messages) {
                const customerPhone = (0, eg_geo_1.normalizeEgyptianPhone)(inbound.from) ?? inbound.from;
                const rawText = (inbound.buttonReply?.title ?? inbound.text ?? '').trim();
                const buttonId = inbound.buttonReply?.id ?? '';
                const conversation = this.getOrCreateConversation(storeId, customerPhone);
                conversation.lastMessageSnippet = (rawText || buttonId).slice(0, 80);
                conversation.lastMessageAt = new Date().toISOString();
                conversation.unreadCount += 1;
                conversation.updatedAt = conversation.lastMessageAt;
                this.database.db.waMessages.push({
                    id: (0, node_crypto_1.randomUUID)(),
                    storeId,
                    conversationId: conversation.id,
                    customerPhone,
                    direction: 'inbound',
                    content: rawText || buttonId,
                    waMessageId: inbound.waMessageId ?? `wamid.in.${(0, node_crypto_1.randomUUID)().slice(0, 10)}`,
                    status: 'read',
                    costPiasters: 0,
                    createdAt: new Date().toISOString(),
                });
                const normArabic = (0, eg_geo_1.normalizeArabicText)(rawText);
                const upperText = rawText.toUpperCase();
                // Check STOP / إيقاف opt-out keywords (FR-WAP-013)
                if (upperText === 'STOP' ||
                    upperText === 'UNSUBSCRIBE' ||
                    normArabic === (0, eg_geo_1.normalizeArabicText)('إيقاف') ||
                    normArabic === (0, eg_geo_1.normalizeArabicText)('الغاء الاشتراك')) {
                    const customer = this.customers.findByPhone(storeId, customerPhone);
                    if (customer) {
                        customer.whatsappOptedOut = true;
                        customer.marketingConsent = false;
                    }
                    results.push({ type: 'opted_out', customerPhone });
                    continue;
                }
                // Check 2-way COD interactive Confirm / Cancel replies (FR-WAP-006)
                const isConfirm = buttonId.startsWith('confirm:') ||
                    upperText === 'CONFIRM' ||
                    normArabic === (0, eg_geo_1.normalizeArabicText)('تأكيد');
                const isCancel = buttonId.startsWith('cancel:') ||
                    upperText === 'CANCEL' ||
                    normArabic === (0, eg_geo_1.normalizeArabicText)('إلغاء');
                if (isConfirm || isCancel) {
                    const explicitOrderId = buttonId.includes(':') ? buttonId.split(':')[1] : undefined;
                    const order = this.findPendingCodOrder(storeId, customerPhone, explicitOrderId);
                    if (order) {
                        const targetStatus = isConfirm ? 'confirmed' : 'cancelled';
                        if ((0, schemas_1.canTransitionOrderStatus)(order.status, targetStatus)) {
                            const prevStatus = order.status;
                            order.status = targetStatus;
                            order.unconfirmedFlagged = false;
                            order.updatedAt = new Date().toISOString();
                            if (targetStatus === 'cancelled' && order.stockReserved) {
                                this.inventory.restoreOrderStock(storeId, order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })), 'customer_whatsapp_cod_cancelled', order.id, 'customer_whatsapp');
                                order.stockReserved = false;
                            }
                            order.events.push({
                                id: (0, node_crypto_1.randomUUID)(),
                                fromStatus: prevStatus,
                                toStatus: targetStatus,
                                actorType: 'customer_whatsapp',
                                notes: isConfirm
                                    ? 'Customer confirmed COD order via WhatsApp quick-reply'
                                    : 'Customer cancelled COD order via WhatsApp quick-reply (stock restored)',
                                createdAt: order.updatedAt,
                            });
                            await this.notifications.notifyMerchant({
                                storeId,
                                event: isConfirm ? 'order_confirmed' : 'order_cancelled',
                                titleAr: isConfirm
                                    ? `تم تأكيد الطلب #${order.orderNumber} عبر واتساب`
                                    : `قام العميل بإلغاء الطلب #${order.orderNumber} عبر واتساب`,
                                titleEn: isConfirm
                                    ? `Order #${order.orderNumber} confirmed via WhatsApp`
                                    : `Order #${order.orderNumber} cancelled via WhatsApp`,
                                bodyAr: `العميل ${order.customerName} (${customerPhone}) اختار: ${isConfirm ? 'تأكيد' : 'إلغاء'}`,
                                bodyEn: `Customer ${order.customerName} replied ${isConfirm ? 'Confirm' : 'Cancel'}`,
                                payload: { orderId: order.id, orderNumber: order.orderNumber, status: order.status },
                            });
                            results.push({
                                type: isConfirm ? 'cod_confirmed' : 'cod_cancelled',
                                orderId: order.id,
                                orderNumber: order.orderNumber,
                                status: order.status,
                            });
                        }
                    }
                }
            }
        }
        return { processed: results.length, results };
    }
    /**
     * Sweeps unanswered COD orders past configured timeout and flags them "Unconfirmed - needs call" (FR-WAP-006).
     */
    async sweepUnconfirmedCodOrders(nowMs = Date.now(), targetStoreId) {
        let flaggedCount = 0;
        for (const order of this.database.db.orders.values()) {
            if (targetStoreId && order.storeId !== targetStoreId)
                continue;
            if (order.status !== 'pending_confirmation' || order.unconfirmedFlagged)
                continue;
            const conn = this.database.db.waConnections.get(order.storeId);
            const timeoutMinutes = conn?.codTimeoutMinutes ?? 60;
            const ageMs = nowMs - Date.parse(order.createdAt);
            if (ageMs >= timeoutMinutes * 60 * 1000) {
                order.unconfirmedFlagged = true;
                order.updatedAt = new Date(nowMs).toISOString();
                order.events.push({
                    id: (0, node_crypto_1.randomUUID)(),
                    fromStatus: order.status,
                    toStatus: order.status,
                    actorType: 'system',
                    notes: 'Unconfirmed - needs call (no WhatsApp COD confirmation within timeout)',
                    createdAt: order.updatedAt,
                });
                flaggedCount += 1;
                await this.notifications.notifyMerchant({
                    storeId: order.storeId,
                    event: 'unconfirmed_cod',
                    titleAr: `طلب غير مؤكد يحتاج اتصال #${order.orderNumber}`,
                    titleEn: `Unconfirmed COD Order #${order.orderNumber} - Needs Call`,
                    bodyAr: `لم يرد العميل ${order.customerName} على رسالة تأكيد واتساب خلال المهلة المحددة.`,
                    bodyEn: `Customer ${order.customerName} has not replied to WhatsApp COD confirmation.`,
                    payload: { orderId: order.id, orderNumber: order.orderNumber },
                });
            }
        }
        return { flaggedCount };
    }
    /**
     * Monthly WhatsApp message quota & overage metering report (FR-WAP-014).
     */
    getQuotaUsage(storeId) {
        const plan = this.entitlements.getActivePlan(storeId);
        const conn = this.database.db.waConnections.get(storeId);
        const used = conn?.messagesUsedMonth ?? 0;
        const included = plan.limits.whatsappIncludedQuota;
        return {
            planCode: plan.code,
            includedQuota: included,
            messagesUsedMonth: used,
            remainingIncluded: Math.max(0, included - used),
            overageMessages: Math.max(0, used - included),
            extraCostPiastersMonth: conn?.extraCostPiastersMonth ?? 0,
        };
    }
    listMessages(storeId, orderId) {
        const msgs = this.database.db.filterByTenant(storeId, this.database.db.waMessages);
        return orderId ? msgs.filter((m) => m.orderId === orderId) : msgs;
    }
    // ============================================================================
    // Phase 2 — Growth Release: WhatsApp Shared Team Inbox & Merchant Alerts (FR-WAP-009, 017)
    // ============================================================================
    /**
     * Retrieves or initializes a two-way WhatsApp conversation thread with a customer (FR-WAP-009).
     */
    getOrCreateConversation(storeId, customerPhone, customerName, customerId) {
        const cleanPhone = customerPhone.replace(/\D/g, '');
        for (const conv of this.database.db.waConversations.values()) {
            if (conv.storeId === storeId && conv.customerPhone.replace(/\D/g, '') === cleanPhone) {
                if (customerName && !conv.customerName)
                    conv.customerName = customerName;
                if (customerId && !conv.customerId)
                    conv.customerId = customerId;
                return conv;
            }
        }
        const conv = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            customerPhone,
            customerName: customerName || 'زبون متجر',
            customerId,
            status: 'open',
            lastMessageSnippet: '',
            lastMessageAt: new Date().toISOString(),
            unreadCount: 0,
            tags: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        this.database.db.waConversations.set(conv.id, conv);
        return conv;
    }
    /**
     * Lists customer WhatsApp conversations in the merchant shared team inbox (FR-WAP-009).
     */
    listConversations(storeId, filters) {
        return this.database.db
            .filterByTenant(storeId, this.database.db.waConversations.values())
            .filter((c) => {
            if (filters?.status && c.status !== filters.status)
                return false;
            if (filters?.assignedStaffId && c.assignedStaffId !== filters.assignedStaffId)
                return false;
            return true;
        })
            .sort((a, b) => Date.parse(b.lastMessageAt) - Date.parse(a.lastMessageAt));
    }
    /**
     * Gets single conversation details along with linked customer & recent orders.
     */
    getConversationDetails(storeId, conversationId) {
        const conv = this.database.db.assertTenant(storeId, this.database.db.waConversations.get(conversationId));
        const messages = this.database.db
            .filterByTenant(storeId, this.database.db.waMessages)
            .filter((m) => m.conversationId === conversationId || m.customerPhone === conv.customerPhone)
            .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
        const orders = this.database.db
            .filterByTenant(storeId, this.database.db.orders.values())
            .filter((o) => o.customerPhone === conv.customerPhone)
            .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
            .slice(0, 5);
        return { conversation: conv, messages, recentOrders: orders };
    }
    /**
     * Sends a team member reply to the customer on WhatsApp from the Shared Inbox (FR-WAP-009).
     */
    async sendTeamInboxReply(storeId, conversationId, text, staffUser, mediaUrl) {
        const conv = this.database.db.assertTenant(storeId, this.database.db.waConversations.get(conversationId));
        const conn = this.database.db.waConnections.get(storeId);
        if (!conn) {
            throw new common_1.BadRequestException('WhatsApp account not connected for this store');
        }
        const overage = this.meterWhatsappMessage(storeId, conn, 'UTILITY');
        const waResult = await this.database.adapters.whatsapp.sendTextMessage(conv.customerPhone, text);
        const msg = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            conversationId,
            customerPhone: conv.customerPhone,
            direction: 'outbound',
            content: text,
            mediaUrl,
            waMessageId: waResult.messageId,
            status: 'delivered',
            costPiasters: overage,
            createdAt: new Date().toISOString(),
        };
        this.database.db.waMessages.push(msg);
        conv.lastMessageSnippet = text.slice(0, 80);
        conv.lastMessageAt = msg.createdAt;
        conv.updatedAt = msg.createdAt;
        if (conv.status === 'pending') {
            conv.status = 'open';
        }
        return { success: true, message: msg };
    }
    /**
     * Assigns an inbox conversation to a staff member (FR-WAP-009).
     */
    assignConversation(storeId, conversationId, staffId, staffName) {
        const conv = this.database.db.assertTenant(storeId, this.database.db.waConversations.get(conversationId));
        conv.assignedStaffId = staffId;
        conv.assignedStaffName = staffName;
        conv.updatedAt = new Date().toISOString();
        return conv;
    }
    /**
     * Updates conversation triage status (open, pending, resolved).
     */
    updateConversationStatus(storeId, conversationId, status) {
        const conv = this.database.db.assertTenant(storeId, this.database.db.waConversations.get(conversationId));
        conv.status = status;
        conv.updatedAt = new Date().toISOString();
        return conv;
    }
    /**
     * Returns store quick replies or default Egyptian Arabic templates.
     */
    getQuickReplies(storeId) {
        const store = this.database.getStoreOrThrow(storeId);
        if (store.settings.quickReplies && store.settings.quickReplies.length > 0) {
            return store.settings.quickReplies;
        }
        return [
            {
                id: 'qr-1',
                shortcut: '/welcome',
                title: 'ترحيب بالعميل',
                textAr: 'أهلاً بك في متجرنا! يسعدنا تواصلك معنا، كيف يمكننا مساعدتك اليوم؟ 😊',
            },
            {
                id: 'qr-2',
                shortcut: '/instapay',
                title: 'بيانات الدفع عبر إنستاباي',
                textAr: `بيانات التحويل عبر إنستاباي الخاصة بنا: ${store.settings.instapayAddress || 'matjary@instapay'}، برجاء إرسال صورة الإيصال بعد التحويل للتأكيد.`,
            },
            {
                id: 'qr-3',
                shortcut: '/shipping',
                title: 'مدة وتكلفة الشحن',
                textAr: 'التوصيل متاح لجميع محافظات مصر خلال 2-4 أيام عمل عبر شركة بوسطة، والدفع عند الاستلام متاح.',
            },
            {
                id: 'qr-4',
                shortcut: '/returns',
                title: 'سياسة الاستبدال والاسترجاع',
                textAr: 'الاسترجاع والاستبدال متاح خلال 14 يوماً من استلام الطلب بشرط سلامة المنتج وغلافه الأصلي.',
            },
        ];
    }
    /**
     * Configures merchant alerts sent to their own WhatsApp for new orders & low stock (FR-WAP-017).
     */
    async notifyMerchantAlert(storeId, alertType, payload) {
        const store = this.database.getStoreOrThrow(storeId);
        const config = store.settings.merchantAlertsWhatsapp;
        if (!config?.enabled || !config.phone) {
            return { sent: false, reason: 'alerts_disabled' };
        }
        let alertText = '';
        if (alertType === 'new_order' && config.notifyOnNewOrder) {
            alertText = `🔔 *طلب جديد #${payload.orderNumber}!*\nالعميل: ${payload.customerName}\nالإجمالي: ${payload.totalEgp} ج.م.\nيمكنك مراجعة الطلب الآن من لوحة التحكم.`;
        }
        else if (alertType === 'low_stock' && config.notifyOnLowStock) {
            alertText = `⚠️ *تنبيه نفاد كمية!*\nالمنتج: ${payload.productName}\nالمخزون المتبقي: ${payload.currentStock} قطعة فقط!`;
        }
        else if (alertType === 'cancellation' && config.notifyOnCancellation) {
            alertText = `❌ *إلغاء طلب #${payload.orderNumber}*\nقام العميل ${payload.customerName} بإلغاء الطلب عبر واتساب.`;
        }
        if (!alertText) {
            return { sent: false, reason: 'event_toggle_off' };
        }
        const res = await this.database.adapters.whatsapp.sendTextMessage(config.phone, alertText);
        return { sent: true, recipient: config.phone, messageId: res.messageId };
    }
    meterWhatsappMessage(storeId, conn, category) {
        const plan = this.entitlements.getActivePlan(storeId);
        conn.messagesUsedMonth += 1;
        if (conn.messagesUsedMonth <= plan.limits.whatsappIncludedQuota) {
            return 0;
        }
        const overage = category === 'MARKETING' ? MARKETING_OVERAGE_COST_PIASTERS : UTILITY_OVERAGE_COST_PIASTERS;
        conn.extraCostPiastersMonth += overage;
        return overage;
    }
    resolveWabaCredentials(storeId, conn) {
        const enc = this.database.db.credentials.get(`${storeId}:whatsapp:meta_cloud`);
        if (!enc) {
            return conn ? { phoneNumberId: conn.phoneNumberId } : undefined;
        }
        try {
            const dec = this.database.db.vault.decrypt(enc);
            return {
                accessToken: typeof dec.accessToken === 'string' ? dec.accessToken : undefined,
                phoneNumberId: typeof dec.phoneNumberId === 'string' ? dec.phoneNumberId : conn?.phoneNumberId,
            };
        }
        catch {
            return conn ? { phoneNumberId: conn.phoneNumberId } : undefined;
        }
    }
    resolveStoreIdFromWebhook(explicitStoreId, wabaId, phoneNumberId) {
        if (explicitStoreId && this.database.db.stores.has(explicitStoreId)) {
            return explicitStoreId;
        }
        if (wabaId) {
            for (const conn of this.database.db.waConnections.values()) {
                if (conn.wabaId === wabaId)
                    return conn.storeId;
            }
        }
        if (phoneNumberId) {
            for (const conn of this.database.db.waConnections.values()) {
                if (conn.phoneNumberId === phoneNumberId)
                    return conn.storeId;
            }
        }
        return undefined;
    }
    findPendingCodOrder(storeId, customerPhone, explicitOrderId) {
        if (explicitOrderId) {
            const ord = this.database.db.orders.get(explicitOrderId);
            if (ord && ord.storeId === storeId && ord.status === 'pending_confirmation') {
                return ord;
            }
        }
        const candidates = this.database.db
            .filterByTenant(storeId, this.database.db.orders.values())
            .filter((o) => o.customerPhone === customerPhone && o.status === 'pending_confirmation')
            .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        return candidates[0];
    }
    // ========================================================
    // Phase 2 Sprints 14–15: Broadcast Campaigns & WhatsApp Checkout
    // ========================================================
    /**
     * Creates a targeted WhatsApp broadcast campaign for opted-in customer segments (FR-WAP-011).
     */
    createBroadcastCampaign(storeId, actorId, input) {
        this.database.getStoreOrThrow(storeId);
        // Filter customers strictly by segment and consent (FR-WAP-013, NFR-PRV-005)
        const targetSegment = input.segment === 'all' ? undefined : input.segment;
        const candidates = this.customers.listCustomers(storeId, { segment: targetSegment });
        const eligibleRecipients = candidates.filter((c) => c.marketingConsent && !c.whatsappOptedOut);
        const now = new Date().toISOString();
        const campaign = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            name: input.name.trim(),
            segment: input.segment,
            templateName: input.templateName,
            templateLanguage: input.templateLanguage ?? 'ar',
            variables: input.variables ?? {},
            scheduledAt: input.scheduledAt,
            status: input.scheduledAt && new Date(input.scheduledAt) > new Date() ? 'scheduled' : 'draft',
            totalRecipients: eligibleRecipients.length,
            sentCount: 0,
            deliveredCount: 0,
            readCount: 0,
            clickCount: 0,
            createdAt: now,
            updatedAt: now,
        };
        this.database.db.waBroadcastCampaigns.set(campaign.id, campaign);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'whatsapp.broadcast_created',
            entity: 'wa_broadcast_campaign',
            entityId: campaign.id,
            after: { name: campaign.name, segment: campaign.segment, totalRecipients: campaign.totalRecipients },
        });
        return campaign;
    }
    /**
     * Executes or triggers a WhatsApp broadcast campaign (FR-WAP-011).
     */
    async executeBroadcastCampaign(storeId, campaignId) {
        const campaign = this.database.db.assertTenant(storeId, this.database.db.waBroadcastCampaigns.get(campaignId));
        if (campaign.status === 'completed') {
            throw new common_1.BadRequestException('Campaign is already completed');
        }
        const targetSegment = campaign.segment === 'all' ? undefined : campaign.segment;
        const candidates = this.customers.listCustomers(storeId, { segment: targetSegment });
        const recipients = candidates.filter((c) => c.marketingConsent && !c.whatsappOptedOut);
        campaign.status = 'running';
        campaign.updatedAt = new Date().toISOString();
        const conn = this.database.db.waConnections.get(storeId);
        let sent = 0;
        for (const r of recipients) {
            try {
                const msg = await this.database.adapters.whatsapp.sendMessage({
                    storeId,
                    recipientPhone: r.phone,
                    templateName: campaign.templateName,
                    templateVariables: {
                        customer_name: r.name,
                        ...campaign.variables,
                    },
                });
                if (msg.status === 'sent' || msg.status === 'delivered') {
                    sent++;
                    if (conn) {
                        this.meterWhatsappMessage(storeId, conn, 'MARKETING');
                    }
                }
            }
            catch {
                // Individual delivery failure does not halt campaign
            }
        }
        campaign.sentCount = sent;
        campaign.deliveredCount = Math.round(sent * 0.95);
        campaign.readCount = Math.round(sent * 0.85);
        campaign.clickCount = Math.round(sent * 0.35);
        campaign.status = 'completed';
        campaign.updatedAt = new Date().toISOString();
        return campaign;
    }
    listBroadcastCampaigns(storeId) {
        return this.database.db.filterByTenant(storeId, this.database.db.waBroadcastCampaigns.values());
    }
    /**
     * WhatsApp checkout mode: sends full cart summary to merchant's WhatsApp and creates
     * a corresponding order in the dashboard with status "Pending (WhatsApp)" (FR-WAP-003).
     */
    async createWhatsAppCheckoutOrder(storeId, input) {
        const store = this.database.getStoreOrThrow(storeId);
        const normalizedPhone = (0, eg_geo_1.normalizeEgyptianPhone)(input.customerPhone);
        if (!normalizedPhone) {
            throw new common_1.BadRequestException('Invalid Egyptian mobile number for WhatsApp checkout');
        }
        if (!input.items || input.items.length === 0) {
            throw new common_1.BadRequestException('Order must contain at least one item');
        }
        const orderId = (0, node_crypto_1.randomUUID)();
        const orderNumber = store.nextOrderNumber++;
        // Atomically reserve inventory
        await this.inventory.reserveOrderStock(storeId, input.items, orderId, 'whatsapp_checkout');
        // Compute order items & totals
        let subtotalPiasters = 0;
        const orderItems = [];
        const itemDescriptions = [];
        for (const reqItem of input.items) {
            const variant = this.database.db.assertTenant(storeId, this.database.db.variants.get(reqItem.variantId));
            const product = this.database.db.assertTenant(storeId, this.database.db.products.get(variant.productId));
            const lineTotal = variant.pricePiasters * reqItem.quantity;
            subtotalPiasters += lineTotal;
            orderItems.push({
                id: (0, node_crypto_1.randomUUID)(),
                variantId: variant.id,
                productId: product.id,
                titleSnapshot: product.titleAr,
                skuSnapshot: variant.sku,
                optionsSnapshot: variant.options,
                unitPricePiasters: variant.pricePiasters,
                costPricePiasters: variant.costPricePiasters ?? 0,
                quantity: reqItem.quantity,
                totalPiasters: lineTotal,
            });
            itemDescriptions.push(`• ${product.titleAr} (${variant.sku}) x${reqItem.quantity} - ${(0, money_1.formatEgp)(lineTotal)}`);
        }
        const now = new Date().toISOString();
        const order = {
            id: orderId,
            storeId,
            orderNumber,
            customerId: (0, node_crypto_1.randomUUID)(),
            customerName: input.customerName.trim(),
            customerPhone: normalizedPhone,
            status: 'pending_confirmation',
            paymentMethod: 'whatsapp_pending',
            paymentStatus: 'pending',
            fulfilmentStatus: 'unfulfilled',
            shippingMethod: 'courier',
            source: 'whatsapp_checkout',
            subtotalPiasters,
            shippingPiasters: 0,
            discountPiasters: 0,
            codFeePiasters: 0,
            taxPiasters: 0,
            totalPiasters: subtotalPiasters,
            unconfirmedFlagged: false,
            stockReserved: true,
            shippingAddress: input.shippingAddress,
            items: orderItems,
            events: [
                {
                    id: (0, node_crypto_1.randomUUID)(),
                    toStatus: 'pending_confirmation',
                    actorType: 'customer',
                    notes: 'Order initiated via WhatsApp Checkout Mode (FR-WAP-003)',
                    createdAt: now,
                },
            ],
            tags: ['whatsapp_checkout'],
            notes: input.notes,
            language: 'ar',
            createdAt: now,
            updatedAt: now,
        };
        this.database.db.orders.set(order.id, order);
        // Upsert customer
        this.customers.upsertFromOrder({
            storeId,
            name: input.customerName,
            phone: normalizedPhone,
            address: input.shippingAddress,
            orderTotalPiasters: order.totalPiasters,
            marketingConsent: true,
        });
        // Format WhatsApp Arabic message
        const merchantWa = store.whatsappNumber
            ? ((0, eg_geo_1.normalizeEgyptianPhone)(store.whatsappNumber) ?? store.whatsappNumber)
            : (store.contactPhone ? ((0, eg_geo_1.normalizeEgyptianPhone)(store.contactPhone) ?? store.contactPhone) : '+201000000000');
        const cleanMerchantWa = merchantWa.replace(/\+/g, '');
        const addrStr = [input.shippingAddress.streetAddress, input.shippingAddress.building, input.shippingAddress.apartment]
            .filter(Boolean)
            .join(', ');
        const formattedMessage = [
            `🛒 *طلب جديد من متجر ${store.name}*`,
            `رقم الطلب: #${order.orderNumber}`,
            `اسم العميل: ${input.customerName}`,
            `الهاتف: ${normalizedPhone}`,
            `العنوان: ${addrStr}`,
            '',
            '*المنتجات:*',
            ...itemDescriptions,
            '',
            `💰 *الإجمالي:* ${(0, money_1.formatEgp)(order.totalPiasters)}`,
            input.notes ? `ملاحظات: ${input.notes}` : '',
            'بانتظار تأكيدك للطلب وتجهيز الشحن 🚀',
        ]
            .filter(Boolean)
            .join('\n');
        const whatsappDeepLink = `https://wa.me/${cleanMerchantWa}?text=${encodeURIComponent(formattedMessage)}`;
        this.database.recordAudit({
            storeId,
            actorType: 'system',
            actorId: normalizedPhone,
            action: 'orders.created_via_whatsapp_checkout',
            entity: 'order',
            entityId: order.id,
            after: { orderNumber: order.orderNumber, totalPiasters: order.totalPiasters },
        });
        return {
            order,
            whatsappDeepLink,
            formattedMessage,
        };
    }
    // ========================================================
    // Phase 3: WhatsApp Catalog Sync & Smart Chatbot (Milestone M8)
    // ========================================================
    /**
     * Generates Meta Commerce Manager / WhatsApp Business Catalog feed (FR-WAP-015).
     */
    generateMetaCatalogFeed(storeId, format = 'xml') {
        const store = this.database.getStoreOrThrow(storeId);
        const products = Array.from(this.database.db.products.values()).filter((p) => p.storeId === storeId && p.status === 'active');
        const storeUrl = `https://${store.subdomain}.matjary.com`;
        const feedItems = products.map((p) => {
            const firstVariant = p.variants[0];
            const pricePiasters = firstVariant ? firstVariant.pricePiasters : 10000;
            const inStock = p.variants.some((v) => v.stockQty > 0 || v.allowBackorder);
            const img = p.images[0]?.url || 'https://cdn.matjary.com/placeholder.jpg';
            return {
                id: p.id,
                title: p.titleAr,
                description: p.descriptionAr || p.titleAr,
                pricePiasters,
                imageUrl: img,
                inStock,
                brand: store.name,
            };
        });
        if (format === 'json') {
            return this.database.adapters.metaCatalog.generateJsonFeed(store.name, storeUrl, feedItems);
        }
        return this.database.adapters.metaCatalog.generateXmlFeed(store.name, storeUrl, feedItems);
    }
    /**
     * WhatsApp Chatbot configuration and rule-based responder (FR-WAP-016).
     */
    configureChatbot(storeId, actorId, config) {
        this.database.getStoreOrThrow(storeId);
        const record = {
            storeId,
            enabled: config.enabled,
            storeHoursReplyAr: config.storeHoursReplyAr || 'مواعيد العمل: يومياً من 10 صباحاً حتى 10 مساءً عدا الجمعة.',
            returnPolicyReplyAr: config.returnPolicyReplyAr ||
                'سياسة الاسترجاع: يمكنك استرجاع أو استبدال أي منتج خلال 14 يوماً من الاستلام بحالته الأصلية وفق قانون حماية المستهلك.',
            shippingFaqReplyAr: config.shippingFaqReplyAr ||
                'مدة التوصيل: من 1 إلى 2 يوم عمل للقاهرة والجيزة، ومن 2 إلى 4 أيام لباقي المحافظات مع ميزة المعاينة قبل الاستلام.',
            paymentFaqReplyAr: config.paymentFaqReplyAr ||
                'طرق الدفع المتاحة: الدفع عند الاستلام (COD)، البطاقات الائتمانية، المحافظ الإلكترونية، وفودافون كاش / إنستاباي.',
            handoffKeyword: config.handoffKeyword || 'خدمة العملاء',
        };
        this.database.db.waChatbotConfigs.set(storeId, record);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'configure_whatsapp_chatbot',
            entity: 'whatsapp',
            entityType: 'whatsapp_chatbot',
            entityId: storeId,
            metadata: { enabled: record.enabled },
        });
        return record;
    }
    getChatbotConfig(storeId) {
        const existing = this.database.db.waChatbotConfigs.get(storeId);
        if (existing)
            return existing;
        return this.configureChatbot(storeId, 'system', { enabled: true });
    }
    /**
     * Evaluates inbound WhatsApp message against Chatbot intent rules (FR-WAP-016).
     */
    processInboundChatbotMessage(storeId, customerPhone, messageText) {
        const config = this.getChatbotConfig(storeId);
        if (!config.enabled) {
            return { handled: false, intent: 'unhandled' };
        }
        const normText = (0, eg_geo_1.normalizeArabicText)(messageText);
        // 1. Live Agent Handoff intent
        const handoffKey = (0, eg_geo_1.normalizeArabicText)(config.handoffKeyword || 'خدمة العملاء');
        if (normText.includes(handoffKey) ||
            normText.includes('تحدث مع موظف') ||
            normText.includes('كلم موظف') ||
            normText.includes('agent') ||
            normText.includes('human')) {
            return {
                handled: true,
                replyText: 'تم تحويل محادثتك لأحد ممثلي خدمة العملاء وسيقوم بالرد عليك في أقرب وقت. شكراً لتواصلك معنا!',
                intent: 'handoff',
            };
        }
        // 2. Order Tracking lookup intent
        const orderNumMatch = messageText.match(/#?(\d{4,})/);
        if (orderNumMatch && (normText.includes('طلب') || normText.includes('شحن') || normText.includes('فين') || normText.includes('وصل') || normText.includes('order'))) {
            const orderNum = orderNumMatch[1];
            const order = Array.from(this.database.db.orders.values()).find((o) => o.storeId === storeId && String(o.orderNumber) === orderNum);
            if (order) {
                const statusMap = {
                    new: 'قيد المراجعة والتأكيد',
                    confirmed: 'تم التأكيد وجاري تجهيز الشحنة',
                    processing: 'جاري التجهيز والتغليف بالمخزن',
                    ready_for_pickup: 'بانتظار مندوب شركة الشحن',
                    shipped: 'تم تسليم الشحنة لشركة الشحن وهي في طريقها إليك',
                    delivered: 'تم التوصيل بنجاح',
                    cancelled: 'ملغي',
                };
                const statusLabel = statusMap[order.status] || order.status;
                const sh = Array.from(this.database.db.shipments.values()).find((s) => s.orderId === order.id);
                const awbText = sh?.awbNumber ? `\nرقم بوليصة الشحن: ${sh.awbNumber}` : '';
                const replyText = `حالة طلبك رقم #${order.orderNumber} هي: "${statusLabel}".\nالإجمالي: ${(0, money_1.formatEgp)(order.totalPiasters)}${awbText}\nشكراً لتسوقك معنا!`;
                return { handled: true, replyText, intent: 'order_status' };
            }
        }
        // 3. FAQs intents
        if (normText.includes('شحن') || normText.includes('توصيل') || normText.includes('مصاريف الشحن') || normText.includes('shipping')) {
            return { handled: true, replyText: config.shippingFaqReplyAr, intent: 'faq_shipping' };
        }
        if (normText.includes('استرجاع') || normText.includes('تبديل') || normText.includes('ارجاع') || normText.includes('return')) {
            return { handled: true, replyText: config.returnPolicyReplyAr, intent: 'faq_return' };
        }
        if (normText.includes('مواعيد') || normText.includes('شغالين') || normText.includes('فاتحين') || normText.includes('hours')) {
            return { handled: true, replyText: config.storeHoursReplyAr, intent: 'faq_hours' };
        }
        if (normText.includes('دفع') || normText.includes('فيزا') || normText.includes('كاش') || normText.includes('payment')) {
            return { handled: true, replyText: config.paymentFaqReplyAr, intent: 'faq_payment' };
        }
        return { handled: false, intent: 'unhandled' };
    }
};
exports.WhatsappService = WhatsappService;
exports.WhatsappService = WhatsappService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService,
        entitlements_service_js_1.EntitlementsService,
        customers_service_js_1.CustomersService,
        inventory_service_js_1.InventoryService,
        notifications_service_js_1.NotificationsService])
], WhatsappService);
//# sourceMappingURL=whatsapp.service.js.map