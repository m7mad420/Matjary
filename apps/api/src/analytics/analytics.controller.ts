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

  @Get('funnel')
  @RequirePermissions('analytics:view')
  @ApiOperation({ summary: 'Conversion Funnel: sessions -> views -> cart -> checkout -> purchase (FR-ANL-003)' })
  getFunnel(@Req() req: ApiRequest, @Query('periodDays') periodDays?: string) {
    return this.analytics.getConversionFunnel(req.storeId!, periodDays ? Number(periodDays) : 30);
  }

  @Get('cod-detailed')
  @RequirePermissions('analytics:view')
  @ApiOperation({ summary: 'Detailed COD performance report by governorate and courier (FR-ANL-004)' })
  getCodDetailed(@Req() req: ApiRequest) {
    return this.analytics.getDetailedCodPerformanceReport(req.storeId!);
  }

  @Get('customers-report')
  @RequirePermissions('analytics:view')
  @ApiOperation({ summary: 'Customer analytics: new vs returning, top spenders, 30/60/90-day retention (FR-ANL-006)' })
  getCustomerReport(@Req() req: ApiRequest) {
    return this.analytics.getCustomerAnalyticsReport(req.storeId!);
  }

  @Get('profit-margin')
  @RequirePermissions('analytics:view')
  @ApiOperation({ summary: 'Profit reports using cost price (gross profit & margin %) (FR-ANL-007)' })
  getProfitMargin(@Req() req: ApiRequest) {
    return this.analytics.getProfitAndMarginReport(req.storeId!);
  }

  @Get('traffic-sources')
  @RequirePermissions('analytics:view')
  @ApiOperation({ summary: 'Traffic source & UTM campaign attribution analytics (FR-ANL-009)' })
  getTrafficSources(@Req() req: ApiRequest) {
    return this.analytics.getTrafficSourceAnalytics(req.storeId!);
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
