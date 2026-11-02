import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Liveness and Readiness Health Check' })
  check() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      platform: 'Matjary Core API',
      version: '0.1.0',
      uptime: process.uptime(),
    };
  }
}

