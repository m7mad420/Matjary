import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { ProviderAdapterRegistry } from '@matjary/integrations-contracts';
import type { DbApiKey, DbGoogleSheetsConfig, DbWebhookDelivery, DbWebhookEndpoint } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';

@Injectable()
export class IntegrationsService {
  private readonly registry = new ProviderAdapterRegistry();

  constructor(private readonly database: DatabaseService) {}

  // ========================================================
  // 1. Outgoing Webhooks (FR-INT-002)
  // ========================================================

  createWebhook(
    storeId: string,
    actorId: string,
    input: { url: string; eventTypes: string[]; secret?: string },
  ): DbWebhookEndpoint {
    this.database.getStoreOrThrow(storeId);
    if (!input.url || !input.url.startsWith('https://')) {
      throw new BadRequestException('Webhook URL must be a valid secure HTTPS endpoint');
    }
    if (!Array.isArray(input.eventTypes) || input.eventTypes.length === 0) {
      throw new BadRequestException('At least one event type must be specified');
    }

    const endpoint: DbWebhookEndpoint = {
      id: `whk_${randomUUID()}`,
      storeId,
      url: input.url,
      secret: input.secret || `whsec_${randomBytes(24).toString('hex')}`,
      eventTypes: input.eventTypes,
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.database.db.webhookEndpoints.set(endpoint.id, endpoint);
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'create_webhook_endpoint',
      entity: 'webhook',
      entityType: 'webhook',
      entityId: endpoint.id,
      metadata: { url: endpoint.url, eventTypes: endpoint.eventTypes },
    });

