import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Asset } from '../database/entities/asset.entity';
import { PostAsset } from '../database/entities/post-asset.entity';
import { PostLike } from '../database/entities/post-like.entity';
import { Post } from '../database/entities/post.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Post, Asset, PostAsset, PostLike])],
  exports: [TypeOrmModule],
})
export class PostsModule {}
