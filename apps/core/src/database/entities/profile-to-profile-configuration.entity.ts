import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  Unique,
  type Relation,
} from 'typeorm';
import { AuditedEntity } from './audited.base';
import { ProfileConfiguration } from './profile-configuration.entity';
import { Profile } from './profile.entity';

@Entity({ schema: 'main', name: 'profiles_to_profiles_configurations' })
@Unique('UQ_profiles_to_configurations_pair', [
  'profileId',
  'profileConfigurationId',
])
export class ProfileToProfileConfiguration extends AuditedEntity {
  @Column({ name: 'profile_id', type: 'varchar', length: 36 })
  profileId!: string;

  @ManyToOne(() => Profile, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'profile_id' })
  profile!: Relation<Profile>;

  @Column({ name: 'profile_configuration_id', type: 'varchar', length: 36 })
  profileConfigurationId!: string;

  @ManyToOne(() => ProfileConfiguration, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'profile_configuration_id' })
  profileConfiguration!: Relation<ProfileConfiguration>;
}
