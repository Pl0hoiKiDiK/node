import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from '../database/entities/account.entity';
import { User } from '../database/entities/user.entity';
import { AccessGuard } from './access.guard';
import { AuthClientService } from './auth-client.service';
import { AuthController } from './auth.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User, Account])],
  controllers: [AuthController],
  providers: [AuthClientService, AccessGuard],
  exports: [TypeOrmModule, AuthClientService, AccessGuard],
})
export class AuthModule {}
