"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const swagger_1 = require("@nestjs/swagger");
const app_module_js_1 = require("./app.module.js");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_js_1.AppModule);
    // Security & Cross-Origin
    app.enableCors({
        origin: true,
        credentials: true,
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