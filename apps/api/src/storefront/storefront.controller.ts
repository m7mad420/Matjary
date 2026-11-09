import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, RequirePermissions } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import { getHeader, type ApiRequest } from '../core/types.js';
import { DatabaseService } from '../core/database.service.js';
import { StorefrontService } from './storefront.service.js';

@ApiTags('Storefront Public API & Store Builder')
@Controller('storefront')
@UseGuards(AuthGuard, RbacGuard)
export class StorefrontController {
  constructor(
    private readonly storefront: StorefrontService,
    private readonly database: DatabaseService,
  ) {}

  // ==================== Public Storefront Endpoints ====================

  @Public()
  @Get('public/bootstrap')
  @ApiOperation({ summary: 'Resolve public storefront by subdomain or custom domain' })
  getBootstrap(
    @Req() req: ApiRequest,
    @Query('subdomain') subdomain?: string,
    @Query('hostname') hostname?: string,
    @Query('maintenancePassword') maintenancePassword?: string,
  ) {
    return this.storefront.getPublicStoreBootstrap({
      storeId: req.storeId,
      subdomain,
      hostname: hostname ?? getHeader(req, 'host'),
      maintenancePassword: maintenancePassword ?? getHeader(req, 'x-maintenance-password'),
    });
  }

  @Public()
  @Get('public/products')
  @ApiOperation({ summary: 'Typo-tolerant Arabic product search, filters & sorting' })
  searchProducts(
    @Req() req: ApiRequest,
    @Query('q') q?: string,
    @Query('categoryId') categoryId?: string,
    @Query('collectionSlug') collectionSlug?: string,
    @Query('minPricePiasters') minPrice?: string,
    @Query('maxPricePiasters') maxPrice?: string,
    @Query('inStockOnly') inStockOnly?: string,
    @Query('sort') sort?: 'newest' | 'price_asc' | 'price_desc' | 'best_selling',
  ) {
    return this.storefront.searchPublicProducts(
      req.storeId!,
      {
        q,
        categoryId,
        collectionSlug,
        minPricePiasters: minPrice ? Number(minPrice) : undefined,
        maxPricePiasters: maxPrice ? Number(maxPrice) : undefined,
        inStockOnly: inStockOnly === 'true',
        sort,
      },
      getHeader(req, 'x-maintenance-password'),
    );
  }

  @Public()
  @Get('public/products/:slug')
  @ApiOperation({ summary: 'Get public product page details with schema.org JSON-LD & WhatsApp link' })
  getPublicProduct(@Req() req: ApiRequest, @Param('slug') slug: string) {
    return this.storefront.getPublicProductBySlug(
      req.storeId!,
      slug,
      getHeader(req, 'x-maintenance-password'),
    );
  }

  @Public()
  @Get('public/pages/:slug')
  @ApiOperation({ summary: 'Get published static or legal page' })
  getPublicPage(@Req() req: ApiRequest, @Param('slug') slug: string) {
    return this.storefront.getPublicPage(
      req.storeId!,
      slug,
      getHeader(req, 'x-maintenance-password'),
    );
  }

  @Public()
  @Get('public/sitemap.xml')
  @ApiOperation({ summary: 'Generate SEO sitemap.xml' })
  getSitemap(@Req() req: ApiRequest) {
    return this.storefront.generateSitemapXml(req.storeId!);
  }

  @Public()
  @Get('public/robots.txt')
  @ApiOperation({ summary: 'Generate robots.txt' })
  getRobots(@Req() req: ApiRequest) {
    return this.storefront.generateRobotsTxt(req.storeId!);
  }

  // ==================== Store Builder & Domains (Merchant) ====================

  @ApiBearerAuth()
  @Get('themes')
  @RequirePermissions('storefront:view')
  @ApiOperation({ summary: 'List all 5 core RTL/LTR industry themes' })
  listThemes() {
    return this.storefront.listAvailableThemes();
  }

  @ApiBearerAuth()
  @Put('themes/active')
  @RequirePermissions('storefront:edit')
  @ApiOperation({ summary: 'Update active theme and branding' })
  updateActiveTheme(
    @Req() req: ApiRequest,
    @Body()
    body: {
      name?: string;
      nameAr?: string;
      nameEn?: string;
      category?: string;
      themeId?: string;
      sections?: Array<{ id: string; type: string; visible: boolean; settings: Record<string, unknown> }>;
      primaryColor?: string;
      accentColor?: string;
      logoUrl?: string;
      whatsappNumber?: string;
      settings?: Record<string, any>;
    },
  ) {
    const store = this.database.getStoreOrThrow(req.storeId!);
    if (body.settings && typeof body.settings === 'object') {
      store.settings = {
        ...store.settings,
        ...body.settings,
        payoutSettings: {
          ...store.settings?.payoutSettings,
          ...body.settings.payoutSettings,
        },
        customerPaymentSettings: {
          ...store.settings?.customerPaymentSettings,
          ...body.settings.customerPaymentSettings,
        },
      };
      store.updatedAt = new Date().toISOString();
    }
    if (body.nameAr || body.name) {
      store.nameAr = (body.nameAr || body.name)!.trim();
      store.name = store.nameAr;
    }
    if (body.nameEn) {
      store.nameEn = body.nameEn.trim();
    }
    if (body.category) {
      store.category = body.category;
    }
    if (body.themeId || body.sections) {
      this.storefront.updateThemeAndSections(req.storeId!, req.user!.id, {
        themeId: body.themeId,
        sections: body.sections,
      });
    }
    if (body.primaryColor || body.accentColor || body.logoUrl !== undefined) {
      this.storefront.updateBranding(req.storeId!, req.user!.id, {
        primaryColor: body.primaryColor,
        accentColor: body.accentColor,
        logoUrl: body.logoUrl,
      });
    }
    if (body.whatsappNumber) {
      store.whatsappNumber = body.whatsappNumber;
    }
    if ((body.nameAr || body.name || body.nameEn) && !body.sections) {
      const nameAr = (store.nameAr || store.name).trim();
      const nameEn = (store.nameEn || store.name).trim();
      for (const s of store.themeConfig.sections) {
        if (s.type === 'hero_banner' && s.settings) {
          if (store.category === 'grocery') {
            s.settings.titleAr = `أشهى المأكولات والمنتجات الطازجة من ${nameAr}`;
            s.settings.titleEn = `Fresh Products and Delicious Foods by ${nameEn}`;
          } else {
            s.settings.titleAr = `أحدث تشكيلات ${nameAr}`;
            s.settings.titleEn = `Latest Collections from ${nameEn}`;
          }
        }
      }
    }
    return this.storefront.getPublicStoreBootstrap({ storeId: req.storeId! });
  }

