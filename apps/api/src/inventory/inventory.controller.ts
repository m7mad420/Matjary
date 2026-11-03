import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, RequirePermissions } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import type { ApiRequest } from '../core/types.js';
import { InventoryService } from './inventory.service.js';

@ApiTags('Inventory Management')
@ApiBearerAuth()
@Controller('inventory')
@UseGuards(AuthGuard, RbacGuard)
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Put('variants/:variantId/tracking')
  @RequirePermissions('inventory:edit')
  @ApiOperation({ summary: 'Toggle inventory tracking, backorder policy, and low-stock threshold' })
  updateTracking(
    @Req() req: ApiRequest,
    @Param('variantId') variantId: string,
    @Body() body: { trackInventory?: boolean; allowBackorder?: boolean; lowStockThreshold?: number },
  ) {
    return this.inventory.updateVariantTracking(req.storeId!, req.user!.id, variantId, body);
  }

  @Post('adjust')
  @RequirePermissions('inventory:edit')
  @ApiOperation({ summary: 'Manual stock adjustment with mandatory reason' })
  adjustStock(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.inventory.adjustStockManual(req.storeId!, req.user!.id, body);
  }

  @Get('movements')
  @RequirePermissions('inventory:view')
  @ApiOperation({ summary: 'Immutable stock-movement history' })
  getMovements(@Req() req: ApiRequest, @Query('variantId') variantId?: string) {
    return this.inventory.getMovementHistory(req.storeId!, variantId);
  }

  @Get('low-stock')
  @RequirePermissions('inventory:view')
  @ApiOperation({ summary: 'List variants below low-stock threshold' })
  getLowStock(@Req() req: ApiRequest) {
    return this.inventory.getLowStockVariants(req.storeId!);
  }

  @Post('bulk-inline')
  @RequirePermissions('inventory:edit')
  @ApiOperation({ summary: 'Bulk inline stock quantity update' })
  bulkInline(
    @Req() req: ApiRequest,
    @Body() body: { updates: Array<{ variantId?: string; sku?: string; stockQty: number; reason?: string }> },
  ) {
    return this.inventory.bulkUpdateStockInline(req.storeId!, req.user!.id, body?.updates ?? []);
  }

  @Post('csv/import')
  @RequirePermissions('inventory:edit')
  @ApiOperation({ summary: 'Bulk CSV stock update' })
  importStockCsv(@Req() req: ApiRequest, @Body() body: { csv: string }) {
    return this.inventory.importStockCsv(req.storeId!, req.user!.id, body?.csv ?? '');
  }

  @Get('valuation')
  @RequirePermissions('inventory:view')
  @ApiOperation({ summary: 'Inventory cost & retail valuation report' })
  getValuation(@Req() req: ApiRequest) {
    return this.inventory.getValuationReport(req.storeId!);
  }

  @Post('reservations/release-expired')
  @RequirePermissions('inventory:edit')
  @ApiOperation({ summary: 'Sweep and release expired 30-min unpaid online payment stock reservations' })
  releaseExpired(@Req() req: ApiRequest) {
    return this.inventory.releaseExpiredReservations(Date.now(), req.storeId!);
  }

  @Post('back-in-stock')
  @Public()
  @ApiOperation({ summary: 'Register customer back-in-stock notification alert (FR-INV-011)' })
  registerBackInStock(
    @Req() req: ApiRequest,
    @Body() body: { productId: string; variantId?: string; customerPhone?: string; customerEmail?: string; channel?: 'whatsapp' | 'email' },
  ) {
    return this.inventory.registerBackInStockAlert(req.storeId!, body);
  }

  @Get('back-in-stock')
  @RequirePermissions('inventory:view')
  @ApiOperation({ summary: 'List customer back-in-stock alerts' })
  listBackInStock(@Req() req: ApiRequest, @Query('status') status?: string) {
    return this.inventory.listBackInStockAlerts(req.storeId!, status);
  }

  @Get('lookup-barcode')
  @RequirePermissions('inventory:view')
  @ApiOperation({ summary: 'Lookup variant by barcode / SKU for barcode scanners (HW-002)' })
  lookupBarcode(@Req() req: ApiRequest, @Query('barcode') barcode: string) {
    return this.inventory.lookupByBarcode(req.storeId!, barcode);
  }
}
