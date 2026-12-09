import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, User, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../database/prisma.service';
import { APP_CONSTANTS } from '../shared/constants/app.constants';
import { PaginationDto } from '../shared/dto/pagination.dto';
import { PaginatedResponse } from '../shared/interceptors/pagination.interceptor';
import { UserProfileDto } from './dto/user-profile.dto';

const USER_LIST_SORT_FIELDS = [
  'createdAt',
  'email',
  'name',
  'role',
] as const satisfies ReadonlyArray<keyof User>;

const BCRYPT_ROUNDS = 12;

export type CreateUserInput = {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  nationalId?: string;
  invitedById?: string;
};

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async listUsers(
    pagination: PaginationDto,
  ): Promise<PaginatedResponse<UserProfileDto>> {
    const page = Math.max(1, pagination.page ?? 1);
    const limit = Math.min(
      Math.max(1, pagination.limit ?? APP_CONSTANTS.DEFAULT_PAGE_SIZE),
      APP_CONSTANTS.MAX_PAGE_SIZE,
    );
    const sortBy = USER_LIST_SORT_FIELDS.includes(
      pagination.sortBy as (typeof USER_LIST_SORT_FIELDS)[number],
    )
      ? (pagination.sortBy as (typeof USER_LIST_SORT_FIELDS)[number])
      : APP_CONSTANTS.DEFAULT_SORT_FIELD;
    const sortOrder = pagination.sortOrder ?? APP_CONSTANTS.DEFAULT_SORT_ORDER;
    const orderBy = { [sortBy]: sortOrder } as Prisma.UserOrderByWithRelationInput;
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({ skip, take: limit, orderBy }),
      this.prisma.user.count(),
    ]);
    const totalPages = Math.ceil(total / limit) || 1;
    return {
      data: users.map((user) => this.mapToProfile(user)),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async createUser(input: CreateUserInput): Promise<UserProfileDto> {
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = await this.prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        passwordHash,
        name: input.name,
        role: input.role,
        nationalId: input.nationalId,
        invitedById: input.invitedById,
        isActive: true,
      },
    });
    return this.mapToProfile(user);
  }

  async validatePassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.passwordHash);
  }

  async updateUserStatus(
    userId: string,
    isActive: boolean,
    actorId: string,
  ): Promise<UserProfileDto> {
    if (userId === actorId && !isActive) {
      throw new BadRequestException('You cannot deactivate your own account');
    }
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (
      user.role === UserRole.SUPER_ADMIN &&
      user.isActive &&
      !isActive &&
      (await this.countActiveSuperAdmins()) <= 1
    ) {
      throw new BadRequestException(
        'Cannot deactivate the last active super admin',
      );
    }
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { isActive },
    });
    return this.mapToProfile(updated);
  }

  async deleteUser(userId: string, actorId: string): Promise<void> {
    if (userId === actorId) {
      throw new BadRequestException('You cannot delete your own account');
    }
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.role === UserRole.SUPER_ADMIN) {
      const superAdminCount = await this.prisma.user.count({
        where: { role: UserRole.SUPER_ADMIN },
      });
      if (superAdminCount <= 1) {
        throw new BadRequestException('Cannot delete the last super admin');
      }
    }
    await this.prisma.user.delete({ where: { id: userId } });
  }

  private countActiveSuperAdmins(): Promise<number> {
    return this.prisma.user.count({
      where: { role: UserRole.SUPER_ADMIN, isActive: true },
    });
  }

  mapToProfile(user: User): UserProfileDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      nationalId: user.nationalId,
      isActive: user.isActive,
      createdAt: user.createdAt.toISOString(),
    };
  }
}