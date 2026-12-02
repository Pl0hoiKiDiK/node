import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { AuditedEntity } from './audited.base';
import { Profile } from './profile.entity';

@Entity({ schema: 'main', name: 'posts' })
export class Post extends AuditedEntity {
  @Column({ name: 'profile_id', type: 'varchar', length: 36 })
  profileId!: string;

  @ManyToOne(() => Profile, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'profile_id' })
  profile!: Relation<Profile>;

  @Column({ type: 'text' })
  content!: string;

  @Column({ name: 'is_archived', type: 'boolean', default: false })
  isArchived!: boolean;
}
