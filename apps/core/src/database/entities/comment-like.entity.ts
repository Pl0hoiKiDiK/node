import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  Unique,
  type Relation,
} from 'typeorm';
import { AuditedEntity } from './audited.base';
import { Comment } from './comment.entity';
import { Profile } from './profile.entity';

@Entity({ schema: 'main', name: 'comments_likes' })
@Unique('UQ_comments_likes_comment_profile', ['commentId', 'profileId'])
export class CommentLike extends AuditedEntity {
  @Column({ name: 'comment_id', type: 'varchar', length: 36 })
  commentId!: string;

  @ManyToOne(() => Comment, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'comment_id' })
  comment!: Relation<Comment>;

  @Column({ name: 'profile_id', type: 'varchar', length: 36 })
  profileId!: string;

  @ManyToOne(() => Profile, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'profile_id' })
  profile!: Relation<Profile>;
}
