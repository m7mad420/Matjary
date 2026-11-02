import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import type { ApiRequest } from '../core/types.js';
import { AnalyticsService } from './analytics.service.js';

@ApiTags('Analytics & Cairo-Time Reports')
@ApiBearerAuth()
@Controller('analytics')
@UseGuards(AuthGuard, RbacGuard)
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('kpis')
  @RequirePermissions('analytics:view')
  @ApiOperation({ summary: 'Dashboard KPIs with previous-period growth comparison' })
  getKpis(@Req() req: ApiRequest, @Query('periodDays') periodDays?: string) {
    return this.analytics.getDashboardKpis(
      req.storeId!,
      periodDays ? Number(periodDays) : 30,
    );
  }

  @Get('sales')
  @RequirePermissions('analytics:view')
  @ApiOperation({ summary: 'Sales breakdowns by Cairo day, product, category, payment method, governorate, and COD' })
  getSales(@Req() req: ApiRequest) {
    return this.analytics.getSalesReports(req.storeId!);
  }

  @Get('products-inventory')
  @RequirePermissions('analytics:view')
  @ApiOperation({ summary: 'Top products, low performers, low-stock variants, and valuation report' })
  getProductsInventory(@Req() req: ApiRequest) {
    return this.analytics.getProductsAndInventoryReports(req.storeId!);
  }

  @Get('export/csv')
  @RequirePermissions('analytics:view')
  @ApiOperation({ summary: 'Export analytics report to CSV in Africa/Cairo timezone' })
  exportCsv(
    @Req() req: ApiRequest,
    @Query('type') type: 'sales_by_day' | 'sales_by_product' | 'sales_by_governorate' | 'inventory' = 'sales_by_day',
  ) {
    return {
      reportType: type,
      timezone: 'Africa/Cairo',
      csv: this.analytics.exportReportCsv(req.storeId!, type),
    };
  }
}
