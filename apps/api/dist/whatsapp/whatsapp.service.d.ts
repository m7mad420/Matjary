import type { DbOrder, DbWaBroadcastCampaign, DbWaChatbotConfig, DbWaConnection, DbWaConversation, DbWaMessage, DbWaTemplate } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
import { CustomersService } from '../customers/customers.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
export declare class WhatsappService {
    private readonly database;
    private readonly entitlements;
    private readonly customers;
    private readonly inventory;
    private readonly notifications;
    constructor(database: DatabaseService, entitlements: EntitlementsService, customers: CustomersService, inventory: InventoryService, notifications: NotificationsService);
    /**
     * Connects merchant WhatsApp Business Account via Meta Embedded Signup & provisions default AR/EN template library (FR-WAP-004, 007).
     */
    connectEmbeddedSignup(storeId: string, actorId: string, input: {
        wabaId: string;
        phoneNumberId: string;
        displayPhone: string;
        displayName: string;
        accessToken: string;
        codTimeoutMinutes?: number;
    }): {
        connection: DbWaConnection;
        templates: DbWaTemplate[];
    };
    getConnection(storeId: string): DbWaConnection | undefined;
    updateEventToggles(storeId: string, actorId: string, input: {
        eventToggles?: Record<string, boolean>;
        codTimeoutMinutes?: number;
    }): DbWaConnection;
    listTemplates(storeId: string): DbWaTemplate[];
    submitCustomTemplate(storeId: string, actorId: string, input: {
        name: string;
        category: 'UTILITY' | 'MARKETING';
        language: 'ar' | 'en';
        bodyText: string;
        buttons?: string[];
        autoApproveForTest?: boolean;
    }): DbWaTemplate;
    isCodConfirmationEnabled(storeId: string): boolean;
    /**
     * Sends automated order-lifecycle WhatsApp message with quota metering & interactive COD buttons (FR-WAP-005, 006, 014).
     */
    sendOrderEventMessage(storeId: string, order: DbOrder, eventKey: 'order_placed' | 'cod_confirmation' | 'order_shipped' | 'out_for_delivery' | 'order_delivered' | 'order_cancelled', extraVars?: {
        trackingUrl?: string;
    }): Promise<DbWaMessage | undefined>;
    /**
     * Sends marketing message strictly enforcing explicit checkout opt-in & STOP/إيقاف opt-out (FR-WAP-013).
     */
    sendMarketingMessage(storeId: string, actorId: string, params: {
        customerPhone: string;
        templateName: string;
        bodyText?: string;
    }): Promise<DbWaMessage>;
    /**
     * X-Hub-Signature-256 verified Meta WhatsApp webhook ingest for:
     * 1) Delivery/read statuses (sent -> delivered -> read -> failed) (FR-WAP-012)
     * 2) STOP / إيقاف opt-out enforcement (FR-WAP-013)
     * 3) 2-way COD interactive button replies (Confirm/تأكيد & Cancel/إلغاء) (FR-WAP-006)
     */
    handleMetaWebhook(rawPayload: string, signatureHeader: string, appSecretOverride?: string): Promise<{
        processed: number;
        results: Record<string, unknown>[];
    }>;
    /**
     * Sweeps unanswered COD orders past configured timeout and flags them "Unconfirmed - needs call" (FR-WAP-006).
     */
    sweepUnconfirmedCodOrders(nowMs?: number, targetStoreId?: string): Promise<{
        flaggedCount: number;
    }>;
    /**
     * Monthly WhatsApp message quota & overage metering report (FR-WAP-014).
     */
    getQuotaUsage(storeId: string): {
        planCode: "starter" | "growth" | "pro" | "free_trial";
        includedQuota: number;
        messagesUsedMonth: number;
        remainingIncluded: number;
        overageMessages: number;
        extraCostPiastersMonth: number;
    };
    listMessages(storeId: string, orderId?: string): DbWaMessage[];
    /**
     * Retrieves or initializes a two-way WhatsApp conversation thread with a customer (FR-WAP-009).
     */
    getOrCreateConversation(storeId: string, customerPhone: string, customerName?: string, customerId?: string): DbWaConversation;
    /**
     * Lists customer WhatsApp conversations in the merchant shared team inbox (FR-WAP-009).
     */
    listConversations(storeId: string, filters?: {
        status?: 'open' | 'pending' | 'resolved';
        assignedStaffId?: string;
    }): DbWaConversation[];
    /**
     * Gets single conversation details along with linked customer & recent orders.
     */
    getConversationDetails(storeId: string, conversationId: string): {
        conversation: DbWaConversation;
        messages: DbWaMessage[];
        recentOrders: DbOrder[];
    };
    /**
     * Sends a team member reply to the customer on WhatsApp from the Shared Inbox (FR-WAP-009).
     */
    sendTeamInboxReply(storeId: string, conversationId: string, text: string, staffUser?: {
        id: string;
        name: string;
    }, mediaUrl?: string): Promise<{
        success: boolean;
        message: DbWaMessage;
    }>;
    /**
     * Assigns an inbox conversation to a staff member (FR-WAP-009).
     */
    assignConversation(storeId: string, conversationId: string, staffId: string, staffName: string): DbWaConversation;
    /**
     * Updates conversation triage status (open, pending, resolved).
     */
    updateConversationStatus(storeId: string, conversationId: string, status: 'open' | 'pending' | 'resolved'): DbWaConversation;
    /**
     * Returns store quick replies or default Egyptian Arabic templates.
     */
    getQuickReplies(storeId: string): {
        id: string;
        shortcut: string;
        title: string;
        textAr: string;
        textEn?: string;
    }[];
    /**
     * Configures merchant alerts sent to their own WhatsApp for new orders & low stock (FR-WAP-017).
     */
    notifyMerchantAlert(storeId: string, alertType: 'new_order' | 'low_stock' | 'cancellation', payload: {
        orderNumber?: number;
        totalEgp?: number;
        customerName?: string;
        productName?: string;
        currentStock?: number;
    }): Promise<{
        sent: boolean;
        reason: string;
        recipient?: undefined;
        messageId?: undefined;
    } | {
        sent: boolean;
        recipient: string;
        messageId: string;
        reason?: undefined;
    }>;
    private meterWhatsappMessage;
    private resolveWabaCredentials;
    private resolveStoreIdFromWebhook;
    private findPendingCodOrder;
    /**
     * Creates a targeted WhatsApp broadcast campaign for opted-in customer segments (FR-WAP-011).
     */
    createBroadcastCampaign(storeId: string, actorId: string, input: {
        name: string;
        segment: 'all' | 'new' | 'repeat' | 'vip' | 'inactive' | 'refused_delivery';
        templateName: string;
        templateLanguage?: string;
        variables?: Record<string, string>;
        scheduledAt?: string;
    }): DbWaBroadcastCampaign;
    /**
     * Executes or triggers a WhatsApp broadcast campaign (FR-WAP-011).
     */
    executeBroadcastCampaign(storeId: string, campaignId: string): Promise<DbWaBroadcastCampaign>;
    listBroadcastCampaigns(storeId: string): DbWaBroadcastCampaign[];
    /**
     * WhatsApp checkout mode: sends full cart summary to merchant's WhatsApp and creates
     * a corresponding order in the dashboard with status "Pending (WhatsApp)" (FR-WAP-003).
     */
    createWhatsAppCheckoutOrder(storeId: string, input: {
        customerName: string;
        customerPhone: string;
        shippingAddress: {
            governorateId?: string;
            cityId?: string;
            streetAddress: string;
            building?: string;
            floor?: string;
            apartment?: string;
            landmark?: string;
        };
        items: Array<{
            variantId: string;
            quantity: number;
        }>;
        notes?: string;
    }): Promise<{
        order: DbOrder;
        whatsappDeepLink: string;
        formattedMessage: string;
    }>;
    /**
     * Generates Meta Commerce Manager / WhatsApp Business Catalog feed (FR-WAP-015).
     */
    generateMetaCatalogFeed(storeId: string, format?: 'xml' | 'json'): string | Record<string, unknown>;
    /**
     * WhatsApp Chatbot configuration and rule-based responder (FR-WAP-016).
     */
    configureChatbot(storeId: string, actorId: string, config: {
        enabled: boolean;
        storeHoursReplyAr?: string;
        returnPolicyReplyAr?: string;
        shippingFaqReplyAr?: string;
        paymentFaqReplyAr?: string;
        handoffKeyword?: string;
    }): DbWaChatbotConfig;
    getChatbotConfig(storeId: string): DbWaChatbotConfig;
    /**
     * Evaluates inbound WhatsApp message against Chatbot intent rules (FR-WAP-016).
     */
    processInboundChatbotMessage(storeId: string, customerPhone: string, messageText: string): {
        handled: boolean;
        replyText?: string;
        intent: 'order_status' | 'faq_shipping' | 'faq_return' | 'faq_hours' | 'faq_payment' | 'handoff' | 'unhandled';
    };
}
//# sourceMappingURL=whatsapp.service.d.ts.map