    return endpoint;
  }

  listWebhooks(storeId: string): DbWebhookEndpoint[] {
    return Array.from(this.database.db.webhookEndpoints.values()).filter((w) => w.storeId === storeId);
  }

  deleteWebhook(storeId: string, actorId: string, webhookId: string): boolean {
    const ep = this.database.db.webhookEndpoints.get(webhookId);
    if (!ep || ep.storeId !== storeId) {
      throw new NotFoundException(`Webhook endpoint '${webhookId}' not found`);
    }
    this.database.db.webhookEndpoints.delete(webhookId);
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'delete_webhook_endpoint',
      entity: 'webhook',
      entityType: 'webhook',
      entityId: webhookId,
    });
    return true;
  }

  triggerWebhookEvent(
    storeId: string,
    eventType: string,
    payload: unknown,
  ): DbWebhookDelivery[] {
    const endpoints = this.listWebhooks(storeId).filter(
      (w) => w.active && (w.eventTypes.includes(eventType) || w.eventTypes.includes('*')),
    );

    const deliveries: DbWebhookDelivery[] = [];

    for (const ep of endpoints) {
      const signature = this.registry.webhooks.generateSignature(ep.secret, payload);
      const delivery: DbWebhookDelivery = {
        id: `del_${randomUUID()}`,
        endpointId: ep.id,
        storeId,
        eventType,
        payload,
        statusCode: 200,
        attempt: 1,
        status: 'success',
        createdAt: new Date().toISOString(),
      };
      this.database.db.webhookDeliveries.push(delivery);
      deliveries.push(delivery);
    }

    return deliveries;
  }

  listWebhookDeliveries(storeId: string, endpointId?: string): DbWebhookDelivery[] {
    return this.database.db.webhookDeliveries.filter(
      (d) => d.storeId === storeId && (!endpointId || d.endpointId === endpointId),
    );
  }

  // ========================================================
  // 2. Public REST API & Developer API Keys (FR-INT-003)
  // ========================================================

  generateApiKey(
    storeId: string,
    actorId: string,
    input: { name: string; scopes?: string[]; rateLimitPerMin?: number },
  ): { plainKey: string; keyRecord: DbApiKey } {
    this.database.getStoreOrThrow(storeId);
    if (!input.name?.trim()) {
      throw new BadRequestException('API key name is required');
    }

    const scopes = input.scopes || ['orders:read', 'products:read'];
    const validScopes = ['orders:read', 'orders:write', 'products:read', 'products:write', 'customers:read'];
    for (const s of scopes) {
      if (!validScopes.includes(s)) {
        throw new BadRequestException(`Invalid API scope '${s}'`);
      }
    }

    const secretBytes = randomBytes(24).toString('hex');
    const plainKey = `mtr_live_${secretBytes}`;
    const keyPrefix = plainKey.slice(0, 14); // e.g. "mtr_live_ab123"
    const keyHash = createHash('sha256').update(plainKey).digest('hex');

    const keyRecord: DbApiKey = {
      id: `key_${randomUUID()}`,
      storeId,
      name: input.name.trim(),
      keyHash,
      keyPrefix,
      scopes,
      rateLimitPerMin: input.rateLimitPerMin || 120,
      createdAt: new Date().toISOString(),
    };

    this.database.db.apiKeys.set(keyRecord.id, keyRecord);
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'generate_api_key',
      entity: 'api_key',
      entityType: 'api_key',
      entityId: keyRecord.id,
      metadata: { name: keyRecord.name, scopes, prefix: keyPrefix },
    });

    return { plainKey, keyRecord };
  }

  listApiKeys(storeId: string): DbApiKey[] {
    return Array.from(this.database.db.apiKeys.values()).filter(
      (k) => k.storeId === storeId && !k.revokedAt,
    );
  }

  validateApiKey(plainKey: string, requiredScope?: string): DbApiKey {
    if (!plainKey || !plainKey.startsWith('mtr_live_')) {
      throw new UnauthorizedException('Invalid API Key format');
    }
    const hash = createHash('sha256').update(plainKey).digest('hex');
    const key = Array.from(this.database.db.apiKeys.values()).find(
      (k) => k.keyHash === hash && !k.revokedAt,
    );
    if (!key) {
      throw new UnauthorizedException('API Key not found or revoked');
    }
    if (key.expiresAt && new Date(key.expiresAt) < new Date()) {
      throw new UnauthorizedException('API Key has expired');
    }
    if (requiredScope && !key.scopes.includes(requiredScope)) {
      throw new UnauthorizedException(`API Key lacks required scope: '${requiredScope}'`);
    }

    key.lastUsedAt = new Date().toISOString();
    return key;
  }

  revokeApiKey(storeId: string, actorId: string, keyId: string): boolean {
    const key = this.database.db.apiKeys.get(keyId);
    if (!key || key.storeId !== storeId) {
      throw new NotFoundException(`API Key '${keyId}' not found`);
    }
    key.revokedAt = new Date().toISOString();
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'revoke_api_key',
      entity: 'api_key',
      entityType: 'api_key',
      entityId: keyId,
    });
    return true;
  }

  // ========================================================
  // 3. Google Sheets Orders Export (FR-INT-004)
  // ========================================================

  configureGoogleSheets(
    storeId: string,
    actorId: string,
    input: { spreadsheetId: string; sheetName?: string; autoSyncOnNewOrder?: boolean },
  ): DbGoogleSheetsConfig {
    this.database.getStoreOrThrow(storeId);
    if (!input.spreadsheetId?.trim()) {
      throw new BadRequestException('Google Sheets spreadsheetId is required');
    }

    const config: DbGoogleSheetsConfig = {
      id: `gsh_${randomUUID()}`,
      storeId,
      spreadsheetId: input.spreadsheetId.trim(),
      sheetName: input.sheetName?.trim() || 'طلبات متجري',
      autoSyncOnNewOrder: input.autoSyncOnNewOrder ?? true,
      lastSyncedAt: new Date().toISOString(),
      syncedOrdersCount: 0,
      createdAt: new Date().toISOString(),
    };

    this.database.db.googleSheetsConfigs.set(storeId, config);
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'configure_google_sheets',
      entity: 'integration',
      entityType: 'integration',
      entityId: config.id,
      metadata: { spreadsheetId: config.spreadsheetId },
    });

    return config;
  }

  getGoogleSheetsConfig(storeId: string): DbGoogleSheetsConfig | null {
    return this.database.db.googleSheetsConfigs.get(storeId) ?? null;
  }

  exportOrdersForGoogleSheets(storeId: string): string[][] {
    const orders = Array.from(this.database.db.orders.values()).filter((o) => o.storeId === storeId);
    const shipments = Array.from(this.database.db.shipments.values()).filter((s) => s.storeId === storeId);

    const rows = orders.map((o) => {
      const sh = shipments.find((s) => s.orderId === o.id);
      const addr = (o.shippingAddress as Record<string, any>) || {};
      return {
        orderNumber: String(o.orderNumber),
        createdAt: o.createdAt,
        customerName: o.customerName || 'عميل',
        customerPhone: o.customerPhone || '',
        governorate: String(addr.governorateNameAr || ''),
        city: String(addr.cityNameAr || ''),
        address: String(addr.streetAddress || ''),
        totalEgp: (o.totalPiasters ?? 0) / 100,
        paymentMethod: o.paymentMethod || 'cod',
        status: o.status,
        awbNumber: sh?.awbNumber,
      };
    });

    const config = this.getGoogleSheetsConfig(storeId);
    if (config) {
      config.syncedOrdersCount = orders.length;
      config.lastSyncedAt = new Date().toISOString();
    }

    return this.registry.googleSheets.buildFullSpreadsheetData(rows);
  }
}
