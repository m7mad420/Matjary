import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { DbProduct } from '@matjary/database';
import { RequirePermissions } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import type { ApiRequest } from '../core/types.js';
import { CatalogService } from './catalog.service.js';

@ApiTags('Product Catalog & Media')
@ApiBearerAuth()
@Controller('catalog')
@UseGuards(AuthGuard, RbacGuard)
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('products')
  @RequirePermissions('products:view')
  @ApiOperation({ summary: 'List store products with search & filters' })
  listProducts(
    @Req() req: ApiRequest,
    @Query('status') status?: string,
    @Query('categoryId') categoryId?: string,
    @Query('tag') tag?: string,
    @Query('search') search?: string,
  ) {
    return this.catalog.listProducts(req.storeId!, { status, categoryId, tag, search });
  }

  @Post('products')
  @RequirePermissions('products:create')
  @ApiOperation({ summary: 'Create product with up to 3 option definitions & Cartesian variants' })
  createProduct(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.catalog.createProduct(req.storeId!, req.user!.id, body);
  }

  @Get('products/:id')
  @RequirePermissions('products:view')
  @ApiOperation({ summary: 'Get product by ID' })
  getProduct(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.catalog.getProduct(req.storeId!, id);
  }

  @Put('products/:id')
  @RequirePermissions('products:edit')
  @ApiOperation({ summary: 'Update product' })
  updateProduct(@Req() req: ApiRequest, @Param('id') id: string, @Body() body: Partial<DbProduct>) {
    return this.catalog.updateProduct(req.storeId!, req.user!.id, id, body);
  }

  @Delete('products/:id')
  @RequirePermissions('products:delete')
  @ApiOperation({ summary: 'Soft-delete (archive) product' })
  deleteProduct(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.catalog.deleteProduct(req.storeId!, req.user!.id, id);
  }

  @Post('products/:id/duplicate')
  @RequirePermissions('products:create')
  @ApiOperation({ summary: 'Duplicate existing product and variants' })
  duplicateProduct(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.catalog.duplicateProduct(req.storeId!, req.user!.id, id);
  }

  @Get('products/:id/json-ld')
  @RequirePermissions('products:view')
  @ApiOperation({ summary: 'Generate schema.org/Product structured JSON-LD' })
  getProductJsonLd(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.catalog.generateProductJsonLd(req.storeId!, id);
  }

  @Post('products/bulk')
  @RequirePermissions('products:edit')
  @ApiOperation({ summary: 'Execute bulk product actions (activate, deactivate, delete, category, prices, tags)' })
  bulkAction(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.catalog.bulkProductAction(req.storeId!, req.user!.id, body);
  }

  @Get('csv/template')
  @RequirePermissions('products:view')
  @ApiOperation({ summary: 'Download CSV product import template' })
  getCsvTemplate() {
    return { csv: this.catalog.getCsvTemplate() };
  }

  @Post('csv/import')
  @RequirePermissions('products:create')
  @ApiOperation({ summary: 'Batch import products from CSV with row-level validation report' })
  importCsv(@Req() req: ApiRequest, @Body() body: { csv: string }) {
    return this.catalog.importProductsCsv(req.storeId!, req.user!.id, body?.csv ?? '');
  }

  @Get('csv/export')
  @RequirePermissions('products:view')
  @ApiOperation({ summary: 'Export store catalog to CSV' })
  exportCsv(@Req() req: ApiRequest) {
    return { csv: this.catalog.exportProductsCsv(req.storeId!) };
  }

  @Get('categories')
  @RequirePermissions('products:view')
  @ApiOperation({ summary: 'List hierarchical categories (up to 3 levels)' })
  listCategories(@Req() req: ApiRequest) {
    return this.catalog.listCategories(req.storeId!);
  }

  @Post('categories')
  @RequirePermissions('products:create')
  @ApiOperation({ summary: 'Create category (max 3 hierarchy levels)' })
  createCategory(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.catalog.createCategory(req.storeId!, req.user!.id, body);
  }

  @Get('collections')
  @RequirePermissions('products:view')
  @ApiOperation({ summary: 'List manual product collections' })
  listCollections(@Req() req: ApiRequest) {
    return this.catalog.listCollections(req.storeId!);
  }

  @Post('collections')
  @RequirePermissions('products:create')
  @ApiOperation({ summary: 'Create manual product collection' })
  createCollection(
    @Req() req: ApiRequest,
    @Body() body: { titleAr: string; titleEn?: string; slug: string; productIds?: string[] },
  ) {
    return this.catalog.createCollection(req.storeId!, req.user!.id, body);
  }

  @Post('media/presign')
  @RequirePermissions('products:create')
  @ApiOperation({ summary: 'Generate presigned S3 upload URL with MIME, size, and malware checks' })
  presignUpload(
    @Req() req: ApiRequest,
    @Body() body: { filename: string; mimeType: string; sizeBytes: number; sampleContent?: string },
  ) {
    return this.catalog.createSignedMediaUpload(req.storeId!, body);
  }
}
