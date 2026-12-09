import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import { AuthenticatedUser } from '../shared/types/authenticated-user.type';
import { UserProfileDto } from '../user/dto/user-profile.dto';
import { UserService } from '../user/user.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { InviteUserDto } from './dto/invite-user.dto';
import { LoginDto } from './dto/login.dto';

type JwtPayload = {
  sub: string;
  email: string;
  role: UserRole;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.userService.findByEmail(loginDto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const isValidPassword = await this.userService.validatePassword(
      user,
      loginDto.password,
    );
    if (!isValidPassword) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.isActive) {
      throw new UnauthorizedException(
        'This account has been disabled. Contact an administrator.',
      );
    }
    const profile = this.userService.mapToProfile(user);
    const accessToken = await this.signToken(user.id, user.email, user.role);
    return { accessToken, user: profile };
  }

  async getProfile(userId: string): Promise<UserProfileDto> {
    const user = await this.userService.findById(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid or inactive session');
    }
    return this.userService.mapToProfile(user);
  }

  async inviteUser(
    inviteDto: InviteUserDto,
    inviter: AuthenticatedUser,
  ): Promise<UserProfileDto> {
    if (inviteDto.role === UserRole.SUPER_ADMIN) {
      throw new ConflictException(
        'Additional super admin accounts cannot be created via invite',
      );
    }
    const existing = await this.userService.findByEmail(inviteDto.email);
    if (existing) {
      throw new ConflictException('A user with this email already exists');
    }
    return this.userService.createUser({
      email: inviteDto.email,
      password: inviteDto.password,
      name: inviteDto.name,
      role: inviteDto.role,
      nationalId: inviteDto.nationalId,
      invitedById: inviter.id,
    });
  }

  private signToken(
    userId: string,
    email: string,
    role: UserRole,
  ): Promise<string> {
    const payload: JwtPayload = { sub: userId, email, role };
    return this.jwtService.signAsync(payload);
  }
}