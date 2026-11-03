import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, RequirePermissions } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import type { ApiRequest } from '../core/types.js';
import { CustomersService } from './customers.service.js';

@ApiTags('Customer Management (CRM & PDPL)')
@ApiBearerAuth()
@Controller('customers')
@UseGuards(AuthGuard, RbacGuard)
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get()
  @RequirePermissions('customers:view')
  @ApiOperation({ summary: 'Search, filter, and segment store customers' })
  listCustomers(
    @Req() req: ApiRequest,
    @Query('search') search?: string,
    @Query('tag') tag?: string,
    @Query('segment') segment?: 'new' | 'repeat' | 'vip' | 'inactive' | 'refused_delivery' | 'blocked',
  ) {
    return this.customers.listCustomers(req.storeId!, { search, tag, segment });
  }

  @Post('import/csv')
  @RequirePermissions('customers:create')
  @ApiOperation({ summary: 'Import customers from CSV with explicit consent attestation (FR-CRM-006)' })
  importCsv(
    @Req() req: ApiRequest,
    @Body() body: { csv: string; consentAttested: boolean },
  ) {
    return this.customers.importCustomersCsv(req.storeId!, req.user!.id, body.csv, {
      consentAttested: body.consentAttested,
    });
  }

  @Get('export/csv')
  @RequirePermissions('customers:view')
  @ApiOperation({ summary: 'Export customers to CSV' })
  exportCsv(@Req() req: ApiRequest) {
    return { csv: this.customers.exportCustomersCsv(req.storeId!) };
  }

  @Get(':id')
  @RequirePermissions('customers:view')
  @ApiOperation({ summary: 'Get full customer profile, stats, consent, and order history' })
  getProfile(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.customers.getCustomerProfile(req.storeId!, id);
  }

  @Put(':id')
  @RequirePermissions('customers:edit')
  @ApiOperation({ summary: 'Update customer notes, tags, or consent' })
  updateCustomer(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body() body: { notes?: string; tags?: string[]; marketingConsent?: boolean },
  ) {
    return this.customers.updateCustomer(req.storeId!, req.user!.id, id, body);
  }

  @Post('blocklist')
  @RequirePermissions('customers:edit')
  @ApiOperation({ summary: 'Block or unblock an Egyptian phone number from COD checkout' })
  setBlocklist(@Req() req: ApiRequest, @Body() body: { phone: string; blocked: boolean }) {
    return this.customers.setPhoneCodBlocklist(req.storeId!, req.user!.id, body.phone, body.blocked);
  }

  @Post('pdpl/dsr')
  @RequirePermissions('customers:edit')
  @ApiOperation({ summary: 'Process Egypt PDPL Law 151/2020 Data Subject Request (access, rectification, erasure)' })
  processDsr(
    @Req() req: ApiRequest,
    @Body()
    body: {
      customerPhone: string;
      type: 'access' | 'rectification' | 'erasure';
      updates?: { name?: string; email?: string };
    },
  ) {
    return this.customers.handleDataSubjectRequest(req.storeId!, req.user!.id, body);
  }

  @Post('auth/otp/request')
  @Public()
  @ApiOperation({ summary: 'Request customer mobile OTP for storefront passwordless login (FR-STF-009)' })
  requestOtp(@Req() req: ApiRequest, @Body() body: { phone: string }) {
    return this.customers.requestCustomerOtp(req.storeId!, body.phone);
  }

  @Post('auth/otp/verify')
  @Public()
  @ApiOperation({ summary: 'Verify customer mobile OTP and get session token (FR-STF-009)' })
  verifyOtp(@Req() req: ApiRequest, @Body() body: { phone: string; code: string }) {
    return this.customers.verifyCustomerOtp(req.storeId!, body.phone, body.code);
  }

  @Post(':id/wishlist/:productId')
  @Public()
  @ApiOperation({ summary: 'Add product to customer wishlist (FR-STF-009)' })
  addWishlist(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Param('productId') productId: string,
  ) {
    return this.customers.addToWishlist(req.storeId!, id, productId);
  }

  @Delete(':id/wishlist/:productId')
  @Public()
  @ApiOperation({ summary: 'Remove product from customer wishlist (FR-STF-009)' })
  removeWishlist(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Param('productId') productId: string,
  ) {
    return this.customers.removeFromWishlist(req.storeId!, id, productId);
  }

  @Get(':id/wishlist')
  @Public()
  @ApiOperation({ summary: 'Get customer wishlist product IDs (FR-STF-009)' })
  getWishlist(@Req() req: ApiRequest, @Param('id') id: string) {
    return { wishlist: this.customers.getWishlist(req.storeId!, id) };
  }

  @Post(':id/addresses')
  @Public()
  @ApiOperation({ summary: 'Add saved customer shipping address (FR-STF-009)' })
  addAddress(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body() body: { address: Record<string, unknown> },
  ) {
    return this.customers.addSavedAddress(req.storeId!, id, body.address);
  }

  @Get(':id/addresses')
  @Public()
  @ApiOperation({ summary: 'List customer saved shipping addresses (FR-STF-009)' })
  listAddresses(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.customers.listSavedAddresses(req.storeId!, id);
  }
}
