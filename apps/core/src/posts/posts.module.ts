import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Asset } from '../database/entities/asset.entity';
import { PostAsset } from '../database/entities/post-asset.entity';
import { PostLike } from '../database/entities/post-like.entity';
import { Post } from '../database/entities/post.entity';
import { Profile } from '../database/entities/profile.entity';
import { ProfileFollow } from '../database/entities/profile-follow.entity';
import { AssetsController } from './assets.controller';
import { AssetsService } from './assets.service';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { getMaxFileSize } from './upload.config';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([
      Post,
      Asset,
      PostAsset,
      PostLike,
      Profile,
      ProfileFollow,
    ]),
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        limits: { fileSize: getMaxFileSize(config), files: 1, fields: 0 },
      }),
    }),
  ],
  controllers: [PostsController, AssetsController],
  providers: [PostsService, AssetsService],
  exports: [TypeOrmModule],
})
export class PostsModule {}
