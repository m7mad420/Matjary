import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../core/auth.decorators.js';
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
}
