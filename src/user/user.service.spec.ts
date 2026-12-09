import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
  };

  const baseUser = {
    id: 'user-2',
    email: 'op@test.com',
    passwordHash: 'hash',
    name: 'Operator',
    nationalId: null,
    role: UserRole.MAIN_TANK_OPERATOR,
    isActive: true,
    invitedById: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  describe('updateUserStatus', () => {
    it('deactivates another user', async () => {
      prisma.user.findUnique.mockResolvedValue(baseUser);
      prisma.user.update.mockResolvedValue({ ...baseUser, isActive: false });

      const result = await service.updateUserStatus('user-2', false, 'user-1');

      expect(result.isActive).toBe(false);
    });

    it('blocks self-deactivation', async () => {
      await expect(
        service.updateUserStatus('user-1', false, 'user-1'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('blocks deactivating the last active super admin', async () => {
      prisma.user.findUnique.mockResolvedValue({
        ...baseUser,
        id: 'admin-1',
        role: UserRole.SUPER_ADMIN,
      });
      prisma.user.count.mockResolvedValue(1);

      await expect(
        service.updateUserStatus('admin-1', false, 'other-admin'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('throws when user is missing', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.updateUserStatus('missing', false, 'user-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('deleteUser', () => {
    it('deletes a non-super-admin user', async () => {
      prisma.user.findUnique.mockResolvedValue(baseUser);
      prisma.user.delete.mockResolvedValue(baseUser);

      await expect(
        service.deleteUser('user-2', 'user-1'),
      ).resolves.toBeUndefined();
    });

    it('blocks self-deletion', async () => {
      await expect(
        service.deleteUser('user-1', 'user-1'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('blocks deleting the last super admin', async () => {
      prisma.user.findUnique.mockResolvedValue({
        ...baseUser,
        role: UserRole.SUPER_ADMIN,
      });
      prisma.user.count.mockResolvedValue(1);

      await expect(
        service.deleteUser('admin-1', 'user-1'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});