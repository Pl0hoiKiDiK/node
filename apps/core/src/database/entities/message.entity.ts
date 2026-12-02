import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { AuditedEntity } from './audited.base';
import { Chat } from './chat.entity';
import { Profile } from './profile.entity';

@Entity({ schema: 'main', name: 'messages' })
export class Message extends AuditedEntity {
  @Column({ name: 'chat_id', type: 'varchar', length: 36 })
  chatId!: string;

  @ManyToOne(() => Chat, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'chat_id' })
  chat!: Relation<Chat>;

  @Column({ name: 'profile_id', type: 'varchar', length: 36 })
  profileId!: string;

  @ManyToOne(() => Profile, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'profile_id' })
  profile!: Relation<Profile>;

  @Column({ type: 'text' })
  content!: string;

  @Column({
    name: 'reply_to_message_id',
    type: 'varchar',
    length: 36,
    nullable: true,
  })
  replyToMessageId!: string | null;

  @ManyToOne(() => Message, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'reply_to_message_id' })
  replyToMessage!: Relation<Message> | null;

  @Column({ name: 'is_edited', type: 'boolean', default: false })
  isEdited!: boolean;

  @Column({ type: 'boolean', default: false })
  deleted!: boolean;
}
