import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../shared/decorators/current-user.decorator';
import { Roles } from '../shared/decorators/roles.decorator';
import { PaginationDto } from '../shared/dto/pagination.dto';
import { JwtAuthGuard } from '../shared/guards/jwt-auth.guard';
import { RolesGuard } from '../shared/guards/roles.guard';
import {
  PaginatedResponse,
  PaginationInterceptor,
} from '../shared/interceptors/pagination.interceptor';
import { AuthenticatedUser } from '../shared/types/authenticated-user.type';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { UserProfileDto } from './dto/user-profile.dto';
import { UserService } from './user.service';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @UseInterceptors(PaginationInterceptor)
  listUsers(
    @Req() request: { pagination?: PaginationDto },
  ): Promise<PaginatedResponse<UserProfileDto>> {
    const pagination: PaginationDto = request.pagination ?? {
      page: 1,
      limit: 10,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };
    return this.userService.listUsers(pagination);
  }

  @Patch(':id/status')
  updateUserStatus(
    @Param('id') userId: string,
    @Body() body: UpdateUserStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<UserProfileDto> {
    return this.userService.updateUserStatus(
      userId,
      body.isActive,
      actor.id,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteUser(
    @Param('id') userId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<void> {
    return this.userService.deleteUser(userId, actor.id);
  }
}