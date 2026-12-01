import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  Unique,
  type Relation,
} from 'typeorm';
import { AuditedEntity } from './audited.base';
import { Asset } from './asset.entity';
import { Message } from './message.entity';

@Entity({ schema: 'main', name: 'messages_assets' })
@Unique('UQ_messages_assets_message_asset', ['messageId', 'assetId'])
export class MessageAsset extends AuditedEntity {
  @Column({ name: 'message_id', type: 'varchar', length: 36 })
  messageId!: string;

  @ManyToOne(() => Message, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'message_id' })
  message!: Relation<Message>;

  @Column({ name: 'asset_id', type: 'varchar', length: 36 })
  assetId!: string;

  @ManyToOne(() => Asset, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'asset_id' })
  asset!: Relation<Asset>;

  @Column({ name: 'order_index', type: 'integer', default: 0 })
  orderIndex!: number;
}
