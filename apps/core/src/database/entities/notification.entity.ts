import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { AuditedEntity } from './audited.base';
import { Profile } from './profile.entity';

@Entity({ schema: 'notification', name: 'notifications' })
export class Notification extends AuditedEntity {
  @Column({ name: 'recipient_profile_id', type: 'varchar', length: 36 })
  recipientProfileId!: string;

  @ManyToOne(() => Profile, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recipient_profile_id' })
  recipientProfile!: Relation<Profile>;

  @Column({ type: 'varchar', length: 20 })
  type!: string;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'text' })
  message!: string;

  @Column({ type: 'jsonb', nullable: true })
  data!: Record<string, unknown> | null;

  @Column({ name: 'is_read', type: 'boolean', default: false })
  isRead!: boolean;

  @Column({ name: 'read_at', type: 'timestamp', nullable: true })
  readAt!: Date | null;
}
