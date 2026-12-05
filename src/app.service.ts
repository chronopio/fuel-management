import { Injectable } from '@nestjs/common';
import { PrismaService } from './database/prisma.service';

export type HealthStatus = {
  status: 'ok' | 'degraded';
  database: 'connected' | 'disconnected';
};

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  async getHealth(): Promise<HealthStatus> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'connected' };
    } catch {
      return { status: 'degraded', database: 'disconnected' };
    }
  }
}