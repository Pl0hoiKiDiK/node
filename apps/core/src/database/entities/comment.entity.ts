import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { AuditedEntity } from './audited.base';
import { Post } from './post.entity';
import { Profile } from './profile.entity';

@Entity({ schema: 'main', name: 'comments' })
export class Comment extends AuditedEntity {
  @Column({ name: 'post_id', type: 'varchar', length: 36 })
  postId!: string;

  @ManyToOne(() => Post, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'post_id' })
  post!: Relation<Post>;

  @Column({ name: 'profile_id', type: 'varchar', length: 36 })
  profileId!: string;

  @ManyToOne(() => Profile, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'profile_id' })
  profile!: Relation<Profile>;

  @Column({
    name: 'parent_comment_id',
    type: 'varchar',
    length: 36,
    nullable: true,
  })
  parentCommentId!: string | null;

  @ManyToOne(() => Comment, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'parent_comment_id' })
  parentComment!: Relation<Comment> | null;

  @Column({ type: 'text' })
  content!: string;
}
