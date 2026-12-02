import { Column, Entity } from 'typeorm';
import { AuditedEntity } from './audited.base';

@Entity({ schema: 'main', name: 'chats' })
export class Chat extends AuditedEntity {
  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'varchar', length: 20, default: 'private' })
  type!: string;
}
