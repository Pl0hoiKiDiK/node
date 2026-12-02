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
import { Post } from './post.entity';

@Entity({ schema: 'main', name: 'posts_assets' })
@Unique('UQ_posts_assets_post_asset', ['postId', 'assetId'])
export class PostAsset extends AuditedEntity {
  @Column({ name: 'post_id', type: 'varchar', length: 36 })
  postId!: string;

  @ManyToOne(() => Post, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'post_id' })
  post!: Relation<Post>;

  @Column({ name: 'asset_id', type: 'varchar', length: 36 })
  assetId!: string;

  @ManyToOne(() => Asset, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'asset_id' })
  asset!: Relation<Asset>;

  @Column({ name: 'order_index', type: 'integer', default: 0 })
  orderIndex!: number;
}
