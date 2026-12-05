import { Test, TestingModule } from '@nestjs/testing';
import { AppService } from './app.service';
import { PrismaService } from './database/prisma.service';

describe('AppService', () => {
  let service: AppService;
  let prisma: { $queryRaw: jest.Mock };

  beforeEach(async () => {
    prisma = { $queryRaw: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AppService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<AppService>(AppService);
  });

  it('returns ok when database responds', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);

    await expect(service.getHealth()).resolves.toEqual({
      status: 'ok',
      database: 'connected',
    });
  });

  it('returns degraded when database is unreachable', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('connection refused'));

    await expect(service.getHealth()).resolves.toEqual({
      status: 'degraded',
      database: 'disconnected',
    });
  });
});