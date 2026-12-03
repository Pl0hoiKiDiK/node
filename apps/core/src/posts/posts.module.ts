import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Asset } from '../database/entities/asset.entity';
import { PostAsset } from '../database/entities/post-asset.entity';
import { PostLike } from '../database/entities/post-like.entity';
import { Post } from '../database/entities/post.entity';
import { Profile } from '../database/entities/profile.entity';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([Post, Asset, PostAsset, PostLike, Profile]),
  ],
  controllers: [PostsController],
  providers: [PostsService],
  exports: [TypeOrmModule],
})
export class PostsModule {}
