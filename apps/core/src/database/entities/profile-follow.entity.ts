import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  Unique,
  type Relation,
} from 'typeorm';
import { AuditedEntity } from './audited.base';
import { Profile } from './profile.entity';

@Entity({ schema: 'main', name: 'profiles_follows' })
@Unique('UQ_profiles_follows_pair', ['followerProfileId', 'followedProfileId'])
@Check(
  'CHK_profiles_follows_not_self',
  '"follower_profile_id" <> "followed_profile_id"',
)
export class ProfileFollow extends AuditedEntity {
  @Column({ name: 'follower_profile_id', type: 'varchar', length: 36 })
  followerProfileId!: string;

  @ManyToOne(() => Profile, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'follower_profile_id' })
  followerProfile!: Relation<Profile>;

  @Column({ name: 'followed_profile_id', type: 'varchar', length: 36 })
  followedProfileId!: string;

  @ManyToOne(() => Profile, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'followed_profile_id' })
  followedProfile!: Relation<Profile>;

  @Column({ type: 'boolean', nullable: true })
  accepted!: boolean | null;
}