  @ApiBearerAuth()
  @Put('builder/theme')
  @RequirePermissions('storefront:edit')
  @ApiOperation({ summary: 'Update theme & sections and purge Cloudflare edge cache' })
  updateTheme(
    @Req() req: ApiRequest,
    @Body()
    body: {
      themeId?: string;
      sections?: Array<{ id: string; type: string; visible: boolean; settings: Record<string, unknown> }>;
    },
  ) {
    return this.storefront.updateThemeAndSections(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Put('builder/branding')
  @RequirePermissions('storefront:edit')
  @ApiOperation({ summary: 'Update branding (logo, colors, Arabic font, button style)' })
  updateBranding(
    @Req() req: ApiRequest,
    @Body()
    body: {
      logoUrl?: string;
      faviconUrl?: string;
      primaryColor?: string;
      accentColor?: string;
      arabicFont?: string;
      buttonStyle?: string;
    },
  ) {
    return this.storefront.updateBranding(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('builder/pages')
  @RequirePermissions('storefront:view')
  @ApiOperation({ summary: 'List store static & legal pages' })
  listPages(@Req() req: ApiRequest) {
    return this.storefront.listPages(req.storeId!);
  }

  @ApiBearerAuth()
  @Post('builder/pages')
  @RequirePermissions('storefront:edit')
  @ApiOperation({ summary: 'Create or update static/legal page' })
  upsertPage(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.storefront.upsertPage(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Delete('builder/pages/:id')
  @RequirePermissions('storefront:edit')
  @ApiOperation({ summary: 'Delete store page' })
  deletePage(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.storefront.deletePage(req.storeId!, req.user!.id, id);
  }

  @ApiBearerAuth()
  @Put('builder/menus')
  @RequirePermissions('storefront:edit')
  @ApiOperation({ summary: 'Update 2-level header & footer navigation menus' })
  updateMenus(
    @Req() req: ApiRequest,
    @Body()
    body: {
      header?: unknown[];
      footer?: Array<{ labelAr: string; labelEn?: string; url: string }>;
    },
  ) {
    return this.storefront.updateNavigationMenus(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('domains')
  @RequirePermissions('storefront:view')
  @ApiOperation({ summary: 'List connected custom domains' })
  listDomains(@Req() req: ApiRequest) {
    return this.storefront.listCustomDomains(req.storeId!);
  }

  @ApiBearerAuth()
  @Post('domains')
  @RequirePermissions('storefront:edit')
  @ApiOperation({ summary: 'Connect custom domain and generate DNS CNAME/TXT records' })
  connectDomain(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.storefront.connectCustomDomain(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Post('domains/:id/verify')
  @RequirePermissions('storefront:edit')
  @ApiOperation({ summary: 'Verify custom domain DNS and provision SSL' })
  verifyDomain(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body() body?: { cname?: string; txt?: string },
  ) {
    return this.storefront.verifyCustomDomainDns(req.storeId!, req.user!.id, id, body);
  }

  @ApiBearerAuth()
  @Get('builder/theme/versions')
  @RequirePermissions('storefront:view')
  @ApiOperation({ summary: 'List theme versions history (last 10 versions) (FR-STB-010)' })
  listThemeVersions(@Req() req: ApiRequest) {
    return this.storefront.listThemeVersions(req.storeId!);
  }

  @ApiBearerAuth()
  @Post('builder/theme/rollback/:versionId')
  @RequirePermissions('storefront:edit')
  @ApiOperation({ summary: 'Rollback theme to past version (FR-STB-010)' })
  rollbackTheme(
    @Req() req: ApiRequest,
    @Param('versionId') versionId: string,
  ) {
    return this.storefront.rollbackThemeVersion(req.storeId!, req.user!.id, versionId);
  }

  @ApiBearerAuth()
  @Put('builder/announcements')
  @RequirePermissions('storefront:edit')
  @ApiOperation({ summary: 'Update announcement bar and promotion pop-ups (FR-STB-011)' })
  updateAnnouncements(
    @Req() req: ApiRequest,
    @Body() body: any,
  ) {
    return this.storefront.updateAnnouncementsAndPopups(req.storeId!, req.user!.id, body);
  }

  @Get('public/announcements')
  @ApiOperation({ summary: 'Get active storefront announcement bar and pop-ups' })
  getPublicAnnouncements(@Req() req: ApiRequest) {
    return this.storefront.getAnnouncementsAndPopups(req.storeId!);
  }
}
