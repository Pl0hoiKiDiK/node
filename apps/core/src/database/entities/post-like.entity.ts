import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  Unique,
  type Relation,
} from 'typeorm';
import { AuditedEntity } from './audited.base';
import { Post } from './post.entity';
import { Profile } from './profile.entity';

@Entity({ schema: 'main', name: 'posts_likes' })
@Unique('UQ_posts_likes_post_profile', ['postId', 'profileId'])
export class PostLike extends AuditedEntity {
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
}
