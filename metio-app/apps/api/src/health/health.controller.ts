import { Controller, Get } from '@nestjs/common';
import { API_VERSION } from '@metio/shared';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async health() {
    const db = await this.prisma.isHealthy();

    return {
      status: 'ok',
      service: 'metio-api',
      version: API_VERSION,
      db,
      time: new Date().toISOString(),
    };
  }
}
