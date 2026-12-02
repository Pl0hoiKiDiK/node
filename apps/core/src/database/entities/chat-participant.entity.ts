import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  Unique,
  type Relation,
} from 'typeorm';
import { AuditedEntity } from './audited.base';
import { Chat } from './chat.entity';
import { Profile } from './profile.entity';

@Entity({ schema: 'main', name: 'chats_participants' })
@Unique('UQ_chats_participants_pair', ['profileId', 'chatId'])
export class ChatParticipant extends AuditedEntity {
  @Column({ name: 'profile_id', type: 'varchar', length: 36 })
  profileId!: string;

  @ManyToOne(() => Profile, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'profile_id' })
  profile!: Relation<Profile>;

  @Column({ name: 'chat_id', type: 'varchar', length: 36 })
  chatId!: string;

  @ManyToOne(() => Chat, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'chat_id' })
  chat!: Relation<Chat>;

  @Column({ type: 'varchar', length: 20, default: 'member' })
  role!: string;

  @Column({
    name: 'joined_at',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  joinedAt!: Date;

  @Column({ name: 'left_at', type: 'timestamp', nullable: true })
  leftAt!: Date | null;
}
