import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@prisma/client';
import { UserService } from '../user/user.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let userService: {
    findByEmail: jest.Mock;
    findById: jest.Mock;
    validatePassword: jest.Mock;
    mapToProfile: jest.Mock;
    createUser: jest.Mock;
  };
  let jwtService: { signAsync: jest.Mock };

  const mockUser = {
    id: 'user-1',
    email: 'admin@test.com',
    passwordHash: 'hash',
    name: 'Admin',
    nationalId: null,
    role: UserRole.SUPER_ADMIN,
    isActive: true,
    invitedById: null,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  };

  beforeEach(async () => {
    userService = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      validatePassword: jest.fn(),
      mapToProfile: jest.fn(),
      createUser: jest.fn(),
    };
    jwtService = { signAsync: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: userService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('logs in with valid credentials', async () => {
    userService.findByEmail.mockResolvedValue(mockUser);
    userService.validatePassword.mockResolvedValue(true);
    userService.mapToProfile.mockReturnValue({
      id: mockUser.id,
      email: mockUser.email,
      name: mockUser.name,
      role: mockUser.role,
      nationalId: null,
      isActive: true,
      createdAt: mockUser.createdAt.toISOString(),
    });
    jwtService.signAsync.mockResolvedValue('token-123');

    const result = await service.login({
      email: 'admin@test.com',
      password: 'password123',
    });

    expect(result.accessToken).toBe('token-123');
    expect(result.user.email).toBe('admin@test.com');
  });

  it('rejects invalid credentials', async () => {
    userService.findByEmail.mockResolvedValue(mockUser);
    userService.validatePassword.mockResolvedValue(false);

    await expect(
      service.login({ email: 'admin@test.com', password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects inactive users with a distinct message when password is correct', async () => {
    userService.findByEmail.mockResolvedValue({ ...mockUser, isActive: false });
    userService.validatePassword.mockResolvedValue(true);

    await expect(
      service.login({ email: 'admin@test.com', password: 'password123' }),
    ).rejects.toMatchObject({
      response: {
        message: 'This account has been disabled. Contact an administrator.',
      },
    });
  });

  it('invites a user when email is available', async () => {
    userService.findByEmail.mockResolvedValue(null);
    userService.createUser.mockResolvedValue({
      id: 'user-2',
      email: 'operator@test.com',
      name: 'Operator',
      role: UserRole.MAIN_TANK_OPERATOR,
      nationalId: null,
      isActive: true,
      createdAt: '2026-01-02T00:00:00.000Z',
    });

    const result = await service.inviteUser(
      {
        email: 'operator@test.com',
        password: 'password123',
        name: 'Operator',
        role: UserRole.MAIN_TANK_OPERATOR,
      },
      {
        id: 'user-1',
        email: 'admin@test.com',
        name: 'Admin',
        role: UserRole.SUPER_ADMIN,
        nationalId: null,
      },
    );

    expect(result.role).toBe(UserRole.MAIN_TANK_OPERATOR);
    expect(userService.createUser).toHaveBeenCalledWith(
      expect.objectContaining({ invitedById: 'user-1' }),
    );
  });

  it('blocks inviting a duplicate email', async () => {
    userService.findByEmail.mockResolvedValue(mockUser);

    await expect(
      service.inviteUser(
        {
          email: 'admin@test.com',
          password: 'password123',
          name: 'Duplicate',
          role: UserRole.AUDITOR_VIEWER,
        },
        {
          id: 'user-1',
          email: 'admin@test.com',
          name: 'Admin',
          role: UserRole.SUPER_ADMIN,
          nationalId: null,
        },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('blocks creating another super admin via invite', async () => {
    await expect(
      service.inviteUser(
        {
          email: 'new-admin@test.com',
          password: 'password123',
          name: 'Another Admin',
          role: UserRole.SUPER_ADMIN,
        },
        {
          id: 'user-1',
          email: 'admin@test.com',
          name: 'Admin',
          role: UserRole.SUPER_ADMIN,
          nationalId: null,
        },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});