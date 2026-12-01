import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommentLike } from '../database/entities/comment-like.entity';
import { Comment } from '../database/entities/comment.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Comment, CommentLike])],
  exports: [TypeOrmModule],
})
export class CommentsModule {}
