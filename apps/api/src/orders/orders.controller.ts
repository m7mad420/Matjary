import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { OrderStatus } from '@matjary/schemas';
import { Public, RequirePermissions } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import { getHeader, type ApiRequest } from '../core/types.js';
import { OrdersService } from './orders.service.js';

@ApiTags('Checkout & Order Management')
@Controller('orders')
@UseGuards(AuthGuard, RbacGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Public()
  @Post('checkout/calculate')
  @ApiOperation({ summary: 'Calculate itemized checkout summary in integer piasters' })
  calculateCheckout(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.orders.calculateCheckoutSummary(req.storeId!, body);
  }

  @Public()
  @Post('checkout')
  @ApiOperation({ summary: 'Place single-page guest checkout order atomically' })
  placeCheckout(@Req() req: ApiRequest, @Body() body: unknown) {
    const ip = getHeader(req, 'x-forwarded-for') ?? req.ip;
    return this.orders.placeCheckoutOrder(req.storeId!, body, ip);
  }

  @Public()
  @Get('public/track')
  @ApiOperation({ summary: 'Public guest order tracking by orderNumber + mobile phone' })
  trackPublic(
    @Req() req: ApiRequest,
    @Query('orderNumber') orderNumber: string,
    @Query('phone') phone: string,
  ) {
    return this.orders.trackOrderPublic(req.storeId!, orderNumber, phone);
  }

  @ApiBearerAuth()
  @Get()
  @RequirePermissions('orders:view')
  @ApiOperation({ summary: 'List store orders with search and multi-field filters' })
  listOrders(
    @Req() req: ApiRequest,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('paymentMethod') paymentMethod?: string,
    @Query('governorateId') governorateId?: string,
    @Query('source') source?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('unconfirmedOnly') unconfirmedOnly?: string,
  ) {
    return this.orders.listOrders(req.storeId!, {
      search,
      status,
      paymentMethod,
      governorateId,
      source,
      dateFrom,
      dateTo,
      unconfirmedOnly: unconfirmedOnly === 'true',
    });
  }

  @ApiBearerAuth()
  @Post('manual')
  @RequirePermissions('orders:create')
  @ApiOperation({ summary: 'Create manual order from dashboard (WhatsApp, Instagram, phone)' })
  createManual(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.orders.createManualOrder(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Post('bulk')
  @RequirePermissions('orders:edit')
  @ApiOperation({ summary: 'Execute bulk order actions (confirm, change_status, ship, print)' })
  bulkAction(
    @Req() req: ApiRequest,
    @Body()
    body: {
      orderIds: string[];
      action: 'confirm' | 'change_status' | 'ship' | 'print_a4' | 'print_thermal_80mm';
      targetStatus?: OrderStatus;
    },
  ) {
    return this.orders.bulkOrderAction(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('export/csv')
  @RequirePermissions('orders:view')
  @ApiOperation({ summary: 'Export store orders to CSV' })
  exportCsv(@Req() req: ApiRequest, @Query('columns') columns?: string) {
    const selected = columns ? columns.split(',').map((c) => c.trim()).filter(Boolean) : undefined;
    return { csv: this.orders.exportOrdersCsv(req.storeId!, selected) };
  }

  @ApiBearerAuth()
  @Get(':id')
  @RequirePermissions('orders:view')
  @ApiOperation({ summary: 'Get full order details, timeline, shipments, and WhatsApp quick contact' })
  getDetail(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.orders.getOrderDetail(req.storeId!, id);
  }

  @ApiBearerAuth()
  @Post(':id/status')
  @RequirePermissions('orders:edit')
  @ApiOperation({ summary: 'Transition order status through validated state machine' })
  transitionStatus(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body() body: { toStatus: OrderStatus; notes?: string },
  ) {
    return this.orders.transitionOrderStatus(req.storeId!, req.user!.id, id, body.toStatus, body.notes);
  }

  @ApiBearerAuth()
  @Put(':id')
  @RequirePermissions('orders:edit')
  @ApiOperation({ summary: 'Edit order pre-shipment with automatic recalculation & inventory adjustment' })
  editPreShipment(@Req() req: ApiRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.orders.editOrderPreShipment(req.storeId!, req.user!.id, id, body);
  }

  @ApiBearerAuth()
  @Post(':id/cancel')
  @RequirePermissions('orders:edit')
  @ApiOperation({ summary: 'Cancel order with mandatory reason, restocking items & refunding paid orders' })
  cancelOrder(@Req() req: ApiRequest, @Param('id') id: string, @Body() body: { reason: string }) {
    return this.orders.cancelOrder(req.storeId!, req.user!.id, id, body?.reason ?? '');
  }

  @ApiBearerAuth()
  @Post(':id/notes')
  @RequirePermissions('orders:edit')
  @ApiOperation({ summary: 'Append internal staff note to order timeline' })
  addNote(@Req() req: ApiRequest, @Param('id') id: string, @Body() body: { note: string }) {
    return this.orders.addInternalNote(req.storeId!, req.user!.id, id, body.note);
  }

  @ApiBearerAuth()
  @Get(':id/invoice')
  @RequirePermissions('orders:view')
  @ApiOperation({ summary: 'Generate printable A4 or 80mm thermal invoice HTML & JSON' })
  getInvoice(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Query('format') format?: 'a4' | 'thermal_80mm',
    @Query('locale') locale?: 'ar' | 'en',
  ) {
    return this.orders.generatePrintableInvoice(req.storeId!, id, format ?? 'a4', locale);
  }

  // ============================================================================
  // Phase 2 — Growth Release Endpoints (FR-ORD-010, 012, 013, 015, 016)
  // ============================================================================

  @ApiBearerAuth()
  @Post(':id/returns/request')
  @RequirePermissions('orders:edit')
  @ApiOperation({ summary: 'Submit return or exchange request for order items (FR-ORD-010)' })
  requestReturn(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body()
    body: {
      type: 'return' | 'exchange';
      items: Array<{ variantId: string; quantity: number }>;
      reason: string;
      exchangeDetails?: string;
    },
  ) {
    return this.orders.requestReturn(req.storeId!, id, body);
  }

  @ApiBearerAuth()
  @Post(':id/returns/:returnId/resolve')
  @RequirePermissions('orders:edit')
  @ApiOperation({ summary: 'Resolve return request: approve, reject, or receive and restock (FR-ORD-010)' })
  resolveReturn(
    @Req() req: ApiRequest,
    @Param('returnId') returnId: string,
    @Body() body: { action: 'approve' | 'reject' | 'receive_and_restock'; notes?: string },
  ) {
    return this.orders.resolveReturn(req.storeId!, returnId, req.user!.id, body.action, body.notes);
  }

  @ApiBearerAuth()
  @Get('returns/list')
  @RequirePermissions('orders:view')
  @ApiOperation({ summary: 'List store return and exchange requests (FR-ORD-010)' })
  listReturns(@Req() req: ApiRequest, @Query('status') status?: string) {
    return this.orders.listReturns(req.storeId!, status);
  }

  @ApiBearerAuth()
  @Post(':id/cod/status')
  @RequirePermissions('orders:edit')
  @ApiOperation({ summary: 'Update COD courier collection and settlement status (FR-ORD-012)' })
  updateCodStatus(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body() body: { status: 'pending_collection' | 'collected_by_courier' | 'settled_to_merchant' | 'disputed'; notes?: string },
  ) {
    return this.orders.updateCodCollectionStatus(req.storeId!, id, body.status, body.notes);
  }

  @ApiBearerAuth()
  @Post('cod/settlements')
  @RequirePermissions('orders:edit')
  @ApiOperation({ summary: 'Create COD payout settlement batch (FR-ORD-012)' })
  createSettlement(
    @Req() req: ApiRequest,
    @Body()
    body: {
      carrier: string;
      orderIds: string[];
      courierFeesPiasters?: number;
      bankAccountOrWallet?: string;
    },
  ) {
    return this.orders.createCodSettlementBatch(
      req.storeId!,
      body.carrier,
      body.orderIds,
      body.courierFeesPiasters,
      body.bankAccountOrWallet,
    );
  }

  @ApiBearerAuth()
  @Get('cod/settlements')
  @RequirePermissions('orders:view')
  @ApiOperation({ summary: 'List COD courier settlement batches (FR-ORD-012)' })
  listSettlements(@Req() req: ApiRequest) {
    return this.orders.listCodSettlements(req.storeId!);
  }

  @ApiBearerAuth()
  @Put(':id/tags')
  @RequirePermissions('orders:edit')
  @ApiOperation({ summary: 'Update customizable order tags (FR-ORD-015)' })
  updateTags(@Req() req: ApiRequest, @Param('id') id: string, @Body() body: { tags: string[] }) {
    return this.orders.updateOrderTags(req.storeId!, id, body.tags ?? []);
  }

  @ApiBearerAuth()
  @Post(':id/assign')
  @RequirePermissions('orders:edit')
  @ApiOperation({ summary: 'Assign order to a staff member (FR-ORD-015)' })
  assignStaff(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body() body: { staffId: string; staffName: string },
  ) {
    return this.orders.assignOrderStaff(req.storeId!, id, body.staffId, body.staffName);
  }

  @Public()
  @Post('public/cancel')
  @ApiOperation({ summary: 'Customer cancellation request directly from order tracking page (FR-ORD-016)' })
  cancelFromTracking(
    @Req() req: ApiRequest,
    @Body() body: { orderId: string; phone: string; reason: string },
  ) {
    return this.orders.requestCustomerCancellation(req.storeId!, body.orderId, body.phone, body.reason);
  }
}
