import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfileConfiguration } from '../database/entities/profile-configuration.entity';
import { ProfileFollow } from '../database/entities/profile-follow.entity';
import { ProfileToProfileConfiguration } from '../database/entities/profile-to-profile-configuration.entity';
import { Profile } from '../database/entities/profile.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Profile,
      ProfileConfiguration,
      ProfileFollow,
      ProfileToProfileConfiguration,
    ]),
  ],
  exports: [TypeOrmModule],
})
export class UsersModule {}
