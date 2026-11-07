import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OwnerOrAdminOnly, Public, RequirePermissions } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import type { ApiRequest } from '../core/types.js';
import { ShippingService } from './shipping.service.js';

@ApiTags('Shipping Zones & Bosta Courier')
@Controller('shipping')
@UseGuards(AuthGuard, RbacGuard)
export class ShippingController {
  constructor(private readonly shipping: ShippingService) {}

  @Public()
  @Get('governorates')
  @ApiOperation({ summary: 'List all 27 Egyptian governorates and cities in Arabic & English' })
  listGovernorates() {
    return this.shipping.listGovernorates();
  }

  @ApiBearerAuth()
  @Get('zones')
  @RequirePermissions('shipping:view')
  @ApiOperation({ summary: 'List store shipping zones' })
  listZones(@Req() req: ApiRequest) {
    return this.shipping.listZones(req.storeId!);
  }

  @ApiBearerAuth()
  @Post('zones')
  @RequirePermissions('shipping:create')
  @ApiOperation({ summary: 'Create shipping zone with governorate, weight, and free-shipping rules' })
  createZone(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.shipping.createZone(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Delete('zones/:id')
  @RequirePermissions('shipping:edit')
  @ApiOperation({ summary: 'Delete shipping zone' })
  deleteZone(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.shipping.deleteZone(req.storeId!, req.user!.id, id);
  }

  @Public()
  @Post('quote')
  @ApiOperation({ summary: 'Calculate checkout shipping quote for governorate & city' })
  quote(
    @Req() req: ApiRequest,
    @Body()
    body: {
      governorateId: string;
      cityId: string;
      shippingMethod: 'courier' | 'self_delivery' | 'pickup';
      subtotalPiasters: number;
      totalWeightGrams: number;
      totalItemsCount: number;
    },
  ) {
    return this.shipping.calculateShippingQuote(req.storeId!, body);
  }

  @ApiBearerAuth()
  @Post('couriers/bosta/connect')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Connect merchant Bosta API key encrypted in KMS Envelope Vault' })
  connectBosta(@Req() req: ApiRequest, @Body() body: { apiKey: string }) {
    return this.shipping.connectCourier(req.storeId!, req.user!.id, body.apiKey, 'bosta');
  }

  @ApiBearerAuth()
  @Post('shipments')
  @RequirePermissions('shipping:create')
  @ApiOperation({ summary: 'Create Bosta shipment & AWB label (with graceful outage retry queue)' })
  createShipment(@Req() req: ApiRequest, @Body() body: { orderId: string; notes?: string }) {
    return this.shipping.createShipment(req.storeId!, req.user!.id, body.orderId, { notes: body.notes });
  }

  @ApiBearerAuth()
  @Post('shipments/bulk')
  @RequirePermissions('shipping:create')
  @ApiOperation({ summary: 'Bulk create Bosta shipments and retrieve printable AWB PDF labels' })
  createBulk(@Req() req: ApiRequest, @Body() body: { orderIds: string[] }) {
    return this.shipping.createBulkShipments(req.storeId!, req.user!.id, body?.orderIds ?? []);
  }

  @ApiBearerAuth()
  @Get('shipments')
  @RequirePermissions('shipping:view')
  @ApiOperation({ summary: 'List store shipments and AWB tracking records' })
  listShipments(@Req() req: ApiRequest) {
    return this.shipping.listShipments(req.storeId!);
  }

  @ApiBearerAuth()
  @Post('shipments/retry-queued')
  @RequirePermissions('shipping:edit')
  @ApiOperation({ summary: 'Retry queued shipments after courier outage recovery' })
  retryQueued(@Req() req: ApiRequest) {
    return this.shipping.retryQueuedShipments(req.storeId!);
  }

  @ApiBearerAuth()
  @Post('couriers/:carrier/connect')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Connect merchant Courier (Bosta, Mylerz, Aramex, J&T Express) API key encrypted in KMS Envelope Vault' })
  connectCourier(
    @Req() req: ApiRequest,
    @Param('carrier') carrier: string,
    @Body() body: { apiKey: string },
  ) {
    return this.shipping.connectCourier(req.storeId!, req.user!.id, body.apiKey, carrier);
  }

  @ApiBearerAuth()
  @Post('pickups')
  @RequirePermissions('shipping:create')
  @ApiOperation({ summary: 'Schedule courier pickup request for ready-to-ship packages (FR-SHP-010)' })
  schedulePickup(
    @Req() req: ApiRequest,
    @Body()
    body: {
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
  ) {
    return this.shipping.schedulePickupRequest(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('pickups')
  @RequirePermissions('shipping:view')
  @ApiOperation({ summary: 'List scheduled courier pickup requests' })
  listPickups(@Req() req: ApiRequest) {
    return this.shipping.listPickupRequests(req.storeId!);
  }

  @ApiBearerAuth()
  @Post('shipments/partial')
  @RequirePermissions('shipping:create')
  @ApiOperation({ summary: 'Partially fulfill order items and generate shipment (FR-SHP-012)' })
  fulfillPartial(
    @Req() req: ApiRequest,
    @Body()
    body: {
      orderId: string;
      items: Array<{ sku: string; quantity: number }>;
      carrier?: string;
      notes?: string;
    },
  ) {
    return this.shipping.fulfillOrderPartial(req.storeId!, req.user!.id, body.orderId, body);
  }

  @Public()
  @Post(['webhooks/bosta', 'webhook/bosta'])
  @ApiOperation({ summary: 'Ingest Bosta courier tracking webhook (native Bosta v2 & normalized payloads)' })
  bostaWebhook(@Body() body: Record<string, any>) {
    // Normalize native Bosta webhook ({ trackingNumber, state: { value, code }, timeStamp }) or internal payload
    const awbNumber = String(body.awbNumber ?? body.trackingNumber ?? body._id ?? '');
    let status = body.status as
      | 'picked_up'
      | 'in_transit'
      | 'out_for_delivery'
      | 'delivered'
      | 'failed_attempt'
      | 'returned'
      | undefined;

    if (!status && body.state) {
      const stateVal = String(body.state?.value ?? body.state ?? '').toLowerCase();
      if (stateVal.includes('delivered')) status = 'delivered';
      else if (stateVal.includes('out') || stateVal.includes('hub')) status = 'out_for_delivery';
      else if (stateVal.includes('return')) status = 'returned';
      else if (stateVal.includes('exception') || stateVal.includes('fail')) status = 'failed_attempt';
      else if (stateVal.includes('pickup') || stateVal.includes('received')) status = 'picked_up';
      else status = 'in_transit';
    }

    return this.shipping.handleCourierWebhook({
      awbNumber,
      status: status || 'in_transit',
      descriptionAr: body.descriptionAr,
      timestamp: body.timestamp ?? body.timeStamp,
    });
  }
}
