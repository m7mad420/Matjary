"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const swagger_1 = require("@nestjs/swagger");
const app_module_js_1 = require("./app.module.js");
const database_service_js_1 = require("./core/database.service.js");
const DEFAULT_ALLOWED_ORIGINS = [
    'https://matjary.com',
    'https://www.matjary.com',
    'https://dashboard.matjary.com',
    'https://admin.matjary.com',
    'https://matjary-admin.vercel.app',
    'https://matjary-dashboard.vercel.app',
    'https://storefront-alpha-wheat.vercel.app',
];
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_js_1.AppModule, { rawBody: true });
    app.enableShutdownHooks();
    const databaseService = app.get(database_service_js_1.DatabaseService);
    const isProduction = process.env.NODE_ENV === 'production';
    const allowVercelPreviews = process.env.ALLOW_VERCEL_PREVIEWS !== 'false';
    const extraOrigins = (process.env.CORS_ORIGINS || '')
        .split(',')
        .map((o) => o.trim().replace(/\/+$/, ''))
        .filter(Boolean);
    const exactOrigins = new Set([...DEFAULT_ALLOWED_ORIGINS, ...extraOrigins]);
    // Security Headers Middleware
    app.use((_req, res, next) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Frame-Options', 'SAMEORIGIN');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        if (isProduction) {
            res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }
        next();
    });
    // Production Multi-Tenant CORS Whitelist (Milestone 1.2)
    app.enableCors({
        origin: (origin, callback) => {
            // Allow server-to-server webhooks, curl, and health probes without Origin header
            if (!origin) {
                callback(null, true);
                return;
            }
            const normalized = origin.trim().replace(/\/+$/, '');
            if (exactOrigins.has(normalized)) {
                callback(null, true);
                return;
            }
            try {
                const url = new URL(normalized);
                const host = url.hostname.toLowerCase();
                // Allow *.matjary.com tenant subdomains
                if (host === 'matjary.com' || host.endsWith('.matjary.com')) {
                    callback(null, true);
                    return;
                }
                // Allow Vercel preview deployments when enabled
                if (allowVercelPreviews && host.endsWith('.vercel.app')) {
                    callback(null, true);
                    return;
                }
                // Allow localhost / 127.0.0.1 in non-production
                if (!isProduction && (host === 'localhost' || host === '127.0.0.1')) {
                    callback(null, true);
                    return;
                }
                // Allow verified merchant custom domains dynamically
                if (databaseService.findStoreByVerifiedCustomDomain(host)) {
                    callback(null, true);
                    return;
                }
            }
            catch {
                // Malformed origin falls through to rejection
            }
            callback(new Error(`Origin ${origin} not authorized by Matjary CORS policy`), false);
        },
        credentials: true,
        methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
        allowedHeaders: [
            'Content-Type',
            'Authorization',
            'Accept',
            'Accept-Language',
            'x-session-token',
            'x-store-id',
            'x-store-subdomain',
            'x-tenant-subdomain',
            'x-admin-token',
            'x-admin-2fa-code',
            'x-idempotency-key',
            'x-api-key',
            'x-paymob-hmac',
            'x-hub-signature-256',
            'x-bosta-secret',
        ],
    });
    // Global API Prefix
    app.setGlobalPrefix('api/v1');
    // OpenAPI (Swagger) Documentation Generation
    const config = new swagger_1.DocumentBuilder()
        .setTitle('Matjary API (متجري)')
        .setDescription('Multi-tenant E-Commerce SaaS API Documentation for Egyptian Merchants & Storefronts')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, config);
    swagger_1.SwaggerModule.setup('api/docs', app, document);
    const port = process.env.PORT || 4000;
    await app.listen(port, '0.0.0.0');
    console.log(`Matjary Core API listening on 0.0.0.0:${port} (Swagger docs: http://0.0.0.0:${port}/api/docs)`);
}
bootstrap();
//# sourceMappingURL=main.js.map