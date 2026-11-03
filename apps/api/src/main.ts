import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Security & Cross-Origin
  app.enableCors({
    origin: true,
    credentials: true,
  });

  // Global API Prefix
  app.setGlobalPrefix('api/v1');

  // OpenAPI (Swagger) Documentation Generation
  const config = new DocumentBuilder()
    .setTitle('Matjary API (متجري)')
    .setDescription('Multi-tenant E-Commerce SaaS API Documentation for Egyptian Merchants & Storefronts')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 4000;
  await app.listen(port, '0.0.0.0');
  console.log(`Matjary Core API listening on 0.0.0.0:${port} (Swagger docs: http://0.0.0.0:${port}/api/docs)`);
}

bootstrap();

