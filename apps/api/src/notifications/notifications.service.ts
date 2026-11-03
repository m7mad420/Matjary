import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Subject, filter, map, type Observable } from 'rxjs';
import type { DbNotification, DbNotificationTemplate } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';

export interface RealtimeStoreEvent {
  storeId: string;
  event: string;
  data: Record<string, unknown>;
  timestamp: string;
}

export interface WebPushSubscriptionRecord {
  id: string;
  storeId: string;
  userId: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  createdAt: string;
}

const DEFAULT_MERCHANT_PREFS: Record<string, Array<DbNotification['channel']>> = {
  new_order: ['in_app', 'web_push', 'email'],
  order_confirmed: ['in_app'],
  order_cancelled: ['in_app', 'email'],
  low_stock: ['in_app', 'email'],
  subscription_renewal: ['in_app', 'email', 'whatsapp'],
  unconfirmed_cod: ['in_app', 'web_push'],
};

@Injectable()
export class NotificationsService {
  private readonly realtimeStream$ = new Subject<RealtimeStoreEvent>();
  private readonly webPushSubscriptions = new Map<string, WebPushSubscriptionRecord>();
  private readonly vapidPublicKey =
    'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';

  constructor(private readonly database: DatabaseService) {}

  getVapidConfig() {
    return {
      publicKey: this.vapidPublicKey,
      protocol: 'VAPID-RFC8292',
    };
  }

  registerWebPushSubscription(
    storeId: string,
    userId: string,
    sub: { endpoint: string; keys: { p256dh: string; auth: string } },
  ) {
    this.database.getStoreOrThrow(storeId);
    const record: WebPushSubscriptionRecord = {
      id: randomUUID(),
      storeId,
      userId,
      endpoint: sub.endpoint,
      keys: sub.keys,
      createdAt: new Date().toISOString(),
    };
    this.webPushSubscriptions.set(record.id, record);
    return record;
  }

  getMerchantPreferences(storeId: string): Record<string, string[]> {
    this.database.getStoreOrThrow(storeId);
    const stored = this.database.db.notificationPrefs.get(storeId);
    return stored ? structuredClone(stored) : structuredClone(DEFAULT_MERCHANT_PREFS);
  }

