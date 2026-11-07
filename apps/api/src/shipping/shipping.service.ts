import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { EGYPTIAN_GOVERNORATES, getCityById, getGovernorateById } from '@matjary/eg-geo';
import { ShippingZoneSchema, canTransitionOrderStatus, type OrderStatus } from '@matjary/schemas';
import type { DbCourierPickup, DbOrder, DbShipment, DbShippingZone } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
import { validateWithZod } from '../core/types.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';

@Injectable()
export class ShippingService {
  constructor(
    private readonly database: DatabaseService,
    private readonly entitlements: EntitlementsService,
    private readonly whatsapp: WhatsappService,
    private readonly notifications: NotificationsService,
  ) {}

  listGovernorates() {
    return EGYPTIAN_GOVERNORATES;
  }

  // ========================================================
  // 1. Shipping Zones & Rate Calculation (FR-SHP-001..004)
  // ========================================================

  createZone(storeId: string, actorId: string, rawInput: unknown): DbShippingZone {
    const store = this.database.getStoreOrThrow(storeId);
    const input = validateWithZod(ShippingZoneSchema, rawInput);

    for (const govId of input.governorateIds) {
      if (!getGovernorateById(govId)) {
        throw new BadRequestException(`Unknown Egyptian governorate ID '${govId}'`);
      }
    }

    const zone: DbShippingZone = {
      id: randomUUID(),
      storeId,
      nameAr: input.nameAr,
      nameEn: input.nameEn,
      governorateIds: input.governorateIds.map((id) => getGovernorateById(id)!.id),
      flatRatePiasters: input.flatRatePiasters,
      freeShippingAbovePiasters: input.freeShippingAbovePiasters,
      extraKgRatePiasters: input.extraKgRatePiasters,
      perItemSurchargePiasters: input.perItemSurchargePiasters,
      estimatedDeliveryAr: input.estimatedDeliveryAr,
      estimatedDeliveryEn: input.estimatedDeliveryEn,
      codAvailable: input.codAvailable,
    };
    this.database.db.shippingZones.set(zone.id, zone);
    store.checklist.shippingConfigured = true;

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'shipping.zone_created',
      entity: 'shipping_zone',
      entityId: zone.id,
    });

    return zone;
  }

  listZones(storeId: string): DbShippingZone[] {
    return this.database.db.filterByTenant(storeId, this.database.db.shippingZones.values());
  }

  deleteZone(storeId: string, actorId: string, zoneId: string) {
    const zone = this.database.db.assertTenant(storeId, this.database.db.shippingZones.get(zoneId));
    this.database.db.shippingZones.delete(zone.id);
    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'shipping.zone_deleted',
      entity: 'shipping_zone',
      entityId: zoneId,
    });
    return { deleted: true, zoneId };
  }

  /**
   * Computes shipping fee in integer piasters supporting flat rates, free-over threshold,
   * extra-kg weight rate, per-item surcharge, self-delivery, and store pickup (FR-SHP-001..004).
   */
  calculateShippingQuote(
    storeId: string,
    params: {
      governorateId: string;
      cityId: string;
      shippingMethod: 'courier' | 'self_delivery' | 'pickup';
      subtotalPiasters: number;
      totalWeightGrams: number;
      totalItemsCount: number;
    },
  ) {
    this.database.getStoreOrThrow(storeId);
    const gov = getGovernorateById(params.governorateId);
    if (!gov) {
      throw new BadRequestException(`Invalid Egyptian governorate '${params.governorateId}' (FR-PAY-002)`);
    }
    const city = getCityById(gov.id, params.cityId);
    if (!city) {
      throw new BadRequestException(
        `City '${params.cityId}' does not belong to governorate '${gov.nameEn}' (FR-PAY-002)`,
      );
    }

    if (params.shippingMethod === 'pickup') {
      return {
        shippingPiasters: 0,
        codAvailable: true,
        estimatedDeliveryAr: 'استلام من الفرع',
        estimatedDeliveryEn: 'Store Pickup',
        governorate: gov,
        city,
      };
    }

    const zones = this.listZones(storeId);
    const matchedZone =
      zones.find((z) => z.governorateIds.includes(gov.id)) ?? zones[0];

    if (!matchedZone) {
      return {
        shippingPiasters: 6000,
        codAvailable: true,
        estimatedDeliveryAr: gov.defaultDeliveryDays,
        estimatedDeliveryEn: '2-4 business days',
        governorate: gov,
        city,
      };
    }

    if (
      matchedZone.freeShippingAbovePiasters !== undefined &&
      params.subtotalPiasters >= matchedZone.freeShippingAbovePiasters
    ) {
      return {
        zoneId: matchedZone.id,
        shippingPiasters: 0,
        codAvailable: matchedZone.codAvailable,
        estimatedDeliveryAr: matchedZone.estimatedDeliveryAr,
        estimatedDeliveryEn: matchedZone.estimatedDeliveryEn,
        governorate: gov,
        city,
      };
    }

    const extraKg = Math.max(0, Math.ceil((params.totalWeightGrams - 1000) / 1000));
    const weightFee = extraKg * matchedZone.extraKgRatePiasters;
    const itemSurcharge = params.totalItemsCount * matchedZone.perItemSurchargePiasters;
    const shippingPiasters = matchedZone.flatRatePiasters + weightFee + itemSurcharge;

    return {
      zoneId: matchedZone.id,
      shippingPiasters,
      codAvailable: matchedZone.codAvailable,
      estimatedDeliveryAr: matchedZone.estimatedDeliveryAr,
      estimatedDeliveryEn: matchedZone.estimatedDeliveryEn,
      governorate: gov,
      city,
    };
  }

  // ========================================================
  // 2. Bosta Courier Integration & Outage Retry Queue
  // ========================================================

  async connectCourier(storeId: string, actorId: string, apiKey: string, carrier = 'bosta') {
    this.database.getStoreOrThrow(storeId);
    this.entitlements.assertCourierIntegrationsAllowed(storeId, carrier);

    const adapter = this.database.adapters.getCourier(carrier);
    const isValid = await adapter.validateApiKey(apiKey);
    if (!isValid) {
      throw new BadRequestException(`Invalid ${carrier} courier API key`);
    }

    const encrypted = this.database.db.vault.encrypt(storeId, `courier:${carrier}`, {
      apiKey: apiKey.trim(),
      connectedAt: new Date().toISOString(),
    });
    this.database.db.credentials.set(`${storeId}:courier:${carrier}`, encrypted);

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'shipping.courier_connected',
      entity: 'integration',
      entityId: `${storeId}:courier:${carrier}`,
      after: { carrier },
    });

    return { connected: true, carrier };
  }

  /**
   * Creates single Bosta shipment with COD amount, AWB & label PDF URL.
   * Gracefully queues shipment for background retry if Bosta API is experiencing an outage (FR-SHP-006, 007, NFR-AVL-006).
   */
  async createShipment(
    storeId: string,
    actorId: string,
    orderId: string,
    options?: { carrier?: string; notes?: string },
  ): Promise<DbShipment> {
    const carrier = options?.carrier ?? 'bosta';
    const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));

    const shippableStatuses: OrderStatus[] = ['confirmed', 'processing', 'ready_to_ship'];
    if (!shippableStatuses.includes(order.status as OrderStatus)) {
      throw new ConflictException(
        `Order #${order.orderNumber} in status '${order.status}' cannot be shipped (must be confirmed, processing, or ready_to_ship)`,
      );
    }

    const credRecord = this.database.db.credentials.get(`${storeId}:courier:${carrier}`);
    if (!credRecord) {
      throw new BadRequestException(`Courier '${carrier}' is not connected for this store`);
    }
    // Decrypt in memory to verify envelope vault integrity
    const decrypted = this.database.db.vault.decrypt(credRecord);
    if (!decrypted.apiKey) {
      throw new BadRequestException('Corrupted courier credentials');
    }

    const reqPayload = this.buildShipmentRequest(storeId, order, options?.notes);
    const courierAdapter = this.database.adapters.getCourier(carrier);

    try {
      const res = await courierAdapter.createShipment(reqPayload);
      const shipment: DbShipment = {
        id: randomUUID(),
        storeId,
        orderId: order.id,
        carrier,
        awbNumber: res.awbNumber,
        labelPdfUrl: res.labelPdfUrl,
        trackingUrl: res.trackingUrl,
        codAmountPiasters: reqPayload.codAmountPiasters,
        status: 'picked_up',
        queuedRetry: false,
        trackingEvents: [
          {
            status: 'picked_up',
            descriptionAr: 'تم إصدار بوليصة الشحن واستلام الطلب',
            timestamp: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      };
      this.database.db.shipments.set(shipment.id, shipment);

      const prevStatus = order.status;
      order.status = 'shipped';
      order.fulfilmentStatus = 'fulfilled';
      order.updatedAt = shipment.createdAt;
      order.events.push({
        id: randomUUID(),
        fromStatus: prevStatus,
        toStatus: 'shipped',
        actorType: 'merchant',
        actorId,
        notes: `Shipment created via ${carrier} (AWB: ${shipment.awbNumber})`,
        createdAt: shipment.createdAt,
      });

      await this.whatsapp.sendOrderEventMessage(storeId, order, 'order_shipped', {
        trackingUrl: shipment.trackingUrl,
      });

      this.database.recordAudit({
        storeId,
        actorType: 'merchant',
        actorId,
        action: 'shipping.shipment_created',
        entity: 'shipment',
        entityId: shipment.id,
        after: { orderId: order.id, awbNumber: shipment.awbNumber },
      });

      return shipment;
    } catch (err) {
      // NFR-AVL-006: Graceful degradation — queue shipment for retry when courier API is down
      const queuedShipment: DbShipment = {
        id: randomUUID(),
        storeId,
        orderId: order.id,
        carrier,
        awbNumber: `QUEUED-${order.orderNumber}`,
        labelPdfUrl: '',
        trackingUrl: '',
        codAmountPiasters: reqPayload.codAmountPiasters,
        status: 'queued_retry',
        queuedRetry: true,
        trackingEvents: [
          {
            status: 'queued_retry',
            descriptionAr: 'بانتظار إعادة المحاولة تلقائياً فور استعادة اتصال شركة الشحن',
            timestamp: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      };
      this.database.db.shipments.set(queuedShipment.id, queuedShipment);

      if (order.status === 'confirmed' || order.status === 'processing') {
        const prev = order.status;
        order.status = 'ready_to_ship';
        order.events.push({
          id: randomUUID(),
          fromStatus: prev,
          toStatus: 'ready_to_ship',
          actorType: 'system',
          notes: `Courier '${carrier}' temporarily unavailable (${err instanceof Error ? err.message : 'outage'}); queued for automatic retry`,
          createdAt: queuedShipment.createdAt,
        });
      }

      this.database.enqueueOutbox(storeId, 'courier.shipment.retry', {
        shipmentId: queuedShipment.id,
        orderId: order.id,
        carrier,
      });

      return queuedShipment;
    }
  }

  async createBulkShipments(storeId: string, actorId: string, orderIds: string[]) {
    const shipments: DbShipment[] = [];
    for (const orderId of orderIds) {
      shipments.push(await this.createShipment(storeId, actorId, orderId));
    }
    return {
      total: shipments.length,
      created: shipments.filter((s) => !s.queuedRetry).length,
      queuedForRetry: shipments.filter((s) => s.queuedRetry).length,
      labelPdfUrls: shipments.filter((s) => s.labelPdfUrl).map((s) => s.labelPdfUrl),
      shipments,
    };
  }

  /**
   * Retries queued shipments when Bosta recovers from outage (NFR-AVL-006).
   */
  async retryQueuedShipments(targetStoreId?: string) {
    let retried = 0;
    let succeeded = 0;

    for (const shipment of this.database.db.shipments.values()) {
      if (targetStoreId && shipment.storeId !== targetStoreId) continue;
      if (!shipment.queuedRetry) continue;

      const order = this.database.db.orders.get(shipment.orderId);
      if (!order) continue;

      retried += 1;
      try {
        const adapter = this.database.adapters.getCourier(shipment.carrier);
        const reqPayload = this.buildShipmentRequest(shipment.storeId, order);
        const res = await adapter.createShipment(reqPayload);

        shipment.awbNumber = res.awbNumber;
        shipment.labelPdfUrl = res.labelPdfUrl;
        shipment.trackingUrl = res.trackingUrl;
        shipment.status = 'picked_up';
        shipment.queuedRetry = false;
        shipment.trackingEvents.push({
          status: 'picked_up',
          descriptionAr: 'تم إصدار بوليصة الشحن بعد استعادة الخدمة',
          timestamp: new Date().toISOString(),
        });

        const prev = order.status;
        order.status = 'shipped';
        order.fulfilmentStatus = 'fulfilled';
        order.updatedAt = new Date().toISOString();
        order.events.push({
          id: randomUUID(),
          fromStatus: prev,
          toStatus: 'shipped',
          actorType: 'system_worker',
          notes: `Queued shipment succeeded on retry (AWB: ${shipment.awbNumber})`,
          createdAt: order.updatedAt,
        });

        await this.whatsapp.sendOrderEventMessage(shipment.storeId, order, 'order_shipped', {
          trackingUrl: shipment.trackingUrl,
        });
        succeeded += 1;
      } catch {
        // Remains in queue for next backoff cycle
      }
    }

    return { retried, succeeded };
  }

  /**
   * Processes Bosta status webhook, updating order fulfilment & notifying customer (FR-SHP-008, 009).
   */
  async handleCourierWebhook(payload: {
    awbNumber: string;
    status: 'picked_up' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'failed_attempt' | 'returned';
    descriptionAr?: string;
    timestamp?: string;
  }) {
    let shipment: DbShipment | undefined;
    for (const s of this.database.db.shipments.values()) {
      if (s.awbNumber === payload.awbNumber) {
        shipment = s;
        break;
      }
    }
    if (!shipment) {
      throw new NotFoundException(`Shipment with AWB '${payload.awbNumber}' not found`);
    }

    const order = this.database.db.orders.get(shipment.orderId);
    if (!order) {
      throw new NotFoundException('Associated order not found');
    }

    const ts = payload.timestamp ?? new Date().toISOString();
    shipment.status = payload.status;
    shipment.trackingEvents.push({
      status: payload.status,
      descriptionAr: payload.descriptionAr ?? `تحديث حالة الشحنة: ${payload.status}`,
      timestamp: ts,
    });

    const statusMap: Record<typeof payload.status, OrderStatus> = {
      picked_up: 'shipped',
      in_transit: 'shipped',
      out_for_delivery: 'out_for_delivery',
      delivered: 'delivered',
      failed_attempt: 'failed_attempt',
      returned: 'returned_to_sender',
    };

    const nextOrderStatus = statusMap[payload.status];
    const prevOrderStatus = order.status as OrderStatus;

    if (nextOrderStatus !== prevOrderStatus && canTransitionOrderStatus(prevOrderStatus, nextOrderStatus)) {
      order.status = nextOrderStatus;
      order.updatedAt = ts;
      order.events.push({
        id: randomUUID(),
        fromStatus: prevOrderStatus,
        toStatus: nextOrderStatus,
        actorType: `courier_${shipment.carrier}`,
        notes: `Courier status '${payload.status}' for AWB ${shipment.awbNumber}`,
        createdAt: ts,
      });

      if (nextOrderStatus === 'out_for_delivery') {
        await this.whatsapp.sendOrderEventMessage(order.storeId, order, 'out_for_delivery', {
          trackingUrl: shipment.trackingUrl,
        });
      } else if (nextOrderStatus === 'delivered') {
        order.fulfilmentStatus = 'fulfilled';
        if (order.paymentMethod === 'cod') {
          order.paymentStatus = 'cod_collected';
        }
        await this.whatsapp.sendOrderEventMessage(order.storeId, order, 'order_delivered');
        const store = this.database.getStoreOrThrow(order.storeId);
        await this.notifications.notifyCustomer({
          storeId: order.storeId,
          event: 'order_delivered',
          channel: 'in_app',
          recipient: order.customerPhone,
          language: order.language,
          titleAr: `تم تسليم طلبك #${order.orderNumber}`,
          titleEn: `Order #${order.orderNumber} Delivered`,
          bodyAr: `شكراً لتسوقك من ${store.name}`,
          bodyEn: `Thank you for shopping at ${store.name}`,
        });
      } else if (nextOrderStatus === 'returned_to_sender') {
        order.fulfilmentStatus = 'returned';
      }
    }

    return {
      awbNumber: shipment.awbNumber,
      shipmentStatus: shipment.status,
      orderId: order.id,
      orderStatus: order.status,
      paymentStatus: order.paymentStatus,
      fulfilmentStatus: order.fulfilmentStatus,
    };
  }

  listShipments(storeId: string): DbShipment[] {
    return this.database.db.filterByTenant(storeId, this.database.db.shipments.values());
  }

  /**
   * Schedules a courier pickup request for ready-to-ship packages (FR-SHP-010).
   */
  async schedulePickupRequest(
    storeId: string,
    actorId: string,
    input: {
      carrier: string;
      pickupDate: string;
      timeWindow: 'morning' | 'afternoon' | 'evening';
      packageCount: number;
      warehouseAddress: {
        governorateCode: string;
        city: string;
        streetAddress: string;
        contactPhone: string;
      };
      notes?: string;
    },
  ): Promise<DbCourierPickup> {
    this.database.getStoreOrThrow(storeId);
    const courierAdapter = this.database.adapters.getCourier(input.carrier);

    let pickupRef = `PKP-${input.carrier.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;
    let status: 'scheduled' | 'confirmed' = 'confirmed';

    if (courierAdapter.createPickupRequest) {
      const res = await courierAdapter.createPickupRequest({
        storeId,
        carrier: input.carrier,
        pickupDate: input.pickupDate,
        timeWindow: input.timeWindow,
        packageCount: input.packageCount,
        warehouseAddress: input.warehouseAddress,
        notes: input.notes,
      });
      pickupRef = res.pickupId;
      status = res.status;
    }

    const now = new Date().toISOString();
    const pickup: DbCourierPickup = {
      id: randomUUID(),
      storeId,
      carrier: input.carrier,
      pickupDate: input.pickupDate,
      timeWindow: input.timeWindow,
      packageCount: input.packageCount,
      warehouseAddress: input.warehouseAddress,
      pickupReference: pickupRef,
      status,
      notes: input.notes,
      createdAt: now,
      updatedAt: now,
    };

    this.database.db.courierPickups.set(pickup.id, pickup);

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'shipping.pickup_scheduled',
      entity: 'courier_pickup',
      entityId: pickup.id,
      after: { carrier: input.carrier, pickupReference: pickupRef, packageCount: input.packageCount },
    });

    return pickup;
  }

  listPickupRequests(storeId: string): DbCourierPickup[] {
    return this.database.db.filterByTenant(storeId, this.database.db.courierPickups.values());
  }

  /**
   * Supports partial order fulfillment (shipping some items of an order separately) (FR-SHP-012).
   */
  async fulfillOrderPartial(
    storeId: string,
    actorId: string,
    orderId: string,
    input: {
      items: Array<{ sku: string; quantity: number }>;
      carrier?: string;
      notes?: string;
    },
  ): Promise<{ shipment: DbShipment; order: DbOrder }> {
    const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
    const carrier = input.carrier ?? 'bosta';

    if (!input.items || input.items.length === 0) {
      throw new BadRequestException('At least one item must be specified for partial fulfillment');
    }

    // Validate quantities
    for (const reqItem of input.items) {
      const orderItem = order.items.find((i) => i.skuSnapshot === reqItem.sku);
      if (!orderItem) {
        throw new NotFoundException(`Item with SKU '${reqItem.sku}' not found in order #${order.orderNumber}`);
      }
      const alreadyFulfilled = orderItem.fulfilledQuantity ?? 0;
      const remaining = orderItem.quantity - alreadyFulfilled;
      if (reqItem.quantity <= 0 || reqItem.quantity > remaining) {
        throw new BadRequestException(
          `Cannot fulfill quantity ${reqItem.quantity} for SKU '${reqItem.sku}'. Remaining unfulfilled: ${remaining}`,
        );
      }
    }

    // Create partial shipment via courier adapter
    const reqPayload = this.buildShipmentRequest(storeId, order, input.notes);
    const courierAdapter = this.database.adapters.getCourier(carrier);
    const res = await courierAdapter.createShipment(reqPayload);

    const now = new Date().toISOString();
    const shipment: DbShipment = {
      id: randomUUID(),
      storeId,
      orderId: order.id,
      carrier,
      awbNumber: res.awbNumber,
      labelPdfUrl: res.labelPdfUrl,
      trackingUrl: res.trackingUrl,
      codAmountPiasters: reqPayload.codAmountPiasters,
      status: 'picked_up',
      queuedRetry: false,
      itemsFulfilled: input.items,
      trackingEvents: [
        {
          status: 'picked_up',
          descriptionAr: `تم شحن جزئي للطلب (${input.items.map((i) => `${i.sku} x${i.quantity}`).join(', ')})`,
          timestamp: now,
        },
      ],
      createdAt: now,
    };
    this.database.db.shipments.set(shipment.id, shipment);

    // Update item fulfilled quantities
    for (const reqItem of input.items) {
      const orderItem = order.items.find((i) => i.skuSnapshot === reqItem.sku)!;
      orderItem.fulfilledQuantity = (orderItem.fulfilledQuantity ?? 0) + reqItem.quantity;
    }

    // Check if fully fulfilled or partially fulfilled
    const totalOrderQty = order.items.reduce((s, i) => s + i.quantity, 0);
    const totalFulfilledQty = order.items.reduce((s, i) => s + (i.fulfilledQuantity ?? 0), 0);

    const prevStatus = order.status;
    if (totalFulfilledQty >= totalOrderQty) {
      order.fulfilmentStatus = 'fulfilled';
      order.status = 'shipped';
    } else {
      order.fulfilmentStatus = 'partially_fulfilled';
      order.status = 'processing';
    }
    order.updatedAt = now;

    order.events.push({
      id: randomUUID(),
      fromStatus: prevStatus,
      toStatus: order.status,
      actorType: 'merchant',
      actorId,
      notes: `Partial shipment created via ${carrier} (AWB: ${shipment.awbNumber}, items: ${input.items.map((i) => `${i.sku} x${i.quantity}`).join(', ')})`,
      createdAt: now,
    });

    await this.whatsapp.sendOrderEventMessage(storeId, order, 'order_shipped', {
      trackingUrl: shipment.trackingUrl,
    });

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'shipping.partial_fulfillment_created',
      entity: 'shipment',
      entityId: shipment.id,
      after: { orderId: order.id, awbNumber: shipment.awbNumber, items: input.items },
    });

    return { shipment, order };
  }

  private buildShipmentRequest(storeId: string, order: DbOrder, notes?: string, carrier = 'bosta') {
    const addr = order.shippingAddress;
    const gov = getGovernorateById(String(addr.governorateId ?? 'eg-cai'));
    const city = gov ? getCityById(gov.id, String(addr.cityId ?? '')) : undefined;
    const codAmountPiasters =
      order.paymentMethod === 'cod' && order.paymentStatus !== 'paid' ? order.totalPiasters : 0;

    let apiKey: string | undefined;
    const credRecord = this.database.db.credentials.get(`${storeId}:courier:${carrier}`);
    if (credRecord) {
      try {
        const dec = this.database.db.vault.decrypt(credRecord);
        if (typeof dec.apiKey === 'string') {
          apiKey = dec.apiKey;
        }
      } catch {
        // Vault decryption already checked upstream in createShipment
      }
    }

    return {
      storeId,
      orderNumber: String(order.orderNumber),
      recipientName: order.customerName,
      recipientPhone: order.customerPhone,
      governorateCode: gov?.code ?? 'CAI',
      city: city?.nameEn ?? String(addr.cityId ?? 'Cairo'),
      streetAddress: [addr.streetAddress, addr.building, addr.floor, addr.apartment, addr.landmark]
        .filter(Boolean)
        .join(', '),
      codAmountPiasters,
      notes: notes ?? order.notes,
      apiKey,
    };
  }

  /**
   * Real-time courier rate & delivery time comparison engine across Bosta, Mylerz, Aramex, J&T (FR-SHP-011).
   */
  compareCourierRates(params: {
    storeId: string;
    destinationGovId: string;
    weightGrams: number;
    codAmountPiasters?: number;
  }) {
    this.database.getStoreOrThrow(params.storeId);
    return this.database.adapters.rateComparison.compareRates({
      destinationGovId: params.destinationGovId,
      weightGrams: params.weightGrams,
      codAmountPiasters: params.codAmountPiasters,
    });
  }
}
