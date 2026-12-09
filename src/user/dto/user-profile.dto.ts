import { UserRole } from '@prisma/client';

export class UserProfileDto {
  id!: string;
  email!: string;
  name!: string;
  role!: UserRole;
  nationalId!: string | null;
  isActive!: boolean;
  createdAt!: string;
}