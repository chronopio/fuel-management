import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { RolesGuard } from '../shared/guards/roles.guard';
import { UserController } from './user.controller';
import { UserService } from './user.service';

@Module({
  imports: [DatabaseModule],
  controllers: [UserController],
  providers: [UserService, RolesGuard],
  exports: [UserService],
})
export class UserModule {}