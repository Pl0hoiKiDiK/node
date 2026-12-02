import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfileConfiguration } from '../database/entities/profile-configuration.entity';
import { ProfileFollow } from '../database/entities/profile-follow.entity';
import { ProfileToProfileConfiguration } from '../database/entities/profile-to-profile-configuration.entity';
import { Profile } from '../database/entities/profile.entity';
import { User } from '../database/entities/user.entity';
import { ProfilesController } from './profiles.controller';
import { ProfilesService } from './profiles.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Profile,
      ProfileConfiguration,
      ProfileFollow,
      ProfileToProfileConfiguration,
      User,
    ]),
  ],
  controllers: [UsersController, ProfilesController],
  providers: [UsersService, ProfilesService],
  exports: [TypeOrmModule],
})
export class UsersModule {}