  updateMerchantPreferences(storeId: string, actorId: string, prefs: Record<string, string[]>) {
    this.database.getStoreOrThrow(storeId);
    this.database.db.notificationPrefs.set(storeId, structuredClone(prefs));
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'notifications.preferences_updated',
      entity: 'notification_preferences',
      after: prefs,
    });
    return this.getMerchantPreferences(storeId);
  }

  /**
   * Real-time Server-Sent Events (SSE) stream scoped strictly to tenant storeId (FR-ORD-003, COM-002).
   */
  subscribeStoreEvents(storeId: string): Observable<{ data: RealtimeStoreEvent }> {
    this.database.getStoreOrThrow(storeId);
    return this.realtimeStream$.pipe(
      filter((evt) => evt.storeId === storeId),
      map((evt) => ({ data: evt })),
    );
  }

  emitRealtimeEvent(storeId: string, event: string, data: Record<string, unknown>) {
    this.realtimeStream$.next({
      storeId,
      event,
      data,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Dispatches merchant notifications according to configured preferences across in_app, web_push, email, sms, whatsapp.
   */
  async notifyMerchant(params: {
    storeId: string;
    event: string;
    titleAr: string;
    titleEn: string;
    bodyAr: string;
    bodyEn: string;
    payload?: Record<string, unknown>;
  }): Promise<DbNotification[]> {
    const store = this.database.getStoreOrThrow(params.storeId);
    const lang = store.defaultLanguage;
    const title = lang === 'ar' ? params.titleAr : params.titleEn;
    const body = lang === 'ar' ? params.bodyAr : params.bodyEn;
    const prefs = this.getMerchantPreferences(params.storeId);
    const channels = (prefs[params.event] ?? ['in_app']) as Array<DbNotification['channel']>;

    this.emitRealtimeEvent(params.storeId, params.event, {
      title,
      body,
      ...(params.payload ?? {}),
    });

    const created: DbNotification[] = [];
    for (const channel of channels) {
      const recipient =
        channel === 'email'
          ? store.contactEmail || 'merchant@matjary.com'
          : channel === 'sms' || channel === 'whatsapp'
            ? store.whatsappNumber
            : store.id;

      const notif = await this.sendChannelNotification({
        storeId: params.storeId,
        channel,
        recipient,
        event: params.event,
        title,
        body,
        language: lang,
      });
      created.push(notif);
    }

    return created;
  }

  /**
   * Sends customer notification in the exact language used at checkout (FR-NTF-004),
   * with optional SMS fallback when WhatsApp fails (FR-NTF-005).
   */
  async notifyCustomer(params: {
    storeId: string;
    event: string;
    channel: DbNotification['channel'];
    recipient: string;
    language: 'ar' | 'en';
    titleAr: string;
    titleEn: string;
    bodyAr: string;
    bodyEn: string;
    smsFallbackOnWhatsappFailure?: boolean;
  }): Promise<DbNotification> {
    const title = params.language === 'ar' ? params.titleAr : params.titleEn;
    const body = params.language === 'ar' ? params.bodyAr : params.bodyEn;

    const notif = await this.sendChannelNotification({
      storeId: params.storeId,
      channel: params.channel,
      recipient: params.recipient,
      event: params.event,
      title,
      body,
      language: params.language,
    });

    if (
      notif.status === 'failed' &&
      params.channel === 'whatsapp' &&
      params.smsFallbackOnWhatsappFailure !== false &&
      params.recipient.startsWith('+20')
    ) {
      return this.sendChannelNotification({
        storeId: params.storeId,
        channel: 'sms',
        recipient: params.recipient,
        event: `${params.event}_sms_fallback`,
        title,
        body,
        language: params.language,
      });
    }

    return notif;
  }

  async sendChannelNotification(params: {
    storeId: string;
    channel: DbNotification['channel'];
    recipient: string;
    event: string;
    title: string;
    body: string;
    language: 'ar' | 'en';
  }): Promise<DbNotification> {
    const record: DbNotification = {
      id: randomUUID(),
      storeId: params.storeId,
      channel: params.channel,
      recipient: params.recipient,
      event: params.event,
      title: params.title,
      body: params.body,
      language: params.language,
      status: 'queued',
      attempts: 1,
      read: false,
      createdAt: new Date().toISOString(),
    };

    try {
      if (params.channel === 'email') {
        await this.database.adapters.email.sendTransactionalEmail({
          to: params.recipient,
          subject: params.title,
          bodyHtml: `<p>${params.body}</p>`,
          locale: params.language,
        });
        record.status = 'sent';
      } else if (params.channel === 'sms') {
        const res = await this.database.adapters.sms.sendMessage({
          storeId: params.storeId,
          recipientPhone: params.recipient,
          messageText: `${params.title}: ${params.body}`,
        });
        record.status = res.status === 'failed' ? 'failed' : 'sent';
      } else if (params.channel === 'whatsapp') {
        const res = await this.database.adapters.whatsapp.sendMessage({
          storeId: params.storeId,
          recipientPhone: params.recipient,
          messageText: params.body,
        });
        record.status = res.status === 'failed' ? 'failed' : 'sent';
      } else {
        // in_app and web_push
        record.status = 'delivered';
      }
    } catch {
      record.status = 'failed';
    }

    this.database.db.notifications.push(record);
    if (record.status === 'failed') {
      this.database.enqueueOutbox(params.storeId, 'notification.retry', {
        notificationId: record.id,
        nextBackoffMs: this.computeExponentialBackoffMs(record.attempts),
      });
    }
    return record;
  }

  computeExponentialBackoffMs(attempts: number): number {
    return Math.min(3600 * 1000, 1000 * Math.pow(2, Math.max(0, attempts)));
  }

  /**
   * Retries failed/queued notifications with exponential backoff (FR-NTF-006).
   */
  async retryFailedNotifications(storeId?: string, maxAttempts = 5) {
    let retried = 0;
    let recovered = 0;

    for (const notif of this.database.db.notifications) {
      if (storeId && notif.storeId !== storeId) continue;
      if (notif.status !== 'failed' || notif.attempts >= maxAttempts) continue;

      retried += 1;
      notif.attempts += 1;
      try {
        if (notif.channel === 'email') {
          await this.database.adapters.email.sendTransactionalEmail({
            to: notif.recipient,
            subject: notif.title,
            bodyHtml: `<p>${notif.body}</p>`,
            locale: notif.language,
          });
          notif.status = 'sent';
          recovered += 1;
        } else if (notif.channel === 'sms') {
          const r = await this.database.adapters.sms.sendMessage({
            storeId: notif.storeId,
            recipientPhone: notif.recipient,
            messageText: notif.body,
          });
          if (r.status !== 'failed') {
            notif.status = 'sent';
            recovered += 1;
          }
        } else if (notif.channel === 'whatsapp') {
          const r = await this.database.adapters.whatsapp.sendMessage({
            storeId: notif.storeId,
            recipientPhone: notif.recipient,
            messageText: notif.body,
          });
          if (r.status !== 'failed') {
            notif.status = 'sent';
            recovered += 1;
          }
        }
      } catch {
        notif.status = 'failed';
      }
    }

    return { retried, recovered };
  }

  listNotifications(storeId: string, unreadOnly = false) {
    const items = this.database.db.filterByTenant(storeId, this.database.db.notifications);
    const filtered = unreadOnly ? items.filter((n) => !n.read) : items;
    return [...filtered].reverse();
  }

  markAsRead(storeId: string, notificationId: string) {
    const notif = this.database.db.notifications.find((n) => n.id === notificationId);
    const checked = this.database.db.assertTenant(storeId, notif);
    checked.read = true;
    return checked;
  }

  // ============================================================================
  // Phase 2 — Growth Release: Customizable Notification Content & SMS Fallback (FR-NTF-003, FR-NTF-005)
  // ============================================================================

  /**
   * Configures a custom notification template for an event and channel (FR-NTF-003).
   */
  setCustomTemplate(
    storeId: string,
    input: {
      event: string;
      channel: 'email' | 'sms' | 'whatsapp';
      titleAr: string;
      bodyAr: string;
      titleEn?: string;
      bodyEn?: string;
    },
  ): DbNotificationTemplate {
    this.database.getStoreOrThrow(storeId);
    const id = `${storeId}:${input.event}:${input.channel}`;
    const tpl: DbNotificationTemplate = {
      id,
      storeId,
      event: input.event,
      channel: input.channel,
      titleAr: input.titleAr,
      bodyAr: input.bodyAr,
      titleEn: input.titleEn,
      bodyEn: input.bodyEn,
      enabled: true,
      variables: ['store_name', 'order_number', 'customer_name', 'total_egp', 'tracking_url'],
    };
    this.database.db.customNotificationTemplates.set(id, tpl);
    return tpl;
  }

  /**
   * Lists customized notification templates for store.
   */
  listCustomTemplates(storeId: string): DbNotificationTemplate[] {
    return this.database.db.filterByTenant(storeId, this.database.db.customNotificationTemplates.values());
  }

  /**
   * Renders notification message with variable interpolation (FR-NTF-003).
   */
  renderContent(
    storeId: string,
    event: string,
    channel: 'email' | 'sms' | 'whatsapp',
    vars: Record<string, string>,
    defaultTitle: string,
    defaultBody: string,
  ): { title: string; body: string } {
    const id = `${storeId}:${event}:${channel}`;
    const tpl = this.database.db.customNotificationTemplates.get(id);
    if (!tpl || !tpl.enabled) {
      return { title: defaultTitle, body: defaultBody };
    }

    let title = tpl.titleAr;
    let body = tpl.bodyAr;
    for (const [k, v] of Object.entries(vars)) {
      title = title.replaceAll(`{{${k}}}`, v);
      body = body.replaceAll(`{{${k}}}`, v);
    }
    return { title, body };
  }

  /**
   * Sends an urgent notification via WhatsApp with automatic SMS fallback upon failure (FR-NTF-005).
   */
  async sendWithSmsFallback(
    storeId: string,
    phone: string,
    text: string,
    options?: { forceSms?: boolean },
  ): Promise<{ delivered: boolean; channelUsed: 'whatsapp' | 'sms'; fallbackTriggered: boolean }> {
    if (!options?.forceSms) {
      try {
        const waResult = await this.database.adapters.whatsapp.sendTextMessage(phone, text, storeId);
        if (waResult.status !== 'failed') {
          return { delivered: true, channelUsed: 'whatsapp', fallbackTriggered: false };
        }
      } catch {
        // WhatsApp failed; initiate SMS fallback
      }
    }

    // Fallback to Egyptian SMS gateway (FR-NTF-005)
    await this.database.adapters.sms.sendMessage({
      storeId,
      recipientPhone: phone,
      messageText: text,
    });
    return { delivered: true, channelUsed: 'sms', fallbackTriggered: true };
  }
}
